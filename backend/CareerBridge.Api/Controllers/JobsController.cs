using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/jobs")]
public sealed class JobsController(JobsService jobs, UniversityService universities) : ApiControllerBase
{
    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<PageResult<JobListItemDto>>> Search([FromQuery] JobSearchQuery query, CancellationToken ct) => Ok(await jobs.SearchAsync(query, SeekerUserId, ct));

    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<JobDetailsDto>> Get(Guid id, CancellationToken ct) => Ok(await jobs.GetAsync(id, SeekerUserId, ct));

    [HttpGet("categories")]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<CategoryDto>>> Categories(CancellationToken ct) => Ok(await jobs.CategoriesAsync(ct));

    [HttpGet("skills")]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<SkillDto>>> Skills([FromQuery] Guid? categoryId, CancellationToken ct) => Ok(await jobs.SkillsAsync(categoryId, ct));
    [HttpGet("universities")]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<UniversityDto>>> Universities(CancellationToken ct) => Ok(await universities.PublicUniversitiesAsync(ct));

    [HttpGet("recommendations/skills")]
    [Authorize(Roles = CareerRoles.JobSeeker)]
    public async Task<ActionResult<IReadOnlyList<RecommendationDto>>> SkillRecommendations(CancellationToken ct) => Ok(await jobs.SkillRecommendationsAsync(CurrentUserId, ct));

    private Guid? SeekerUserId => User.IsInRole(CareerRoles.JobSeeker) ? CurrentUserId : null;
}
