using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/admin")]
[Authorize(Roles = CareerRoles.Admin)]
public sealed class AdminController(AdminService admin) : ApiControllerBase
{
    [HttpGet("overview")]
    public async Task<ActionResult<AdminOverviewDto>> Overview(CancellationToken ct) => Ok(await admin.OverviewAsync(ct));

    [HttpGet("companies/pending")]
    public async Task<ActionResult<PageResult<CompanyDto>>> PendingCompanies([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await admin.PendingCompaniesAsync(page, pageSize, ct));

    [HttpPost("companies/{id:guid}/review")]
    public async Task<ActionResult<CompanyDto>> ReviewCompany(Guid id, ReviewRequest request, CancellationToken ct) =>
        Ok(await admin.ReviewCompanyAsync(id, request, ct));

    [HttpGet("jobs/pending")]
    public async Task<ActionResult<PageResult<JobListItemDto>>> PendingJobs([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default) =>
        Ok(await admin.PendingJobsAsync(page, pageSize, ct));

    [HttpGet("jobs/{id:guid}")]
    public async Task<ActionResult<JobReviewDto>> PendingJobDetails(Guid id, CancellationToken ct) => Ok(await admin.PendingJobDetailsAsync(id, ct));

    [HttpPost("jobs/{id:guid}/review")]
    public async Task<ActionResult<JobListItemDto>> ReviewJob(Guid id, ReviewRequest request, CancellationToken ct) =>
        Ok(await admin.ReviewJobAsync(id, request, ct));

    [HttpGet("users")]
    public async Task<ActionResult<PageResult<UserSummaryDto>>> Users([FromQuery] string? search, [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25, CancellationToken ct = default) => Ok(await admin.UsersAsync(search, page, pageSize, ct));

    [HttpPatch("users/{id:guid}/suspension")]
    public async Task<IActionResult> SetUserSuspension(Guid id, SuspensionRequest request, CancellationToken ct)
    {
        await admin.SuspendUserAsync(CurrentUserId, id, request.Suspended, ct);
        return NoContent();
    }

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> Categories(CancellationToken ct) => Ok(await admin.CategoriesAsync(ct));

    [HttpPost("categories")]
    public async Task<ActionResult<CategoryDto>> CreateCategory(CategoryRequest request, CancellationToken ct) =>
        Created("/api/v1/admin/categories", await admin.CreateCategoryAsync(request.Name, request.Slug, ct));

    [HttpPut("categories/{id:guid}")]
    public async Task<ActionResult<CategoryDto>> UpdateCategory(Guid id, CategoryRequest request, CancellationToken ct) =>
        Ok(await admin.UpdateCategoryAsync(id, request.Name, request.Slug, request.IsActive, ct));

    [HttpGet("skills")]
    public async Task<ActionResult<IReadOnlyList<SkillDto>>> Skills(CancellationToken ct) => Ok(await admin.AllSkillsAsync(ct));

    [HttpPost("skills")]
    public async Task<ActionResult<SkillDto>> CreateSkill([FromBody] SkillAdminRequest request, CancellationToken ct) =>
    Ok(await admin.CreateSkillAsync(request.Name, request.CategoryId, ct));
    [HttpPut("skills/{id:guid}")]
    public async Task<ActionResult<SkillDto>> UpdateSkill(Guid id, [FromBody] SkillAdminRequest request, CancellationToken ct) =>
    Ok(await admin.UpdateSkillAsync(id, request.Name, request.CategoryId, request.IsActive, ct));

    [HttpGet("universities")]
    public async Task<ActionResult<IReadOnlyList<UniversityDto>>> Universities(CancellationToken ct) => Ok(await admin.UniversitiesAsync(ct));

    [HttpPost("universities")]
    public async Task<ActionResult<UniversityDto>> CreateUniversity(UniversityRequest request, CancellationToken ct) =>
        Created("/api/v1/admin/universities", await admin.CreateUniversityAsync(request, ct));

    [HttpPut("universities/{id:guid}")]
    public async Task<ActionResult<UniversityDto>> UpdateUniversity(Guid id, UniversityRequest request, CancellationToken ct) =>
        Ok(await admin.UpdateUniversityAsync(id, request, request.IsActive, ct));

    [HttpPost("university-representatives")]
    public async Task<ActionResult<UserDto>> CreateUniversityRepresentative(UniversityRepresentativeRequest request, CancellationToken ct) =>
        Created("/api/v1/admin/university-representatives", await admin.CreateUniversityRepresentativeAsync(request, ct));
}
