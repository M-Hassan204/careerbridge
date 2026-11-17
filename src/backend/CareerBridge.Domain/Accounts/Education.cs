using CareerBridge.Domain.Common;

namespace CareerBridge.Domain.Accounts;

public sealed class Education
{
    private Education() { }

    public Education(Guid profileId, string institution, string degree, string fieldOfStudy, DateOnly startDate, DateOnly? endDate)
    {
        if (string.IsNullOrWhiteSpace(institution) || string.IsNullOrWhiteSpace(degree))
            throw new DomainException("Institution and degree are required.");
        if (endDate is not null && endDate < startDate)
            throw new DomainException("Education end date cannot precede its start date.");
        Id = Guid.NewGuid(); ProfileId = profileId; Institution = Required(institution, 160); Degree = Required(degree, 120);
        FieldOfStudy = Required(fieldOfStudy, 120); StartDate = startDate; EndDate = endDate;
    }

    public Guid Id { get; private set; }
    public Guid ProfileId { get; private set; }
    public string Institution { get; private set; } = string.Empty;
    public string Degree { get; private set; } = string.Empty;
    public string FieldOfStudy { get; private set; } = string.Empty;
    public DateOnly StartDate { get; private set; }
    public DateOnly? EndDate { get; private set; }
    public void Update(string institution, string degree, string fieldOfStudy, DateOnly startDate, DateOnly? endDate)
    {
        if (string.IsNullOrWhiteSpace(institution) || string.IsNullOrWhiteSpace(degree) || endDate is not null && endDate < startDate)
            throw new DomainException("Education fields or dates are invalid.");
        Institution = Required(institution, 160); Degree = Required(degree, 120); FieldOfStudy = Required(fieldOfStudy, 120);
        StartDate = startDate; EndDate = endDate;
    }
    private static string Required(string value, int max) => value.Trim().Length <= max ? value.Trim() : throw new DomainException($"Value exceeds {max} characters.");
}
