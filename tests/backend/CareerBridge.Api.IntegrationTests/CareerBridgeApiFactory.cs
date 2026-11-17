using CareerBridge.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CareerBridge.Api.IntegrationTests;

internal sealed class CareerBridgeApiFactory : WebApplicationFactory<Program>
{
    private readonly SqlConnectionStringBuilder _connection;
    private readonly Dictionary<string, string?> _previousEnvironment = [];
    private readonly string _storageRoot;

    public CareerBridgeApiFactory()
    {
        var server = Environment.GetEnvironmentVariable("CAREERBRIDGE_TEST_SQL_SERVER") ?? "localhost";
        _connection = new SqlConnectionStringBuilder
        {
            DataSource = server,
            InitialCatalog = $"CareerBridge_Test_{Guid.NewGuid():N}",
            IntegratedSecurity = true,
            TrustServerCertificate = true,
            MultipleActiveResultSets = true
        };
        _storageRoot = Path.Combine(Path.GetTempPath(), _connection.InitialCatalog);
        SetEnvironment("ConnectionStrings__Default", _connection.ConnectionString);
        SetEnvironment("Admin__Email", "platform-test-admin@example.test");
        SetEnvironment("Admin__Password", "AdminPass2026");
        SetEnvironment("ResumeStorage__Root", _storageRoot);
        SetEnvironment("Cors__Origins__0", "http://localhost:5173");
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureLogging(logging => logging.AddConsole().SetMinimumLevel(LogLevel.Error));
        builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(
            new Dictionary<string, string?>
            {
                ["ConnectionStrings:Default"] = _connection.ConnectionString,
                ["Cors:Origins:0"] = "http://localhost:5173",
                ["ResumeStorage:Root"] = _storageRoot,
                ["Admin:Email"] = "platform-test-admin@example.test",
                ["Admin:Password"] = "AdminPass2026"
            }));
    }

    public async Task DeleteTestDatabaseAsync()
    {
        await DisposeAsync();
        try
        {
            SqlConnection.ClearAllPools();
            var databaseName = _connection.InitialCatalog;
            var master = new SqlConnectionStringBuilder(_connection.ConnectionString) { InitialCatalog = "master" };
            await using var connection = new SqlConnection(master.ConnectionString);
            await connection.OpenAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"IF DB_ID(N'{databaseName}') IS NOT NULL BEGIN ALTER DATABASE [{databaseName}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{databaseName}]; END";
            await command.ExecuteNonQueryAsync();
            if (Directory.Exists(_storageRoot)) Directory.Delete(_storageRoot, recursive: true);
        }
        finally
        {
            foreach (var (key, value) in _previousEnvironment) Environment.SetEnvironmentVariable(key, value);
        }
    }

    private void SetEnvironment(string key, string value)
    {
        _previousEnvironment[key] = Environment.GetEnvironmentVariable(key);
        Environment.SetEnvironmentVariable(key, value);
    }
}
