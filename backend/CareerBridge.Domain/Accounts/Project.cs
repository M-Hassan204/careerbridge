using CareerBridge.Domain.Common;

namespace CareerBridge.Domain.Accounts;

public sealed class Project
{
    private Project() { }

    public Project(Guid profileId, string title, string description, string? url)
    {
        Id = Guid.NewGuid(); ProfileId = profileId; CreatedAt = DateTimeOffset.UtcNow;
        Update(title, description, url);
    }

    public Guid Id { get; private set; }
    public Guid ProfileId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string? Url { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }

    public void Update(string title, string description, string? url)
    {
        Title = Required(title, 160); Description = Required(description, 2000);
        if (string.IsNullOrWhiteSpace(url)) Url = null;
        else
        {
            var value = url.Trim();
            if (value.Length > 300 || !Uri.TryCreate(value, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
                throw new DomainException("Project link must be a valid http or https URL.");
            Url = value;
        }
    }

    private static string Required(string value, int max) => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= max
        ? value.Trim() : throw new DomainException($"A value of up to {max} characters is required.");
}
