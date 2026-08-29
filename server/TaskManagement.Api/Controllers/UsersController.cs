using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskManagement.Application.DTOs;
using TaskManagement.Application.Interfaces;

namespace TaskManagement.Api.Controllers;

[Authorize(Roles = "Admin"), ApiController, Route("api/users")]
public class UsersController(IUserService userService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<PagedResult<UserResponse>>> Get(
        [FromQuery] UserQuery query,
        CancellationToken cancellationToken)
    {
        return Ok(await userService.GetAllAsync(query, cancellationToken));
    }

    [HttpPost]
    public async Task<ActionResult<UserResponse>> Create(
        CreateUserRequest request,
        CancellationToken cancellationToken)
    {
        var user = await userService.CreateAsync(request, cancellationToken);
        return Created($"/api/users/{user.Id}", user);
    }

    [HttpPut("{id:int}/role")]
    public async Task<IActionResult> ChangeRole(
        int id,
        ChangeRoleRequest request,
        CancellationToken cancellationToken)
    {
        var changed = await userService.ChangeRoleAsync(id, request, cancellationToken);
        return changed ? NoContent() : NotFound();
    }
}
