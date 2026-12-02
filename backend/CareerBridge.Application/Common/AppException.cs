namespace CareerBridge.Application.Common;

public sealed class AppException(int statusCode, string code, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
    public string Code { get; } = code;
    public static AppException BadRequest(string code, string message) => new(400, code, message);
    public static AppException Unauthorized(string message = "Sign in is required.") => new(401, "unauthorized", message);
    public static AppException Forbidden(string message = "This account cannot access the requested resource.") => new(403, "forbidden", message);
    public static AppException NotFound(string message = "The requested resource was not found.") => new(404, "not_found", message);
    public static AppException Conflict(string code, string message) => new(409, code, message);
}
