using CareerBridge.Application.Contracts;

namespace CareerBridge.Application.Abstractions;

public interface IIdentityGateway
{
    Task<UserDto> CreateAsync(string email, string password, string firstName, string lastName, string role, CancellationToken cancellationToken);
    Task<UserDto?> SignInAsync(string email, string password, CancellationToken cancellationToken);
    Task<UserDto?> GetCurrentAsync(CancellationToken cancellationToken);
    Task<AccountDetailsDto> GetAccountAsync(Guid userId, CancellationToken cancellationToken);
    Task<AccountDetailsDto> UpdateAccountAsync(Guid userId, UpdateAccountRequest request, CancellationToken cancellationToken);
    Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken cancellationToken);
    Task<UserDto?> GetByIdAsync(Guid userId, CancellationToken cancellationToken);
    Task<IReadOnlyList<UserDto>> GetByIdsAsync(IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken);
    Task SignOutAsync(CancellationToken cancellationToken);
    Task SetSuspendedAsync(Guid userId, bool suspended, CancellationToken cancellationToken);
    Task<PageResult<UserSummaryDto>> GetUsersAsync(string? search, int page, int pageSize, CancellationToken cancellationToken);
}
