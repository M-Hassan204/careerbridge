using CareerBridge.Domain;
using CareerBridge.Domain.Accounts;
using CareerBridge.Domain.Common;

namespace CareerBridge.Domain.Tests;

public sealed class UniversityAffiliationTests
{
    [Fact]
    public void Affiliation_requires_a_student_id_and_rechecks_changed_ids()
    {
        var profile = new JobSeekerProfile(Guid.NewGuid(), DateTimeOffset.UtcNow);
        var universityId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        Assert.Throws<DomainException>(() => profile.RequestUniversity(universityId, " ", true, false, now));

        profile.RequestUniversity(universityId, "  CB-123  ", true, true, now);
        Assert.Equal("CB-123", profile.UniversityStudentId);
        Assert.Equal(UniversityAffiliationStatus.Pending, profile.UniversityAffiliationStatus);

        profile.ReviewUniversityAffiliation(approved: true, note: null, now);
        profile.RequestUniversity(universityId, "CB-456", true, true, now.AddMinutes(1));

        Assert.Equal("CB-456", profile.UniversityStudentId);
        Assert.Equal(UniversityAffiliationStatus.Pending, profile.UniversityAffiliationStatus);
        Assert.Null(profile.UniversityReviewedAt);
    }

    [Fact]
    public void Removing_affiliation_clears_student_id_and_consents_so_the_student_can_reapply()
    {
        var profile = new JobSeekerProfile(Guid.NewGuid(), DateTimeOffset.UtcNow);
        var universityId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        profile.RequestUniversity(universityId, "CB-123", true, true, now);
        profile.ReviewUniversityAffiliation(approved: true, note: null, now);
        profile.RemoveUniversityAffiliation();

        Assert.Null(profile.UniversityId);
        Assert.Null(profile.UniversityStudentId);
        Assert.False(profile.UniversityRecommendationsConsent);
        Assert.False(profile.UniversityReferralConsent);
        Assert.Equal(UniversityAffiliationStatus.NotRequested, profile.UniversityAffiliationStatus);
        Assert.Null(profile.UniversityRequestedAt);
        Assert.Null(profile.UniversityReviewedAt);

        profile.RequestUniversity(universityId, "CB-123", true, true, now.AddMinutes(1));
        Assert.Equal("CB-123", profile.UniversityStudentId);
        Assert.Equal(UniversityAffiliationStatus.Pending, profile.UniversityAffiliationStatus);
    }
}
