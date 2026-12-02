using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/seeker")]
[Authorize(Roles = CareerRoles.JobSeeker)]
public sealed class JobSeekerController(ProfileService profiles, ApplicationsService applications, ResumeService resumes, UniversityService universities, SavedJobsService savedJobs) : ApiControllerBase
{
    [HttpGet("profile")]
    public async Task<ActionResult<ProfileDto>> Profile(CancellationToken ct) => Ok(await profiles.GetAsync(CurrentUserId, ct));

    [HttpPut("profile")]
    public async Task<ActionResult<ProfileDto>> UpdateProfile(ProfileUpdateRequest request, CancellationToken ct) => Ok(await profiles.UpdateAsync(CurrentUserId, request, ct));

    [HttpGet("education")]
    public async Task<ActionResult<IReadOnlyList<EducationDto>>> Education(CancellationToken ct) => Ok(await profiles.GetEducationAsync(CurrentUserId, ct));

    [HttpPost("education")]
    public async Task<ActionResult<EducationDto>> AddEducation(EducationRequest request, CancellationToken ct) => Created("/api/v1/seeker/education", await profiles.AddEducationAsync(CurrentUserId, request, ct));

    [HttpPut("education/{id:guid}")]
    public async Task<ActionResult<EducationDto>> UpdateEducation(Guid id, EducationRequest request, CancellationToken ct) => Ok(await profiles.UpdateEducationAsync(CurrentUserId, id, request, ct));

    [HttpDelete("education/{id:guid}")]
    public async Task<IActionResult> DeleteEducation(Guid id, CancellationToken ct) { await profiles.DeleteEducationAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpGet("experience")]
    public async Task<ActionResult<IReadOnlyList<ExperienceDto>>> Experience(CancellationToken ct) => Ok(await profiles.GetExperienceAsync(CurrentUserId, ct));

    [HttpPost("experience")]
    public async Task<ActionResult<ExperienceDto>> AddExperience(ExperienceRequest request, CancellationToken ct) => Created("/api/v1/seeker/experience", await profiles.AddExperienceAsync(CurrentUserId, request, ct));

    [HttpPut("experience/{id:guid}")]
    public async Task<ActionResult<ExperienceDto>> UpdateExperience(Guid id, ExperienceRequest request, CancellationToken ct) => Ok(await profiles.UpdateExperienceAsync(CurrentUserId, id, request, ct));

    [HttpDelete("experience/{id:guid}")]
    public async Task<IActionResult> DeleteExperience(Guid id, CancellationToken ct) { await profiles.DeleteExperienceAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpGet("projects")]
    public async Task<ActionResult<IReadOnlyList<ProjectDto>>> Projects(CancellationToken ct) => Ok(await profiles.GetProjectsAsync(CurrentUserId, ct));

    [HttpPost("projects")]
    public async Task<ActionResult<ProjectDto>> AddProject(ProjectRequest request, CancellationToken ct) => Created("/api/v1/seeker/projects", await profiles.AddProjectAsync(CurrentUserId, request, ct));

    [HttpPut("projects/{id:guid}")]
    public async Task<ActionResult<ProjectDto>> UpdateProject(Guid id, ProjectRequest request, CancellationToken ct) => Ok(await profiles.UpdateProjectAsync(CurrentUserId, id, request, ct));

    [HttpDelete("projects/{id:guid}")]
    public async Task<IActionResult> DeleteProject(Guid id, CancellationToken ct) { await profiles.DeleteProjectAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpGet("skills")]
    public async Task<ActionResult<IReadOnlyList<UserSkillDto>>> Skills(CancellationToken ct) => Ok(await profiles.GetSkillsAsync(CurrentUserId, ct));

    [HttpPut("skills")]
    public async Task<ActionResult<IReadOnlyList<UserSkillDto>>> ReplaceSkills(IReadOnlyList<UserSkillRequest> request, CancellationToken ct) => Ok(await profiles.ReplaceSkillsAsync(CurrentUserId, request, ct));

    [HttpGet("applications")]
    public async Task<ActionResult<IReadOnlyList<ApplicationDto>>> Applications(CancellationToken ct) => Ok(await applications.MineAsync(CurrentUserId, ct));

    [HttpPost("applications")]
    public async Task<ActionResult<ApplicationDto>> Apply(ApplicationRequest request, CancellationToken ct) => Created("/api/v1/seeker/applications", await applications.ApplyAsync(CurrentUserId, request, ct));

    [HttpPost("applications/{id:guid}/withdraw")]
    public async Task<IActionResult> Withdraw(Guid id, CancellationToken ct) { await applications.WithdrawAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpGet("saved-jobs")]
    public async Task<ActionResult<PageResult<SavedJobDto>>> SavedJobs([FromQuery] int page = 1, [FromQuery] int pageSize = 12, CancellationToken ct = default) =>
        Ok(await savedJobs.ListAsync(CurrentUserId, page, pageSize, ct));

    [HttpPut("saved-jobs/{jobId:guid}")]
    public async Task<IActionResult> SaveJob(Guid jobId, CancellationToken ct) { await savedJobs.SaveAsync(CurrentUserId, jobId, ct); return NoContent(); }

    [HttpDelete("saved-jobs/{jobId:guid}")]
    public async Task<IActionResult> RemoveSavedJob(Guid jobId, CancellationToken ct) { await savedJobs.RemoveAsync(CurrentUserId, jobId, ct); return NoContent(); }

    [HttpGet("resumes")]
    public async Task<ActionResult<IReadOnlyList<ResumeDto>>> Resumes(CancellationToken ct) => Ok(await resumes.ListAsync(CurrentUserId, ct));

    [HttpPost("resumes")]
    public async Task<ActionResult<ResumeDto>> CreateResume(ResumeRequest request, CancellationToken ct) => Created("/api/v1/seeker/resumes", await resumes.CreateAsync(CurrentUserId, request, ct));

    [HttpPut("resumes/{id:guid}")]
    public async Task<ActionResult<ResumeDto>> UpdateResume(Guid id, ResumeRequest request, CancellationToken ct) => Ok(await resumes.UpdateAsync(CurrentUserId, id, request, ct));

    [HttpPost("resumes/{id:guid}/default")]
    public async Task<IActionResult> SetDefaultResume(Guid id, CancellationToken ct) { await resumes.SetDefaultAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpDelete("resumes/{id:guid}")]
    public async Task<IActionResult> DeleteResume(Guid id, CancellationToken ct) { await resumes.DeleteAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpGet("resumes/{id:guid}/pdf")]
    public async Task<IActionResult> ResumePdf(Guid id, [FromQuery] string? lang, CancellationToken ct)
    {
        var content = await resumes.DownloadPdfAsync(CurrentUserId, id, lang ?? "ar", ct);
        return File(content, "application/pdf", $"career-bridge-resume-{id:N}.pdf");
    }

    [HttpGet("recommendations/university")]
    public async Task<ActionResult<IReadOnlyList<UniversityRecommendationDto>>> UniversityRecommendations(CancellationToken ct) => Ok(await universities.StudentFeedAsync(CurrentUserId, ct));

    [HttpGet("referrals")]
    public async Task<ActionResult<IReadOnlyList<StudentUniversityReferralDto>>> UniversityReferrals(CancellationToken ct) => Ok(await universities.StudentReferralsAsync(CurrentUserId, ct));

    [HttpPost("referrals/{referralId:guid}/response")]
    public async Task<IActionResult> RespondToUniversityReferral(Guid referralId, StudentReferralResponseRequest request, CancellationToken ct)
    {
        await universities.RespondToStudentReferralAsync(CurrentUserId, referralId, request, ct);
        return NoContent();
    }
}
