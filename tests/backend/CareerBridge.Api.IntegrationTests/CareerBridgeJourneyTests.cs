using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace CareerBridge.Api.IntegrationTests;

public sealed class CareerBridgeJourneyTests : IAsyncLifetime
{
    private readonly CareerBridgeApiFactory _factory = new();
    private HttpClient _client = null!;

    public Task InitializeAsync()
    {
        _client = _factory.CreateClient();
        return Task.CompletedTask;
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _factory.DeleteTestDatabaseAsync();
    }

    [Fact]
    public async Task Moderated_job_journey_supports_candidates_and_university_recommendations()
    {
        using (var forbidden = await _client.GetAsync("/api/v1/admin/overview"))
            Assert.Equal(HttpStatusCode.Unauthorized, forbidden.StatusCode);

        var firstCategories = await GetJsonAsync("/api/v1/jobs/categories");
        Assert.Equal(7, firstCategories.GetArrayLength());
        using (var scope = _factory.Services.CreateScope())
        {
            await scope.ServiceProvider.GetRequiredService<CareerBridge.Infrastructure.Persistence.DatabaseSeeder>()
                .SeedAsync(CancellationToken.None);
            var db = scope.ServiceProvider.GetRequiredService<CareerBridge.Infrastructure.Persistence.CareerBridgeDbContext>();
            Assert.Equal(7, await db.Categories.CountAsync());
            Assert.Equal(23, await db.Skills.CountAsync());
        }

        var recruiterEmail = $"recruiter-{Guid.NewGuid():N}@example.test";
        var recruiter = await PostJsonAsync("/api/v1/auth/register/recruiter", HttpStatusCode.Created, new
        {
            email = recruiterEmail,
            password = "RecruiterPass2026",
            firstName = "Reem",
            lastName = "Recruiter",
            companyName = "Career Bridge Test Lab",
            companyLocation = "Cairo",
            industry = "Software",
            companyDescription = "Temporary integration test company.",
            websiteUrl = (string?)null,
            role = "Admin"
        });
        Assert.Equal("Recruiter", recruiter.GetProperty("roles")[0].GetString());
        Assert.Single(recruiter.GetProperty("roles").EnumerateArray());

        await LoginAsync(recruiterEmail, "RecruiterPass2026");
        var company = await GetJsonAsync("/api/v1/recruiter/company");
        Assert.Equal("Pending", company.GetProperty("reviewStatus").GetString());
        var companyId = company.GetProperty("id").GetString()!;

        await LoginAsync("platform-test-admin@example.test", "AdminPass2026");
        var adminOverview = await GetJsonAsync("/api/v1/admin/overview");
        Assert.Equal(1, adminOverview.GetProperty("pendingCompanies").GetInt32());
        var reviewedCompany = await PostJsonAsync($"/api/v1/admin/companies/{companyId}/review", HttpStatusCode.OK,
            new { approve = true, reason = (string?)null });
        Assert.Equal("Approved", reviewedCompany.GetProperty("reviewStatus").GetString());

        var categories = await GetJsonAsync("/api/v1/jobs/categories");
        var categoryId = categories.EnumerateArray()
            .Single(x => x.GetProperty("slug").GetString() == "information-technology").GetProperty("id").GetString()!;
        var skills = await GetJsonAsync("/api/v1/jobs/skills");
        var skillIds = skills.EnumerateArray().ToDictionary(
            x => x.GetProperty("name").GetString()!, x => x.GetProperty("id").GetString()!);

        var university = await PostJsonAsync("/api/v1/admin/universities", HttpStatusCode.Created, new
        {
            name = "Career Bridge Test University",
            location = "Cairo",
            slug = $"test-university-{Guid.NewGuid():N}",
            isActive = true
        });
        var universityId = university.GetProperty("id").GetString()!;
        var representativeEmail = $"representative-{Guid.NewGuid():N}@example.test";
        await PostJsonAsync("/api/v1/admin/university-representatives", HttpStatusCode.Created, new
        {
            email = representativeEmail,
            password = "RepPass2026",
            firstName = "University",
            lastName = "Representative",
            universityId
        });

        await LoginAsync(recruiterEmail, "RecruiterPass2026");
        var draft = await PostJsonAsync("/api/v1/recruiter/jobs", HttpStatusCode.Created, new
        {
            categoryId,
            title = "Junior Software Developer",
            description = "Help maintain internal web applications with an experienced team.",
            location = "Cairo",
            type = "internship",
            workMode = "hybrid",
            minimumSalary = 18000,
            maximumSalary = 24000,
            salaryCurrency = "EGP",
            closingAt = (string?)null,
            skillIds = new[] { skillIds["C#"], skillIds["TypeScript"] }
        });
        Assert.Equal("draft", draft.GetProperty("status").GetString());
        var jobId = draft.GetProperty("id").GetString()!;
        using (var submit = await SendProtectedAsync(HttpMethod.Post, $"/api/v1/recruiter/jobs/{jobId}/submit"))
            Assert.Equal(HttpStatusCode.NoContent, submit.StatusCode);
        Assert.Equal(0, (await GetJsonAsync("/api/v1/jobs")).GetProperty("totalCount").GetInt32());

        await LoginAsync("platform-test-admin@example.test", "AdminPass2026");
        var pendingJobs = await GetJsonAsync("/api/v1/admin/jobs/pending");
        Assert.Equal(1, pendingJobs.GetProperty("totalCount").GetInt32());
        var published = await PostJsonAsync($"/api/v1/admin/jobs/{jobId}/review", HttpStatusCode.OK,
            new { approve = true, reason = (string?)null });
        Assert.Equal("published", published.GetProperty("status").GetString());
        Assert.Equal(jobId, (await GetJsonAsync($"/api/v1/jobs/{jobId}")).GetProperty("id").GetString());

        var outsiderEmail = $"outsider-{Guid.NewGuid():N}@example.test";
        await PostJsonAsync("/api/v1/auth/register/recruiter", HttpStatusCode.Created, new
        {
            email = outsiderEmail,
            password = "OutsiderPass2026",
            firstName = "Other",
            lastName = "Recruiter",
            companyName = "Another Test Company",
            companyLocation = "Giza",
            industry = "Technology",
            companyDescription = "Another temporary test company.",
            websiteUrl = (string?)null
        });
        await LoginAsync(outsiderEmail, "OutsiderPass2026");
        using (var unauthorizedApplicants = await _client.GetAsync($"/api/v1/recruiter/jobs/{jobId}/applicants"))
            Assert.Equal(HttpStatusCode.NotFound, unauthorizedApplicants.StatusCode);
        using (var forbiddenSavedJobs = await _client.GetAsync("/api/v1/seeker/saved-jobs"))
            Assert.Equal(HttpStatusCode.Forbidden, forbiddenSavedJobs.StatusCode);

        await LoginAsync(representativeEmail, "RepPass2026");
        var recommendation = await PostJsonAsync("/api/v1/university/recommendations", HttpStatusCode.Created, new { jobId });
        Assert.Equal(jobId, recommendation.GetProperty("jobId").GetString());
        using (var privateProfile = await _client.GetAsync("/api/v1/seeker/profile"))
            Assert.Equal(HttpStatusCode.Forbidden, privateProfile.StatusCode);

        var studentEmail = $"student-{Guid.NewGuid():N}@example.test";
        var student = await PostJsonAsync("/api/v1/auth/register/job-seeker", HttpStatusCode.Created, new
        {
            email = studentEmail,
            password = "StudentPass2026",
            firstName = "Student",
            lastName = "Example",
            role = "Admin"
        });
        Assert.Equal("JobSeeker", student.GetProperty("roles")[0].GetString());
        Assert.Single(student.GetProperty("roles").EnumerateArray());
        await LoginAsync(studentEmail, "StudentPass2026");
        var savedJobsBefore = await GetJsonAsync("/api/v1/seeker/saved-jobs");
        Assert.Equal(0, savedJobsBefore.GetProperty("totalCount").GetInt32());
        var publicJobsBefore = await GetJsonAsync("/api/v1/jobs");
        var publicJobBefore = publicJobsBefore.GetProperty("items").EnumerateArray().Single(x => x.GetProperty("id").GetString() == jobId);
        Assert.False(publicJobBefore.GetProperty("isSaved").GetBoolean());
        using (var saveJob = await SendProtectedAsync(HttpMethod.Put, $"/api/v1/seeker/saved-jobs/{jobId}"))
            Assert.Equal(HttpStatusCode.NoContent, saveJob.StatusCode);
        using (var repeatSave = await SendProtectedAsync(HttpMethod.Put, $"/api/v1/seeker/saved-jobs/{jobId}"))
            Assert.Equal(HttpStatusCode.NoContent, repeatSave.StatusCode);
        var savedJobs = await GetJsonAsync("/api/v1/seeker/saved-jobs");
        Assert.Equal(1, savedJobs.GetProperty("totalCount").GetInt32());
        Assert.True(savedJobs.GetProperty("items")[0].GetProperty("isAvailable").GetBoolean());
        Assert.Equal(jobId, savedJobs.GetProperty("items")[0].GetProperty("job").GetProperty("id").GetString());
        Assert.True((await GetJsonAsync($"/api/v1/jobs/{jobId}")).GetProperty("isSaved").GetBoolean());
        Assert.Empty((await GetJsonAsync("/api/v1/seeker/recommendations/university")).EnumerateArray());
        using (var profile = await SendProtectedAsync(HttpMethod.Put, "/api/v1/seeker/profile", new
        {
            headline = "Early-career developer",
            summary = "Interested in accessible web products.",
            location = "Cairo",
            universityId,
            universityStudentId = "2026-00123",
            universityRecommendationsConsent = true,
            universityReferralConsent = true
        })) Assert.Equal(HttpStatusCode.OK, profile.StatusCode);
        var studentProfile = await GetJsonAsync("/api/v1/seeker/profile");
        Assert.Equal("2026-00123", studentProfile.GetProperty("universityStudentId").GetString());

        await LoginAsync(representativeEmail, "RepPass2026");
        var representativeNotifications = await GetJsonAsync("/api/v1/notifications");
        Assert.Equal("affiliationRequestReceived", representativeNotifications.GetProperty("items")[0].GetProperty("type").GetString());
        var membershipQueue = await GetJsonAsync("/api/v1/university/students?status=pending");
        Assert.Equal(1, membershipQueue.GetProperty("totalCount").GetInt32());
        Assert.Equal("2026-00123", membershipQueue.GetProperty("items")[0].GetProperty("universityStudentId").GetString());
        var profileId = membershipQueue.GetProperty("items")[0].GetProperty("profileId").GetString()!;
        using (var rejectMembership = await SendProtectedAsync(HttpMethod.Patch, $"/api/v1/university/students/{profileId}/affiliation", new { approve = false, reason = "يرجى تأكيد بيانات القيد الجامعي." }))
            Assert.Equal(HttpStatusCode.NoContent, rejectMembership.StatusCode);
        var rejectedMembership = await GetJsonAsync("/api/v1/university/students?status=rejected");
        Assert.Equal("يرجى تأكيد بيانات القيد الجامعي.", rejectedMembership.GetProperty("items")[0].GetProperty("reviewNote").GetString());
        await LoginAsync(studentEmail, "StudentPass2026");
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "affiliationReviewed");
        using (var resubmitMembership = await SendProtectedAsync(HttpMethod.Put, "/api/v1/seeker/profile", new
        {
            headline = "Early-career developer",
            summary = "Interested in accessible web products.",
            location = "Cairo",
            universityId,
            universityStudentId = "2026-00123",
            universityRecommendationsConsent = true,
            universityReferralConsent = true
        })) Assert.Equal(HttpStatusCode.OK, resubmitMembership.StatusCode);
        await LoginAsync(representativeEmail, "RepPass2026");
        representativeNotifications = await GetJsonAsync("/api/v1/notifications");
        Assert.Contains(representativeNotifications.GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "affiliationRequestReceived");
        membershipQueue = await GetJsonAsync("/api/v1/university/students?status=pending");
        Assert.Equal(1, membershipQueue.GetProperty("totalCount").GetInt32());
        using (var review = await SendProtectedAsync(HttpMethod.Patch, $"/api/v1/university/students/{profileId}/affiliation", new { approve = true, reason = (string?)null }))
            Assert.Equal(HttpStatusCode.NoContent, review.StatusCode);
        var approvedStudents = await GetJsonAsync("/api/v1/university/students?status=approved");
        Assert.Equal(studentEmail, approvedStudents.GetProperty("items")[0].GetProperty("email").GetString());
        Assert.Equal("2026-00123", approvedStudents.GetProperty("items")[0].GetProperty("universityStudentId").GetString());

        var duplicateStudentEmail = $"duplicate-student-{Guid.NewGuid():N}@example.test";
        await PostJsonAsync("/api/v1/auth/register/job-seeker", HttpStatusCode.Created, new
        {
            email = duplicateStudentEmail,
            password = "StudentPass2026",
            firstName = "Duplicate",
            lastName = "Student"
        });
        await LoginAsync(duplicateStudentEmail, "StudentPass2026");
        using (var duplicateUniversityId = await SendProtectedAsync(HttpMethod.Put, "/api/v1/seeker/profile", new
        {
            headline = "Student",
            summary = (string?)null,
            location = "Cairo",
            universityId,
            universityStudentId = "2026-00123",
            universityRecommendationsConsent = true,
            universityReferralConsent = false
        })) Assert.Equal(HttpStatusCode.Conflict, duplicateUniversityId.StatusCode);
        await LoginAsync(representativeEmail, "RepPass2026");

        var universityReferral = await PostJsonAsync("/api/v1/university/referrals", HttpStatusCode.Created, new { studentProfileId = profileId, jobId });
        var referralId = universityReferral.GetProperty("id").GetString()!;

        await LoginAsync(outsiderEmail, "OutsiderPass2026");
        Assert.Equal(0, (await GetJsonAsync("/api/v1/recruiter/university-referrals")).GetProperty("totalCount").GetInt32());
        await LoginAsync(recruiterEmail, "RecruiterPass2026");
        var companyReferrals = await GetJsonAsync("/api/v1/recruiter/university-referrals");
        Assert.Equal("pendingRecruiter", companyReferrals.GetProperty("items")[0].GetProperty("status").GetString());
        Assert.Equal("Career Bridge Test University", companyReferrals.GetProperty("items")[0].GetProperty("universityName").GetString());
        Assert.False(companyReferrals.GetProperty("items")[0].TryGetProperty("universityStudentId", out _));
        using (var acceptReferral = await SendProtectedAsync(HttpMethod.Patch, $"/api/v1/recruiter/university-referrals/{referralId}", new { accept = true, reason = (string?)null }))
            Assert.Equal(HttpStatusCode.NoContent, acceptReferral.StatusCode);
        await LoginAsync(studentEmail, "StudentPass2026");
        var studentInvitations = await GetJsonAsync("/api/v1/seeker/referrals");
        Assert.Equal("pendingStudent", studentInvitations[0].GetProperty("status").GetString());
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "universityReferralDecision");

        using (var replaceSkills = await SendProtectedAsync(HttpMethod.Put, "/api/v1/seeker/skills", new[]
        {
            new { skillId = skillIds["C#"], proficiency = "advanced", yearsOfExperience = 2.0m }
        })) Assert.Equal(HttpStatusCode.OK, replaceSkills.StatusCode);
        var matches = await GetJsonAsync("/api/v1/jobs/recommendations/skills");
        Assert.Equal(50, matches[0].GetProperty("score").GetInt32());
        Assert.Equal("C#", matches[0].GetProperty("matchedSkills")[0].GetString());
        Assert.Equal("TypeScript", matches[0].GetProperty("missingSkills")[0].GetString());

        var resume = await PostJsonAsync("/api/v1/seeker/resumes", HttpStatusCode.Created, new
        {
            title = "My CV",
            isDefault = true,
            content = new
            {
                name = "Student Example",
                email = studentEmail,
                phone = (string?)null,
                summary = "A concise profile for a new developer.",
                education = new[] { new { institution = "Career Bridge Test University", degree = "BSc", fieldOfStudy = "Computer Science", period = "2023–2027" } },
                experience = new[] { new { employer = "Student Lab", jobTitle = "Intern", description = "Built a small team dashboard.", period = "Summer 2025" } },
                skills = new[] { "C#", "TypeScript" }
            }
        });
        var resumeId = resume.GetProperty("id").GetString()!;
        using (var acceptInvitation = await SendProtectedAsync(HttpMethod.Post, $"/api/v1/seeker/referrals/{referralId}/response", new { accept = true, resumeId }))
            Assert.Equal(HttpStatusCode.NoContent, acceptInvitation.StatusCode);
        var applicationRows = await GetJsonAsync("/api/v1/seeker/applications");
        Assert.Single(applicationRows.EnumerateArray());
        var applicationId = applicationRows[0].GetProperty("id").GetString()!;
        Assert.Equal("submitted", applicationRows[0].GetProperty("status").GetString());
        var completedReferral = await GetJsonAsync("/api/v1/seeker/referrals");
        Assert.Equal("studentAccepted", completedReferral[0].GetProperty("status").GetString());
        Assert.Equal(applicationId, completedReferral[0].GetProperty("applicationId").GetString());
        using (var duplicate = await SendProtectedAsync(HttpMethod.Post, "/api/v1/seeker/applications", new { jobId, resumeId, coverLetter = "Again" }))
            Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);

        await LoginAsync(recruiterEmail, "RecruiterPass2026");
        var applicants = await GetJsonAsync($"/api/v1/recruiter/jobs/{jobId}/applicants");
        Assert.Equal(1, applicants.GetProperty("totalCount").GetInt32());
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "applicationReceived");
        using (var update = await SendProtectedAsync(HttpMethod.Patch, $"/api/v1/recruiter/applications/{applicationId}/status", new { status = "underReview" }))
            Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);
        using (var pdf = await _client.GetAsync($"/api/v1/recruiter/applications/{applicationId}/resume"))
        {
            Assert.True(pdf.StatusCode == HttpStatusCode.OK, await pdf.Content.ReadAsStringAsync());
            Assert.Equal("application/pdf", pdf.Content.Headers.ContentType?.MediaType);
            Assert.StartsWith("%PDF", System.Text.Encoding.ASCII.GetString(await pdf.Content.ReadAsByteArrayAsync()));
        }

        await LoginAsync(studentEmail, "StudentPass2026");
        var applications = await GetJsonAsync("/api/v1/seeker/applications");
        Assert.Equal("underReview", applications[0].GetProperty("status").GetString());
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "applicationStatusChanged");
        using (var pdf = await _client.GetAsync($"/api/v1/seeker/resumes/{resumeId}/pdf?lang=ar"))
        {
            Assert.Equal(HttpStatusCode.OK, pdf.StatusCode);
            Assert.Equal("application/pdf", pdf.Content.Headers.ContentType?.MediaType);
        }
        using (var withdraw = await SendProtectedAsync(HttpMethod.Post, $"/api/v1/seeker/applications/{applicationId}/withdraw"))
            Assert.Equal(HttpStatusCode.NoContent, withdraw.StatusCode);
        using (var deleteResume = await SendProtectedAsync(HttpMethod.Delete, $"/api/v1/seeker/resumes/{resumeId}"))
            Assert.Equal(HttpStatusCode.NoContent, deleteResume.StatusCode);
        var applicationHistory = await GetJsonAsync("/api/v1/seeker/applications");
        Assert.Null(applicationHistory[0].GetProperty("resumeId").GetString());
        Assert.Equal("withdrawn", applicationHistory[0].GetProperty("status").GetString());
        await LoginAsync(recruiterEmail, "RecruiterPass2026");
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "applicationWithdrawn");

        await LoginAsync(representativeEmail, "RepPass2026");
        var representativeFeed = await GetJsonAsync("/api/v1/university/recommendations");
        Assert.Equal(1, representativeFeed.GetProperty("totalCount").GetInt32());
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "universityReferralResponse");
        await LoginAsync(studentEmail, "StudentPass2026");
        var studentFeed = await GetJsonAsync("/api/v1/seeker/recommendations/university");
        Assert.Single(studentFeed.EnumerateArray());
        Assert.Equal("Career Bridge Test University", studentFeed[0].GetProperty("universityName").GetString());
        var studentNotifications = await GetJsonAsync("/api/v1/notifications");
        Assert.Contains(studentNotifications.GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "applicationStatusChanged");
        var unreadBefore = studentNotifications.GetProperty("unreadCount").GetInt32();
        var notificationId = studentNotifications.GetProperty("items")[0].GetProperty("id").GetString();
        await LoginAsync(representativeEmail, "RepPass2026");
        using (var readOtherUsersNotification = await SendProtectedAsync(HttpMethod.Post, $"/api/v1/notifications/{notificationId}/read"))
            Assert.Equal(HttpStatusCode.NotFound, readOtherUsersNotification.StatusCode);
        await LoginAsync(studentEmail, "StudentPass2026");
        using (var markRead = await SendProtectedAsync(HttpMethod.Post, $"/api/v1/notifications/{notificationId}/read"))
            Assert.Equal(HttpStatusCode.NoContent, markRead.StatusCode);
        Assert.Equal(unreadBefore - 1, (await GetJsonAsync("/api/v1/notifications")).GetProperty("unreadCount").GetInt32());
        using (var markAllRead = await SendProtectedAsync(HttpMethod.Post, "/api/v1/notifications/read-all"))
            Assert.Equal(HttpStatusCode.NoContent, markAllRead.StatusCode);
        Assert.Equal(0, (await GetJsonAsync("/api/v1/notifications")).GetProperty("unreadCount").GetInt32());

        await LoginAsync(representativeEmail, "RepPass2026");
        using (var removeStudent = await SendProtectedAsync(HttpMethod.Delete, $"/api/v1/university/students/{profileId}/affiliation"))
            Assert.Equal(HttpStatusCode.NoContent, removeStudent.StatusCode);
        Assert.Equal(0, (await GetJsonAsync("/api/v1/university/students?status=approved")).GetProperty("totalCount").GetInt32());
        Assert.Equal(1, (await GetJsonAsync("/api/v1/university/referrals")).GetProperty("totalCount").GetInt32());
        using (var reReferRemovedStudent = await SendProtectedAsync(HttpMethod.Post, "/api/v1/university/referrals", new { studentProfileId = profileId, jobId }))
            Assert.Equal(HttpStatusCode.NotFound, reReferRemovedStudent.StatusCode);

        await LoginAsync(studentEmail, "StudentPass2026");
        var removedProfile = await GetJsonAsync("/api/v1/seeker/profile");
        Assert.Equal(JsonValueKind.Null, removedProfile.GetProperty("universityId").ValueKind);
        Assert.Equal(JsonValueKind.Null, removedProfile.GetProperty("universityStudentId").ValueKind);
        Assert.False(removedProfile.GetProperty("universityRecommendationsConsent").GetBoolean());
        Assert.False(removedProfile.GetProperty("universityReferralConsent").GetBoolean());
        Assert.Equal("notRequested", removedProfile.GetProperty("universityAffiliationStatus").GetString());
        Assert.Contains((await GetJsonAsync("/api/v1/notifications")).GetProperty("items").EnumerateArray(),
            item => item.GetProperty("type").GetString() == "affiliationRemoved");
        Assert.Empty((await GetJsonAsync("/api/v1/seeker/recommendations/university")).EnumerateArray());
        using (var rejoinUniversity = await SendProtectedAsync(HttpMethod.Put, "/api/v1/seeker/profile", new
        {
            headline = "Early-career developer",
            summary = "Interested in accessible web products.",
            location = "Cairo",
            universityId,
            universityStudentId = "2026-00123",
            universityRecommendationsConsent = true,
            universityReferralConsent = true
        })) Assert.Equal(HttpStatusCode.OK, rejoinUniversity.StatusCode);
        Assert.Equal("pending", (await GetJsonAsync("/api/v1/seeker/profile")).GetProperty("universityAffiliationStatus").GetString());
        await LoginAsync(representativeEmail, "RepPass2026");
        var rejoinQueue = await GetJsonAsync("/api/v1/university/students?status=pending");
        Assert.Equal(1, rejoinQueue.GetProperty("totalCount").GetInt32());
        Assert.Equal("2026-00123", rejoinQueue.GetProperty("items")[0].GetProperty("universityStudentId").GetString());

        await LoginAsync(studentEmail, "StudentPass2026");
        using (var removeSavedJob = await SendProtectedAsync(HttpMethod.Delete, $"/api/v1/seeker/saved-jobs/{jobId}"))
            Assert.Equal(HttpStatusCode.NoContent, removeSavedJob.StatusCode);
        Assert.Equal(0, (await GetJsonAsync("/api/v1/seeker/saved-jobs")).GetProperty("totalCount").GetInt32());
        Assert.False((await GetJsonAsync($"/api/v1/jobs/{jobId}")).GetProperty("isSaved").GetBoolean());
        using (var saveAgain = await SendProtectedAsync(HttpMethod.Put, $"/api/v1/seeker/saved-jobs/{jobId}"))
            Assert.Equal(HttpStatusCode.NoContent, saveAgain.StatusCode);
        await LoginAsync(recruiterEmail, "RecruiterPass2026");
        using (var closeJob = await SendProtectedAsync(HttpMethod.Post, $"/api/v1/recruiter/jobs/{jobId}/close"))
            Assert.Equal(HttpStatusCode.NoContent, closeJob.StatusCode);
        await LoginAsync(studentEmail, "StudentPass2026");
        var unavailableSavedJob = await GetJsonAsync("/api/v1/seeker/saved-jobs");
        Assert.False(unavailableSavedJob.GetProperty("items")[0].GetProperty("isAvailable").GetBoolean());
        Assert.Equal(JsonValueKind.Null, unavailableSavedJob.GetProperty("items")[0].GetProperty("job").ValueKind);
        using (var removeUnavailableSavedJob = await SendProtectedAsync(HttpMethod.Delete, $"/api/v1/seeker/saved-jobs/{jobId}"))
            Assert.Equal(HttpStatusCode.NoContent, removeUnavailableSavedJob.StatusCode);
        using (var saveClosedJob = await SendProtectedAsync(HttpMethod.Put, $"/api/v1/seeker/saved-jobs/{jobId}"))
            Assert.Equal(HttpStatusCode.Conflict, saveClosedJob.StatusCode);
    }

    private async Task LoginAsync(string email, string password)
    {
        _ = await PostJsonAsync("/api/v1/auth/login", HttpStatusCode.OK, new { email, password });
    }

    private async Task<JsonElement> GetJsonAsync(string path)
    {
        using var response = await _client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        await using var stream = await response.Content.ReadAsStreamAsync();
        using var document = await JsonDocument.ParseAsync(stream);
        return document.RootElement.Clone();
    }

    private async Task<JsonElement> PostJsonAsync(string path, HttpStatusCode expected, object body)
    {
        using var response = await SendProtectedAsync(HttpMethod.Post, path, body);
        Assert.Equal(expected, response.StatusCode);
        if (response.Content.Headers.ContentType?.MediaType == "application/json" || response.Content.Headers.ContentType?.MediaType == "application/problem+json")
        {
            await using var stream = await response.Content.ReadAsStreamAsync();
            using var document = await JsonDocument.ParseAsync(stream);
            return document.RootElement.Clone();
        }
        return JsonDocument.Parse("{}").RootElement.Clone();
    }

    private async Task<HttpResponseMessage> SendProtectedAsync(HttpMethod method, string path, object? body = null)
    {
        using var csrfResponse = await _client.GetAsync("/api/v1/auth/csrf");
        Assert.Equal(HttpStatusCode.OK, csrfResponse.StatusCode);
        var csrf = await csrfResponse.Content.ReadFromJsonAsync<JsonElement>();
        var request = new HttpRequestMessage(method, path);
        if (body is not null) request.Content = JsonContent.Create(body);
        request.Headers.Add("X-CSRF-TOKEN", csrf.GetProperty("token").GetString());
        return await _client.SendAsync(request);
    }
}
