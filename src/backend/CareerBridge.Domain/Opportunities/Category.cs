namespace CareerBridge.Domain.Opportunities;

public sealed class Category
{
    private Category() { }
    public Category(string name, string slug) { Id = Guid.NewGuid(); Rename(name, slug); IsActive = true; }
    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public bool IsActive { get; private set; }
    public void Rename(string name, string slug) { Name = Required(name, 100); Slug = Required(slug, 120).ToLowerInvariant(); }
    public void SetActive(bool active) => IsActive = active;
    private static string Required(string value, int max) => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= max ? value.Trim() : throw new ArgumentException("A valid category name and slug are required.");
}
