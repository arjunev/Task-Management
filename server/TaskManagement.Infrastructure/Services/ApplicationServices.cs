using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using TaskManagement.Application.DTOs;
using TaskManagement.Application.Interfaces;
using TaskManagement.Domain.Entities;
using TaskManagement.Domain.Enums;
using TaskManagement.Infrastructure.Data;

namespace TaskManagement.Infrastructure.Services;

public class AuthService(TaskManagementDbContext db, IConfiguration configuration) : IAuthService
{
    public async Task<LoginResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var user = await db.Users.SingleOrDefaultAsync(item => item.Email == request.Email, cancellationToken);
        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return null;
        }

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role.ToString()),
            new Claim(ClaimTypes.Name, user.DisplayName)
        };
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(configuration["Jwt:Key"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            configuration["Jwt:Issuer"],
            configuration["Jwt:Audience"],
            claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: credentials);
        return new LoginResponse(new JwtSecurityTokenHandler().WriteToken(token), user.Id, user.Email, user.DisplayName, user.Role);
    }
}

public class TaskService(TaskManagementDbContext db) : ITaskService
{
    private static int UserId(ClaimsPrincipal principal)
    {
        return int.Parse(principal.FindFirst(ClaimTypes.NameIdentifier)!.Value);
    }

    private static bool IsAdmin(ClaimsPrincipal principal)
    {
        return principal.IsInRole(UserRole.Admin.ToString());
    }

    private IQueryable<TaskItem> Visible(ClaimsPrincipal principal)
    {
        var query = db.Tasks.Include(task => task.User);
        return IsAdmin(principal) ? query : query.Where(task => task.UserId == UserId(principal));
    }

    private static TaskResponse Map(TaskItem task)
    {
        return new TaskResponse(task.Id, task.Title, task.Description, task.Priority, task.Status,
            task.DueDate, task.CreatedAt, task.UserId, task.User.DisplayName);
    }

    public async Task<PagedResult<TaskResponse>> GetAsync(ClaimsPrincipal principal, TaskQuery query, CancellationToken cancellationToken)
    {
        var tasks = Visible(principal);
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            tasks = tasks.Where(task => task.Title.Contains(query.Search));
        }

        if (query.Status.HasValue)
        {
            tasks = tasks.Where(task => task.Status == query.Status.Value);
        }

        if (query.Priority.HasValue)
        {
            tasks = tasks.Where(task => task.Priority == query.Priority.Value);
        }

        tasks = query.SortBy.Equals("createdDate", StringComparison.OrdinalIgnoreCase)
            ? query.Descending ? tasks.OrderByDescending(task => task.CreatedAt) : tasks.OrderBy(task => task.CreatedAt)
            : query.Descending ? tasks.OrderByDescending(task => task.DueDate) : tasks.OrderBy(task => task.DueDate);

        var total = await tasks.CountAsync(cancellationToken);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var page = Math.Max(query.Page, 1);
        var items = await tasks.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken);
        return new PagedResult<TaskResponse>(items.Select(Map).ToList(), page, pageSize, total);
    }
    public async Task<TaskResponse?> GetByIdAsync(ClaimsPrincipal principal, int id, CancellationToken cancellationToken)
    {
        return await Visible(principal)
            .Where(task => task.Id == id)
            .Select(task => new TaskResponse(task.Id, task.Title, task.Description, task.Priority,
                task.Status, task.DueDate, task.CreatedAt, task.UserId, task.User.DisplayName))
            .SingleOrDefaultAsync(cancellationToken);
    }
    public async Task<TaskResponse> CreateAsync(ClaimsPrincipal principal, CreateTaskRequest request, CancellationToken cancellationToken)
    {
        ValidateDueDate(request.DueDate);

        var task = new TaskItem
        {
            Title = request.Title,
            Description = request.Description,
            Priority = request.Priority,
            Status = request.Status,
            DueDate = request.DueDate,
            UserId = UserId(principal)
        };

        db.Tasks.Add(task);
        await db.SaveChangesAsync(cancellationToken);
        await db.Entry(task).Reference(item => item.User).LoadAsync(cancellationToken);
        return Map(task);
    }
    public async Task<TaskResponse?> UpdateAsync(ClaimsPrincipal principal, int id, UpdateTaskRequest request, CancellationToken cancellationToken)
    {
        ValidateDueDate(request.DueDate);

        var task = await Visible(principal)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);

        if (task is null)
        {
            return null;
        }

        task.Title = request.Title;
        task.Description = request.Description;
        task.Priority = request.Priority;
        task.Status = request.Status;
        task.DueDate = request.DueDate;
        task.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return Map(task);
    }
    public async Task<bool> DeleteAsync(ClaimsPrincipal principal, int id, CancellationToken cancellationToken)
    {
        var task = await Visible(principal)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);

        if (task is null)
        {
            return false;
        }

        db.Tasks.Remove(task);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private static void ValidateDueDate(DateTime date)
    {
        if (date.Date < DateTime.UtcNow.Date)
        {
            throw new ArgumentException("Due date cannot be in the past.");
        }
    }
}

public class UserService(TaskManagementDbContext db) : IUserService
{
    public async Task<PagedResult<UserResponse>> GetAllAsync(UserQuery query, CancellationToken cancellationToken)
    {
        var users = db.Users.AsQueryable();
        if (query.Role.HasValue)
        {
            users = users.Where(user => user.Role == query.Role.Value);
        }

        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var page = Math.Max(query.Page, 1);
        var total = await users.CountAsync(cancellationToken);
        var items = await users
            .OrderBy(user => user.Email)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(user => new UserResponse(user.Id, user.Email, user.DisplayName, user.Role, user.CreatedAt))
            .ToListAsync(cancellationToken);

        return new PagedResult<UserResponse>(items, page, pageSize, total);
    }

    public async Task<UserResponse> CreateAsync(CreateUserRequest request, CancellationToken cancellationToken)
    {
        var user = new User
        {
            Email = request.Email,
            DisplayName = request.DisplayName,
            Role = request.Role,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
        };

        db.Users.Add(user);
        await db.SaveChangesAsync(cancellationToken);
        return new UserResponse(user.Id, user.Email, user.DisplayName, user.Role, user.CreatedAt);
    }

    public async Task<bool> ChangeRoleAsync(int id, ChangeRoleRequest request, CancellationToken cancellationToken)
    {
        var user = await db.Users.FindAsync([id], cancellationToken);

        if (user is null)
        {
            return false;
        }

        user.Role = request.Role;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}
