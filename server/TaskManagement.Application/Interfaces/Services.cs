using System.Security.Claims;
using TaskManagement.Application.DTOs;

namespace TaskManagement.Application.Interfaces;

public interface IAuthService { Task<LoginResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken); }
public interface ITaskService
{
    Task<PagedResult<TaskResponse>> GetAsync(ClaimsPrincipal principal, TaskQuery query, CancellationToken cancellationToken);
    Task<TaskResponse?> GetByIdAsync(ClaimsPrincipal principal, int id, CancellationToken cancellationToken);
    Task<TaskResponse> CreateAsync(ClaimsPrincipal principal, CreateTaskRequest request, CancellationToken cancellationToken);
    Task<TaskResponse?> UpdateAsync(ClaimsPrincipal principal, int id, UpdateTaskRequest request, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(ClaimsPrincipal principal, int id, CancellationToken cancellationToken);
}
public interface IUserService
{
    Task<PagedResult<UserResponse>> GetAllAsync(UserQuery query, CancellationToken cancellationToken);
    Task<UserResponse> CreateAsync(CreateUserRequest request, CancellationToken cancellationToken);
    Task<bool> ChangeRoleAsync(int id, ChangeRoleRequest request, CancellationToken cancellationToken);
}