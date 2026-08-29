using System.ComponentModel.DataAnnotations;
using TaskManagement.Domain.Enums;
using DomainTaskStatus = TaskManagement.Domain.Enums.TaskStatus;

namespace TaskManagement.Application.DTOs;

public record LoginRequest([Required, EmailAddress] string Email, [Required] string Password);
public record LoginResponse(string Token, int UserId, string Email, string DisplayName, UserRole Role);
public record UserResponse(int Id, string Email, string DisplayName, UserRole Role, DateTime CreatedAt);
public record UserQuery(int Page = 1, int PageSize = 10, UserRole? Role = null);
public record CreateUserRequest([Required, EmailAddress] string Email, [Required, MinLength(6)] string Password, [Required] string DisplayName, UserRole Role = UserRole.User);
public record ChangeRoleRequest(UserRole Role);
public record TaskResponse(int Id, string Title, string? Description, TaskPriority Priority, DomainTaskStatus Status, DateTime DueDate, DateTime CreatedAt, int UserId, string OwnerName);
public record CreateTaskRequest([Required, MaxLength(100)] string Title, string? Description, TaskPriority Priority, DomainTaskStatus Status, DateTime DueDate);
public record UpdateTaskRequest([Required, MaxLength(100)] string Title, string? Description, TaskPriority Priority, DomainTaskStatus Status, DateTime DueDate);
public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);
public record TaskQuery(int Page = 1, int PageSize = 10, string? Search = null, DomainTaskStatus? Status = null, TaskPriority? Priority = null, string SortBy = "dueDate", bool Descending = false);