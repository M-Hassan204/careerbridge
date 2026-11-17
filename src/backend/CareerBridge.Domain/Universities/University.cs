namespace CareerBridge.Domain.Universities;

public sealed class University
{
    private University() { }
    public University(string name, string location, string slug) { Id = Guid.NewGuid(); Rename(name, location, slug); IsActive = true; }
    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Location { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public bool IsActive { get; private set; }
    public void Rename(string name, string location, string slug)
    {
        Name = Required(name, 160); Location = Required(location, 120); Slug = Required(slug, 160).ToLowerInvariant();
    }
    public void SetActive(bool active) => IsActive = active;
    private static string Required(string value, int max) => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= max ? value.Trim() : throw new ArgumentException("University fields are required.");
}
