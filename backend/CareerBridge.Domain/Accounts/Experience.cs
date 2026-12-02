using CareerBridge.Domain.Common;

namespace CareerBridge.Domain.Accounts;

public sealed class Experience
{
    private Experience() { }

    public Experience(Guid profileId, string employerName, string jobTitle, string description, DateOnly startDate, DateOnly? endDate, bool isCurrent)
    {
        if (string.IsNullOrWhiteSpace(employerName) || string.IsNullOrWhiteSpace(jobTitle))
            throw new DomainException("Employer and job title are required.");
        if (isCurrent && endDate is not null || endDate is not null && endDate < startDate)
            throw new DomainException("Experience dates are inconsistent.");
        Id = Guid.NewGuid(); ProfileId = profileId; EmployerName = Limit(employerName, 160); JobTitle = Limit(jobTitle, 120);
        Description = Limit(description, 2000); StartDate = startDate; EndDate = endDate; IsCurrent = isCurrent;
    }

    public Guid Id { get; private set; }
    public Guid ProfileId { get; private set; }
    public string EmployerName { get; private set; } = string.Empty;
    public string JobTitle { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public DateOnly StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }
    public bool IsCurrent { get; private set; }
    public void Update(string employerName, string jobTitle, string description, DateOnly startDate, DateOnly? endDate, bool isCurrent)
    {
        if (string.IsNullOrWhiteSpace(employerName) || string.IsNullOrWhiteSpace(jobTitle) || isCurrent && endDate is not null || endDate is not null && endDate < startDate)
            throw new DomainException("Experience fields or dates are invalid.");
        EmployerName = Limit(employerName, 160); JobTitle = Limit(jobTitle, 120); Description = Limit(description, 2000);
        StartDate = startDate; EndDate = endDate; IsCurrent = isCurrent;
    }
    private static string Limit(string value, int max) => value.Trim().Length <= max ? value.Trim() : throw new DomainException($"Value exceeds {max} characters.");
}
