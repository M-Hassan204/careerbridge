using ReviewState = CareerBridge.Domain.ReviewStatus;
using CareerBridge.Domain.Opportunities;

namespace CareerBridge.Domain.Companies;

public sealed class Company
{
    private Company() { }

    public Company(Guid ownerUserId, string name, string location, string industry, string description, string? websiteUrl, DateTimeOffset createdAt, string? contactPhone = null)
    {
        Id = Guid.NewGuid(); OwnerUserId = ownerUserId; ReviewStatus = ReviewState.Pending; CreatedAt = createdAt;
        Update(name, location, industry, description, websiteUrl, contactPhone);
    }

    public Guid Id { get; private set; }
    public Guid OwnerUserId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Location { get; private set; } = string.Empty;
    public string Industry { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string? WebsiteUrl { get; private set; }
    public string? ContactPhone { get; private set; }
    public ReviewState ReviewStatus { get; private set; }
    public string? ReviewReason { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public ICollection<Job> Jobs { get; private set; } = new List<Job>();

    public void Update(string name, string location, string industry, string description, string? websiteUrl, string? contactPhone = null)
    {
        Name = Required(name, 160); Location = Required(location, 120); Industry = Required(industry, 100);
        Description = Required(description, 2000); WebsiteUrl = string.IsNullOrWhiteSpace(websiteUrl) ? null : Required(websiteUrl, 300);
        ContactPhone = string.IsNullOrWhiteSpace(contactPhone) ? null : Required(contactPhone, 40);
        if (ReviewStatus != ReviewState.Pending) { ReviewStatus = ReviewState.Pending; ReviewReason = null; }
    }

    public void Decide(bool approved, string? reason)
    {
        ReviewStatus = approved ? ReviewState.Approved : ReviewState.Rejected;
        ReviewReason = approved ? null : string.IsNullOrWhiteSpace(reason) ? "The company needs more information." : reason.Trim()[..Math.Min(reason.Trim().Length, 500)];
    }

    private static string Required(string value, int max) => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= max
        ? value.Trim() : throw new ArgumentException($"A value of up to {max} characters is required.");
}
