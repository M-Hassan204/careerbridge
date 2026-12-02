using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/recruiter")]
[Authorize(Roles = CareerRoles.Recruiter)]
public sealed class RecruiterController(RecruiterService recruiter) : ApiControllerBase
{
    [HttpGet("company")]
    public async Task<ActionResult<CompanyDto>> Company(CancellationToken ct) => Ok(await recruiter.MyCompanyAsync(CurrentUserId, ct));

    [HttpPut("company")]
    public async Task<ActionResult<CompanyDto>> UpdateCompany(CompanyRequest request, CancellationToken ct) => Ok(await recruiter.UpdateCompanyAsync(CurrentUserId, request, ct));

    [HttpGet("jobs")]
    public async Task<ActionResult<PageResult<JobListItemDto>>> Jobs([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await recruiter.MyJobsAsync(CurrentUserId, page, pageSize, ct));

    [HttpGet("jobs/{id:guid}")]
    public async Task<ActionResult<RecruiterJobDto>> GetJob(Guid id, CancellationToken ct) => Ok(await recruiter.GetJobAsync(CurrentUserId, id, ct));

    [HttpPost("jobs")]
    public async Task<ActionResult<JobListItemDto>> CreateJob(JobForm request, CancellationToken ct) =>
        Created("/api/v1/recruiter/jobs", await recruiter.CreateJobAsync(CurrentUserId, request, ct));

    [HttpPut("jobs/{id:guid}")]
    public async Task<ActionResult<JobListItemDto>> UpdateJob(Guid id, JobForm request, CancellationToken ct) =>
        Ok(await recruiter.UpdateJobAsync(CurrentUserId, id, request, ct));

    [HttpPost("jobs/{id:guid}/submit")]
    public async Task<IActionResult> SubmitJob(Guid id, CancellationToken ct) { await recruiter.SubmitJobAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpPost("jobs/{id:guid}/close")]
    public async Task<IActionResult> CloseJob(Guid id, CancellationToken ct) { await recruiter.CloseJobAsync(CurrentUserId, id, ct); return NoContent(); }

    [HttpGet("jobs/{jobId:guid}/applicants")]
    public async Task<ActionResult<PageResult<ApplicantDto>>> Applicants(Guid jobId, [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20, [FromQuery] CareerBridge.Domain.ApplicationStatus? status = null, CancellationToken ct = default) =>
        Ok(await recruiter.ApplicantsAsync(CurrentUserId, jobId, page, pageSize, status, ct));

    [HttpGet("university-referrals")]
    public async Task<ActionResult<PageResult<RecruiterUniversityReferralDto>>> UniversityReferrals([FromQuery] int page = 1,
        [FromQuery] int pageSize = 20, [FromQuery] CareerBridge.Domain.UniversityReferralStatus? status = null, CancellationToken ct = default) =>
        Ok(await recruiter.UniversityReferralsAsync(CurrentUserId, page, pageSize, status, ct));

    [HttpPatch("university-referrals/{referralId:guid}")]
    public async Task<IActionResult> UpdateUniversityReferral(Guid referralId, UniversityReferralUpdateRequest request, CancellationToken ct)
    {
        await recruiter.UpdateUniversityReferralAsync(CurrentUserId, referralId, request, ct);
        return NoContent();
    }

    [HttpPatch("applications/{applicationId:guid}/status")]
    public async Task<IActionResult> UpdateApplicationStatus(Guid applicationId, ApplicationStatusRequest request, CancellationToken ct)
    {
        await recruiter.UpdateApplicationStatusAsync(CurrentUserId, applicationId, request.Status, ct);
        return NoContent();
    }

    [HttpGet("applications/{applicationId:guid}/profile")]
    public async Task<ActionResult<ApplicantProfileDto>> ApplicantProfile(Guid applicationId, CancellationToken ct) =>
        Ok(await recruiter.ApplicantProfileAsync(CurrentUserId, applicationId, ct));

    [HttpGet("applications/{applicationId:guid}/resume")]
    public async Task<IActionResult> ApplicantResume(Guid applicationId, [FromQuery] string? lang, CancellationToken ct)
    {
        var (content, fileName) = await recruiter.ApplicantResumePdfAsync(CurrentUserId, applicationId, lang ?? "ar", ct);
        return File(content, "application/pdf", fileName);
    }
}
