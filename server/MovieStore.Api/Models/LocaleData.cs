namespace MovieStore.Api.Models;

public record LocaleData(
    string Code,
    string Name,
    string BogusLocale,
    string[] TitleTemplates,
    Dictionary<string, string[]> Words,
    GenreData[] Genres,
    ReviewPhrases ReviewPhrases,
    TrailerData Trailer
);