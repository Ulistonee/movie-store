using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;
using MovieStore.Api.Models;

namespace MovieStore.Api.Generation;

public class MovieGenerator
{
    private readonly GenerationOptions _options;

    public MovieGenerator(IOptions<GenerationOptions> options)
    {
        _options = options.Value;
    }

    // Порядок вызовов faker не менять: иначе у тех же seed изменятся все фильмы.
    public MovieInfo Generate(ulong seed, LocaleData locale, long index)
    {
        var faker = FakerFactory.Create(seed, locale, index, "movie");

        var template = faker.PickRandom(locale.TitleTemplates);
        var title = Regex.Replace(template, @"\{(\w+)\}",
            m => faker.PickRandom(locale.Words[m.Groups[1].Value]));
        var actors = Enumerable.Range(0, faker.Random.Int(2, 4))
            .Select(_ => faker.Name.FullName())
            .ToArray();
        var year = faker.Random.Int(_options.MinYear, _options.MaxYear);
        var genre = faker.PickRandom(locale.Genres);

        return new MovieInfo(title, actors, year, genre);
    }
}
