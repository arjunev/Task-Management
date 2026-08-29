using Microsoft.EntityFrameworkCore;
using TaskManagement.Domain.Entities;
using TaskManagement.Domain.Enums;

namespace TaskManagement.Infrastructure.Data;

public class TaskManagementDbContext(DbContextOptions<TaskManagementDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(user => user.Email).IsUnique();
            entity.Property(user => user.Email).HasMaxLength(200).IsRequired();
            entity.Property(user => user.DisplayName).HasMaxLength(100).IsRequired();
            entity.Property(user => user.Role).HasConversion<string>().HasMaxLength(20);
        });

        modelBuilder.Entity<TaskItem>(entity =>
        {
            entity.Property(task => task.Title).HasMaxLength(100).IsRequired();
            entity.Property(task => task.Priority).HasConversion<string>().HasMaxLength(20);
            entity.Property(task => task.Status).HasConversion<string>().HasMaxLength(20);
            entity.HasOne(task => task.User).WithMany(user => user.Tasks).HasForeignKey(task => task.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<User>().HasData(
            new User { Id = 1, Email = "admin@test.com", PasswordHash = "$2a$12$abcdefghijklmnopqrstuuyL2cqPNhpFm4U3fhPfhbSbT5aQIs.By", DisplayName = "Administrator", Role = UserRole.Admin, CreatedAt = new DateTime(2026, 1, 1) },
            new User { Id = 2, Email = "user@test.com", PasswordHash = "$2a$12$abcdefghijklmnopqrstuuta5cMLXiXG0O60JkKxbv1vYSNEed8Gm", DisplayName = "Standard User", Role = UserRole.User, CreatedAt = new DateTime(2026, 1, 1) });
    }
}
