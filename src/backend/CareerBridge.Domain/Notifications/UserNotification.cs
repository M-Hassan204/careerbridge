using CareerBridge.Domain.Common;

namespace CareerBridge.Domain.Notifications;

public sealed class UserNotification
{
    private UserNotification() { }

    public UserNotification(Guid userId, NotificationType type, string title, string message, string path, DateTimeOffset createdAt)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length > 160)
            throw new DomainException("Notification title must be between 1 and 160 characters.");
        if (string.IsNullOrWhiteSpace(message) || message.Trim().Length > 500)
            throw new DomainException("Notification message must be between 1 and 500 characters.");
        if (string.IsNullOrWhiteSpace(path) || !path.StartsWith("/", StringComparison.Ordinal) ||
            path.StartsWith("//", StringComparison.Ordinal) || path.Contains('\\'))
            throw new DomainException("Notification path must be a safe local path.");

        Id = Guid.NewGuid();
        UserId = userId;
        Type = type;
        Title = title.Trim();
        Message = message.Trim();
        Path = path.Trim();
        CreatedAt = createdAt;
    }

    public Guid Id { get; private set; }
    public Guid UserId { get; private set; }
    public NotificationType Type { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Message { get; private set; } = string.Empty;
    public string Path { get; private set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? ReadAt { get; private set; }

    public void MarkRead(DateTimeOffset readAt) => ReadAt ??= readAt;
}
