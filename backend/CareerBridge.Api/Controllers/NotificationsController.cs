using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/notifications")]
[Authorize]
public sealed class NotificationsController(NotificationsService notifications) : ApiControllerBase
{
    [HttpGet]
    public async Task<ActionResult<NotificationInboxDto>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await notifications.ListAsync(CurrentUserId, page, pageSize, ct));

    [HttpPost("{id:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        await notifications.MarkReadAsync(CurrentUserId, id, ct);
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        await notifications.MarkAllReadAsync(CurrentUserId, ct);
        return NoContent();
    }
}
