using CareerBridge.Domain.Common;

namespace CareerBridge.Domain.Applications;

public sealed class Resume
{
    private Resume() { }
    public Resume(Guid profileId, string title, string contentJson, bool isDefault)
    {
        Id = Guid.NewGuid(); ProfileId = profileId; Update(title, contentJson); IsDefault = isDefault;
    }
    public Guid Id { get; private set; }
    public Guid ProfileId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string ContentJson { get; private set; } = "{}";
    public string? PdfStorageKey { get; private set; }
    public bool IsDefault { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public void Update(string title, string contentJson)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length > 120 || string.IsNullOrWhiteSpace(contentJson) || contentJson.Length > 20000)
            throw new DomainException("Resume title or content is invalid.");
        Title = title.Trim(); ContentJson = contentJson; UpdatedAt = DateTimeOffset.UtcNow;
    }
    public void SetDefault(bool value) => IsDefault = value;
    public void SetPdfStorageKey(string? key) => PdfStorageKey = key;
}
