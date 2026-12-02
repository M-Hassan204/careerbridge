using CareerBridge.Application.Common;
using CareerBridge.Application.Contracts;
using CareerBridge.Application.Services;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[Route("api/v1/auth")]
public sealed class AuthController(AuthService auth, IAntiforgery antiforgery) : ApiControllerBase
{
    [HttpGet("csrf")]
    [AllowAnonymous]
    public IActionResult Csrf()
    {
        Response.Headers.CacheControl = "no-store";
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        return Ok(new { token = tokens.RequestToken });
    }

    [HttpPost("register/job-seeker")]
    [AllowAnonymous]
    [ProducesResponseType<UserDto>(StatusCodes.Status201Created)]
    public async Task<ActionResult<UserDto>> RegisterJobSeeker(RegisterJobSeekerRequest request, CancellationToken ct)
    {
        var user = await auth.RegisterJobSeekerAsync(request, ct);
        return Created("/api/v1/auth/me", user);
    }

    [HttpPost("register/recruiter")]
    [AllowAnonymous]
    [ProducesResponseType<UserDto>(StatusCodes.Status201Created)]
    public async Task<ActionResult<UserDto>> RegisterRecruiter(RegisterRecruiterRequest request, CancellationToken ct)
    {
        var user = await auth.RegisterRecruiterAsync(request, ct);
        return Created("/api/v1/auth/me", user);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request, CancellationToken ct) => Ok(new LoginResponse(await auth.LoginAsync(request, ct)));

    [HttpPost("logout")]
    [AllowAnonymous]
    public async Task<IActionResult> Logout(CancellationToken ct) { await auth.LogoutAsync(ct); return NoContent(); }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> Current(CancellationToken ct) => Ok(await auth.CurrentAsync(ct));

    [HttpGet("account")]
    [Authorize]
    public async Task<ActionResult<AccountDetailsDto>> Account(CancellationToken ct) => Ok(await auth.AccountAsync(CurrentUserId, ct));

    [HttpPut("account")]
    [Authorize]
    public async Task<ActionResult<AccountDetailsDto>> UpdateAccount(UpdateAccountRequest request, CancellationToken ct) =>
        Ok(await auth.UpdateAccountAsync(CurrentUserId, request, ct));

    [HttpPost("change-password")]
    [Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        await auth.ChangePasswordAsync(CurrentUserId, request, ct);
        return NoContent();
    }
}
