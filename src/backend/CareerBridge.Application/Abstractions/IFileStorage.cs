namespace CareerBridge.Application.Abstractions;

public interface IFileStorage
{
    Task<string> WriteAsync(ReadOnlyMemory<byte> content, CancellationToken cancellationToken);
    Task<byte[]?> ReadAsync(string storageKey, CancellationToken cancellationToken);
    Task DeleteAsync(string storageKey, CancellationToken cancellationToken);
}
