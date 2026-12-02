using CareerBridge.Application.Abstractions;
using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Domain.Notifications;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Application.Services;

public sealed class NotificationsService(IApplicationDbContext db)
{
    public async Task<NotificationInboxDto> ListAsync(Guid userId, int page, int pageSize, CancellationToken ct)
    {
        (page, pageSize) = PageRequest.Normalize(page, pageSize);
        var query = db.UserNotifications.AsNoTracking().Where(x => x.UserId == userId);
        var total = await query.CountAsync(ct);
        var unread = await query.CountAsync(x => x.ReadAt == null, ct);
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(x => new NotificationDto(x.Id, x.Type, x.Title, x.Message, x.Path, x.CreatedAt, x.ReadAt))
            .ToArrayAsync(ct);
        return new NotificationInboxDto(items, page, pageSize, total, unread);
    }

    public async Task MarkReadAsync(Guid userId, Guid notificationId, CancellationToken ct)
    {
        var notification = await db.UserNotifications.SingleOrDefaultAsync(x => x.Id == notificationId && x.UserId == userId, ct)
            ?? throw AppException.NotFound();
        if (notification.ReadAt is null)
        {
            notification.MarkRead(DateTimeOffset.UtcNow);
            await db.SaveChangesAsync(ct);
        }
    }

    public async Task MarkAllReadAsync(Guid userId, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        await db.UserNotifications.Where(x => x.UserId == userId && x.ReadAt == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.ReadAt, now), ct);
    }
}
