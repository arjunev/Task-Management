using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using TaskManagement.Application.DTOs;
using TaskManagement.Domain.Entities;
using TaskManagement.Domain.Enums;
using TaskManagement.Infrastructure.Data;
using TaskManagement.Infrastructure.Services;
using DomainTaskStatus = TaskManagement.Domain.Enums.TaskStatus;

namespace TaskManagement.Tests;

public class TaskServiceTests
{
    private static (TaskManagementDbContext Context, TaskService Service) CreateService()
    {
        var options = new DbContextOptionsBuilder<TaskManagementDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var context = new TaskManagementDbContext(options);
        context.Database.EnsureCreated();
        context.Tasks.AddRange(
            new TaskItem { Id = 10, Title = "User two task", DueDate = DateTime.UtcNow.AddDays(2), UserId = 2, User = context.Users.Single(user => user.Id == 2) },
            new TaskItem { Id = 11, Title = "User three task", DueDate = DateTime.UtcNow.AddDays(3), UserId = 3, User = new User { Id = 3, Email = "three@test.com", DisplayName = "User Three", Role = UserRole.User } });
        context.SaveChanges();
        return (context, new TaskService(context));
    }

    private static ClaimsPrincipal Principal(int id, UserRole role = UserRole.User) => new(new ClaimsIdentity([
        new Claim(ClaimTypes.NameIdentifier, id.ToString()),
        new Claim(ClaimTypes.Role, role.ToString())
    ], "test"));

    [Fact]
    public async Task User_sees_only_owned_tasks()
    {
        await using var setup = CreateService().Context;
        var service = new TaskService(setup);
        var result = await service.GetAsync(Principal(2), new TaskQuery(PageSize: 20), CancellationToken.None);
        Assert.Single(result.Items);
        Assert.Equal(2, result.Items[0].UserId);
    }

    [Fact]
    public async Task Admin_sees_tasks_from_all_users()
    {
        await using var setup = CreateService().Context;
        var service = new TaskService(setup);
        var result = await service.GetAsync(Principal(1, UserRole.Admin), new TaskQuery(PageSize: 20), CancellationToken.None);
        Assert.Equal(2, result.Items.Count);
    }

    [Fact]
    public async Task User_cannot_read_another_users_task()
    {
        await using var setup = CreateService().Context;
        var service = new TaskService(setup);
        var result = await service.GetByIdAsync(Principal(2), 11, CancellationToken.None);
        Assert.Null(result);
    }

    [Fact]
    public async Task Create_rejects_past_due_date()
    {
        await using var setup = CreateService().Context;
        var service = new TaskService(setup);
        var request = new CreateTaskRequest("Late task", null, TaskPriority.Medium, DomainTaskStatus.ToDo, DateTime.UtcNow.AddDays(-1));
        await Assert.ThrowsAsync<ArgumentException>(() => service.CreateAsync(Principal(2), request, CancellationToken.None));
    }

    [Fact]
    public async Task Delete_removes_task_for_owner()
    {
        await using var setup = CreateService().Context;
        var service = new TaskService(setup);
        Assert.True(await service.DeleteAsync(Principal(2), 10, CancellationToken.None));
        Assert.Null(await service.GetByIdAsync(Principal(2), 10, CancellationToken.None));
    }
}
