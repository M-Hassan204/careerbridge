using System.Security.Claims;
using CareerBridge.Application.Common;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Controllers;

[ApiController]
public abstract class ApiControllerBase : ControllerBase
{
    protected Guid CurrentUserId
    {
        get
        {
            var value = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return Guid.TryParse(value, out var id) ? id : throw AppException.Unauthorized();
        }
    }
}
