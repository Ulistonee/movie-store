using System.Text.Json;
using MovieStore.Api.Models;

namespace MovieStore.Api.Services;

public class ClipStore
{
    private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };

    public ClipStore(IWebHostEnvironment env)
    {
        var path = Path.Combine(env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot"), "clips", "clips.json");
        All = File.Exists(path)
            ? JsonSerializer.Deserialize<ClipInfo[]>(File.ReadAllText(path), JsonOptions) ?? []
            : [];
        All = All.OrderBy(c => c.Id, StringComparer.Ordinal).ToArray();
    }

    public IReadOnlyList<ClipInfo> All { get; }
}
