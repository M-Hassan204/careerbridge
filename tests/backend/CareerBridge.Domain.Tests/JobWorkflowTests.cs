using CareerBridge.Domain;
using CareerBridge.Domain.Applications;
using CareerBridge.Domain.Common;
using CareerBridge.Domain.Opportunities;

namespace CareerBridge.Domain.Tests;

public sealed class JobWorkflowTests
{
    [Fact]
    public void SalaryRange_must_be_valid()
    {
        var ex = Assert.Throws<DomainException>(() => new Job(Guid.NewGuid(), Guid.NewGuid(), "Developer", "Role", "Cairo",
            OpportunityType.Job, WorkMode.Hybrid, 20_000, 10_000, "EGP", null, DateTimeOffset.UtcNow));

        Assert.Contains("Salary", ex.Message, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public void Job_must_pass_company_and_admin_review_before_publication()
    {
        var now = DateTimeOffset.UtcNow;
        var job = CreateJob(now);

        Assert.Throws<DomainException>(() => job.SubmitForReview(companyApproved: false));
        job.SubmitForReview(companyApproved: true);
        Assert.Equal(JobStatus.PendingReview, job.Status);

        job.Approve(now.AddMinutes(1));
        Assert.Equal(JobStatus.Published, job.Status);
        Assert.Equal(now.AddMinutes(1), job.PublishedAt);

        job.Close();
        Assert.Equal(JobStatus.Closed, job.Status);
        Assert.Throws<DomainException>(() => job.Approve(now.AddMinutes(2)));
    }

    [Fact]
    public void Rejected_application_cannot_be_reopened()
    {
        var now = DateTimeOffset.UtcNow;
        var application = new JobApplication(Guid.NewGuid(), Guid.NewGuid(), null, "Interested", now);

        application.TransitionTo(ApplicationStatus.UnderReview, now.AddMinutes(1));
        application.TransitionTo(ApplicationStatus.Rejected, now.AddMinutes(2));

        Assert.Throws<DomainException>(() => application.TransitionTo(ApplicationStatus.Accepted, now.AddMinutes(3)));
        Assert.Equal(ApplicationStatus.Rejected, application.Status);
    }

    private static Job CreateJob(DateTimeOffset now) => new(Guid.NewGuid(), Guid.NewGuid(), "Developer", "Role", "Cairo",
        OpportunityType.Job, WorkMode.Hybrid, 10_000, 20_000, "egp", null, now);
}
