using System.Diagnostics.CodeAnalysis;
using System.Text.Json;
using MovieStore.Api.Models;

namespace MovieStore.Api.Services;

public class LocaleStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly Dictionary<string, LocaleData> _locales =
        new(StringComparer.OrdinalIgnoreCase);

    public LocaleStore()
    {
        var folder = Path.Combine(AppContext.BaseDirectory, "Locales");

        foreach (var file in Directory.GetFiles(folder, "*.json"))
        {
            var json = File.ReadAllText(file);
            var locale = JsonSerializer.Deserialize<LocaleData>(json, JsonOptions)
                ?? throw new InvalidOperationException($"Не удалось прочитать локаль из {file}");

            _locales[locale.Code] = locale;
        }
    }

    public IReadOnlyCollection<LocaleData> All => _locales.Values.OrderBy(l => l.Code).ToList();

    public bool TryGet(string code, [NotNullWhen(true)] out LocaleData? locale) =>
        _locales.TryGetValue(code, out locale);
}
