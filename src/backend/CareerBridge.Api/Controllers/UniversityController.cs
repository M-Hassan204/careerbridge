using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/university")]
[Authorize(Roles = CareerRoles.UniversityRepresentative)]
public sealed class UniversityController(UniversityService universities) : ApiControllerBase
{
    [HttpGet("me")]
    public async Task<ActionResult<UniversityDto>> MyUniversity(CancellationToken ct) => Ok(await universities.MyUniversityAsync(CurrentUserId, ct));

    [HttpGet("students")]
    public async Task<ActionResult<PageResult<UniversityStudentDto>>> Students(
        [FromQuery] CareerBridge.Domain.UniversityAffiliationStatus? status = null, [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await universities.StudentsAsync(CurrentUserId, status, page, pageSize, ct));

    [HttpPatch("students/{profileId:guid}/affiliation")]
    public async Task<IActionResult> ReviewStudent(Guid profileId, UniversityAffiliationReviewRequest request, CancellationToken ct)
    {
        await universities.ReviewStudentAsync(CurrentUserId, profileId, request, ct);
        return NoContent();
    }

    [HttpDelete("students/{profileId:guid}/affiliation")]
    public async Task<IActionResult> RemoveStudent(Guid profileId, CancellationToken ct)
    {
        await universities.RemoveStudentAsync(CurrentUserId, profileId, ct);
        return NoContent();
    }

    [HttpGet("recommendations")]
    public async Task<ActionResult<PageResult<UniversityRecommendationDto>>> Recommendations([FromQuery] int page = 1,
        [FromQuery] int pageSize = 20, CancellationToken ct = default) => Ok(await universities.MyRecommendationsAsync(CurrentUserId, page, pageSize, ct));

    [HttpPost("recommendations")]
    public async Task<ActionResult<UniversityRecommendationDto>> Recommend(UniversityRecommendationRequest request, CancellationToken ct) =>
        Created("/api/v1/university/recommendations", await universities.RecommendAsync(CurrentUserId, request.JobId, ct));

    [HttpDelete("recommendations/{id:guid}")]
    public async Task<IActionResult> RemoveRecommendation(Guid id, CancellationToken ct)
    {
        await universities.DeleteRecommendationAsync(CurrentUserId, id, ct);
        return NoContent();
    }

    [HttpGet("referrals")]
    public async Task<ActionResult<PageResult<UniversityReferralDto>>> Referrals([FromQuery] int page = 1,
        [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await universities.MyReferralsAsync(CurrentUserId, page, pageSize, ct));

    [HttpPost("referrals")]
    public async Task<ActionResult<UniversityReferralDto>> ReferStudent(UniversityStudentReferralRequest request, CancellationToken ct) =>
        Created("/api/v1/university/referrals", await universities.ReferStudentAsync(CurrentUserId, request, ct));
}
