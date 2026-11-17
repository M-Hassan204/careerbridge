using System.Text.Json;
using System.Text.Json.Serialization;
using CareerBridge.Application;
using CareerBridge.Api.Middleware;
using CareerBridge.Infrastructure;
using CareerBridge.Infrastructure.Persistence;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var production = builder.Environment.IsProduction();

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration, production);
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-CSRF-TOKEN";
    options.Cookie.Name = ".CareerBridge.Csrf";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = production ? CookieSecurePolicy.Always : CookieSecurePolicy.SameAsRequest;
});
builder.Services.AddControllersWithViews(options => options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()))
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
    });
builder.Services.AddOpenApi();
builder.Services.AddHealthChecks();

var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://localhost:5173"];
if (origins.Length == 0 || origins.Any(x => string.IsNullOrWhiteSpace(x) || x == "*" || !Uri.TryCreate(x, UriKind.Absolute, out _)))
    throw new InvalidOperationException("Cors:Origins must list exact absolute origins; wildcards are not allowed with credentials.");
builder.Services.AddCors(options => options.AddPolicy("Frontend", policy => policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

var app = builder.Build();
app.UseMiddleware<ApiExceptionMiddleware>();
app.UseHttpsRedirection();
app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<SuspensionGuardMiddleware>();
app.UseStatusCodePages(async (StatusCodeContext statusContext) =>
{
    var response = statusContext.HttpContext.Response;
    response.ContentType = "application/problem+json";
    var title = response.StatusCode switch
    {
        401 => "Authentication is required.",
        403 => "You do not have permission to access this resource.",
        _ => "The request could not be completed."
    };
    await response.WriteAsJsonAsync(new ProblemDetails { Status = response.StatusCode, Title = title, Instance = statusContext.HttpContext.Request.Path },
        cancellationToken: statusContext.HttpContext.RequestAborted);
});

app.MapHealthChecks("/health/live").AllowAnonymous();
app.MapGet("/health/ready", async (CareerBridgeDbContext db, CancellationToken ct) =>
    await db.Database.CanConnectAsync(ct) ? Results.Ok(new { status = "ready" }) : Results.Problem("Database is unavailable.", statusCode: 503)).AllowAnonymous();
if (app.Environment.IsDevelopment()) app.MapOpenApi();
app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<CareerBridgeDbContext>();
    if (app.Environment.IsEnvironment("Testing"))
        await db.Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<DatabaseSeeder>().SeedAsync(CancellationToken.None);
}

app.Run();

public partial class Program;
