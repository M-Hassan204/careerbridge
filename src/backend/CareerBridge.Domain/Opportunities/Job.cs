using CareerBridge.Domain.Common;
using CareerBridge.Domain.Companies;
using JobState = CareerBridge.Domain.JobStatus;

namespace CareerBridge.Domain.Opportunities;

public sealed class Job
{
    private Job() { }

    public Job(Guid companyId, Guid categoryId, string title, string description, string location, OpportunityType opportunityType,
        WorkMode workMode, decimal? minimumSalary, decimal? maximumSalary, string salaryCurrency, DateTimeOffset? closingAt, DateTimeOffset createdAt)
    {
        Id = Guid.NewGuid(); CompanyId = companyId; CategoryId = categoryId; CreatedAt = createdAt; Status = JobState.Draft;
        Update(categoryId, title, description, location, opportunityType, workMode, minimumSalary, maximumSalary, salaryCurrency, closingAt, createdAt);
    }

    public Guid Id { get; private set; }
    public Guid CompanyId { get; private set; }
    public Guid CategoryId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Description { get; private set; } = string.Empty;
    public string Location { get; private set; } = string.Empty;
    public OpportunityType OpportunityType { get; private set; }
    public WorkMode WorkMode { get; private set; }
    public JobState Status { get; private set; }
    public decimal? MinimumSalary { get; private set; }
    public decimal? MaximumSalary { get; private set; }
    public string SalaryCurrency { get; private set; } = "EGP";
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset? PublishedAt { get; private set; }
    public DateTimeOffset? ClosingAt { get; private set; }
    public string? ReviewReason { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public Company? Company { get; private set; }
    public Category? Category { get; private set; }
    public ICollection<JobSkill> RequiredSkills { get; private set; } = new List<JobSkill>();

    public void Update(Guid categoryId, string title, string description, string location, OpportunityType opportunityType, WorkMode workMode,
        decimal? minimumSalary, decimal? maximumSalary, string currency, DateTimeOffset? closingAt, DateTimeOffset now)
    {
        if (Status is not (JobState.Draft or JobState.Rejected)) throw new DomainException("Only a draft or rejected job can be edited.");
        if (minimumSalary < 0 || maximumSalary < 0 || minimumSalary is not null && maximumSalary is not null && minimumSalary > maximumSalary)
            throw new DomainException("Salary values are invalid.");
        if (string.IsNullOrWhiteSpace(currency) || currency.Trim().Length != 3) throw new DomainException("Currency must be a three-letter code.");
        if (closingAt is not null && closingAt <= now) throw new DomainException("Closing date must be in the future.");
        CategoryId = categoryId; Title = Required(title, 160); Description = Required(description, 5000); Location = Required(location, 120);
        OpportunityType = opportunityType; WorkMode = workMode; MinimumSalary = minimumSalary; MaximumSalary = maximumSalary;
        SalaryCurrency = currency.Trim().ToUpperInvariant(); ClosingAt = closingAt;
        if (Status == JobState.Rejected) { Status = JobState.Draft; ReviewReason = null; }
    }

    public void SubmitForReview(bool companyApproved)
    {
        if (!companyApproved) throw new DomainException("The company must be approved before a job can be submitted.");
        if (Status is not (JobState.Draft or JobState.Rejected)) throw new DomainException("Only a draft can be submitted for review.");
        Status = JobState.PendingReview;
    }

    public void Approve(DateTimeOffset now)
    {
        if (Status != JobState.PendingReview) throw new DomainException("Only a job pending review can be approved.");
        Status = JobState.Published; PublishedAt = now; ReviewReason = null;
    }

    public void Reject(string reason)
    {
        if (Status != JobState.PendingReview) throw new DomainException("Only a job pending review can be rejected.");
        Status = JobState.Rejected; ReviewReason = string.IsNullOrWhiteSpace(reason) ? "The job needs more information." : reason.Trim()[..Math.Min(reason.Trim().Length, 500)];
    }

    public void Close()
    {
        if (Status != JobState.Published) throw new DomainException("Only a published job can be closed.");
        Status = JobState.Closed;
    }

    private static string Required(string value, int max) => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= max
        ? value.Trim() : throw new DomainException($"A value of up to {max} characters is required.");
}
