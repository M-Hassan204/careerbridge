using System.Text.Json;
using CareerBridge.Application.Common;
using CareerBridge.Domain.Common;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CareerBridge.Api.Middleware;

public sealed class ApiExceptionMiddleware(RequestDelegate next, ILogger<ApiExceptionMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        try { await next(context); }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested) { }
        catch (Exception exception)
        {
            var (status, code, title) = exception switch
            {
                AppException app => (app.StatusCode, app.Code, app.Message),
                DomainException domain => (400, "invalid_request", domain.Message),
                ArgumentException argument => (400, "invalid_request", argument.Message),
                AntiforgeryValidationException => (400, "csrf_validation_failed", "انتهت صلاحية التحقق. حدّث الصفحة وحاول مرة أخرى."),
                JsonException => (400, "invalid_json", "تعذر قراءة بيانات الطلب."),
                DbUpdateConcurrencyException => (409, "concurrent_update", "تغير السجل منذ فتحه. حدّث البيانات ثم أعد المحاولة."),
                _ => (500, "internal_error", "حدث خطأ غير متوقع. أعد المحاولة لاحقًا.")
            };

            if (status >= 500) logger.LogError(exception, "Unhandled API failure. TraceId {TraceId}", context.TraceIdentifier);
            else logger.LogInformation("API request rejected. TraceId {TraceId}, Code {ErrorCode}", context.TraceIdentifier, code);
            if (context.Response.HasStarted) throw;
            context.Response.Clear();
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/problem+json";
            var problem = new ProblemDetails { Status = status, Title = title, Instance = context.Request.Path };
            problem.Extensions["code"] = code;
            problem.Extensions["traceId"] = context.TraceIdentifier;
            await context.Response.WriteAsJsonAsync(problem, cancellationToken: context.RequestAborted);
        }
    }
}
