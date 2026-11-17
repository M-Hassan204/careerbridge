using CareerBridge.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace CareerBridge.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<AuthService>();
        services.AddScoped<JobsService>();
        services.AddScoped<ProfileService>();
        services.AddScoped<ApplicationsService>();
        services.AddScoped<SavedJobsService>();
        services.AddScoped<NotificationsService>();
        services.AddScoped<ResumeService>();
        services.AddScoped<RecruiterService>();
        services.AddScoped<AdminService>();
        services.AddScoped<UniversityService>();
        return services;
    }
}
