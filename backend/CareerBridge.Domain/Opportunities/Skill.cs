namespace CareerBridge.Domain.Opportunities;

public sealed class Skill
{
    private Skill() { }

    public Skill(string name, Guid categoryId)
    {
        Id = Guid.NewGuid();
        Rename(name);
        SetCategory(categoryId);
        IsActive = true;
    }

    public Guid Id { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public Guid CategoryId { get; private set; }
    public Category Category { get; private set; } = null!;
    public bool IsActive { get; private set; }

    public void Rename(string name) =>
        Name = !string.IsNullOrWhiteSpace(name) && name.Trim().Length <= 80
            ? name.Trim()
            : throw new ArgumentException("A skill name up to 80 characters is required.");

    public void SetCategory(Guid categoryId) =>
        CategoryId = categoryId != Guid.Empty
            ? categoryId
            : throw new ArgumentException("A valid category is required.");

    public void SetActive(bool active) => IsActive = active;
}
