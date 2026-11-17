using System.Security.Claims;
using CareerBridge.Application.Abstractions;
using Microsoft.AspNetCore.Mvc;

namespace CareerBridge.Api.Middleware;

public sealed class SuspensionGuardMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, IIdentityGateway identity)
    {
        if (context.User.Identity?.IsAuthenticated == true && !context.Request.Path.Equals("/api/v1/auth/logout", StringComparison.OrdinalIgnoreCase))
        {
            var value = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!Guid.TryParse(value, out _) || await identity.GetCurrentAsync(context.RequestAborted) is not { } current)
            {
                await WriteProblem(context, 401, "unauthorized", "Authentication is required.");
                return;
            }
            if (current.IsSuspended)
            {
                await WriteProblem(context, 403, "account_suspended", "تم إيقاف الحساب. تواصل مع إدارة المنصة.");
                return;
            }
        }
        await next(context);
    }

    private static async Task WriteProblem(HttpContext context, int status, string code, string title)
    {
        context.Response.StatusCode = status;
        context.Response.ContentType = "application/problem+json";
        var problem = new ProblemDetails { Status = status, Title = title, Instance = context.Request.Path };
        problem.Extensions["code"] = code;
        await context.Response.WriteAsJsonAsync(problem, cancellationToken: context.RequestAborted);
    }
}
