using System.Text.RegularExpressions;
using CareerBridge.Application.Abstractions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;

namespace CareerBridge.Infrastructure.Files;

public sealed class LocalFileStorage : IFileStorage
{
    private static readonly Regex KeyPattern = new("^[a-f0-9]{32}\\.pdf$", RegexOptions.Compiled | RegexOptions.CultureInvariant);
    private readonly string _root;

    public LocalFileStorage(IConfiguration configuration, IHostEnvironment environment)
    {
        var configured = configuration["ResumeStorage:Root"];
        var root = string.IsNullOrWhiteSpace(configured) ? Path.Combine(environment.ContentRootPath, "App_Data", "resumes") : configured;
        _root = Path.GetFullPath(Path.IsPathRooted(root) ? root : Path.Combine(environment.ContentRootPath, root));
        Directory.CreateDirectory(_root);
    }

    public async Task<string> WriteAsync(ReadOnlyMemory<byte> content, CancellationToken cancellationToken)
    {
        if (content.Length is < 5 or > 10_000_000) throw new ArgumentOutOfRangeException(nameof(content), "PDF size is outside the allowed range.");
        var key = $"{Guid.NewGuid():N}.pdf";
        var path = SafePath(key);
        var temporary = path + ".tmp";
        await File.WriteAllBytesAsync(temporary, content.ToArray(), cancellationToken);
        File.Move(temporary, path, overwrite: false);
        return key;
    }

    public async Task<byte[]?> ReadAsync(string storageKey, CancellationToken cancellationToken)
    {
        var path = SafePath(storageKey);
        if (!File.Exists(path)) return null;
        var info = new FileInfo(path);
        if (info.Length > 10_000_000) throw new InvalidDataException("Stored PDF exceeds the allowed size.");
        return await File.ReadAllBytesAsync(path, cancellationToken);
    }

    public Task DeleteAsync(string storageKey, CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var path = SafePath(storageKey);
        if (File.Exists(path)) File.Delete(path);
        return Task.CompletedTask;
    }

    private string SafePath(string key)
    {
        if (!KeyPattern.IsMatch(key) || Path.GetFileName(key) != key) throw new InvalidDataException("Invalid PDF storage key.");
        var fullPath = Path.GetFullPath(Path.Combine(_root, key));
        if (!fullPath.StartsWith(_root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("Invalid PDF storage path.");
        return fullPath;
    }
}
