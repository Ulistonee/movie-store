using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using MovieStore.Api.Generation;
using MovieStore.Api.Models;
using MovieStore.Api.Services;

namespace MovieStore.Api.Controllers;

[ApiController]
[Route("api/movies")]
public class MoviesController(
    LocaleStore locales,
    MovieGenerator movies,
    LikesGenerator likesGenerator,
    ReviewGenerator reviewGenerator,
    TrailerGenerator trailerGenerator,
    IOptions<GenerationOptions> options) : ControllerBase
{
    [HttpGet]
    public ActionResult<Movie[]> GetPage(
        [Required] string locale,
        [Required] ulong? seed,
        [Range(0, 10)] double likes = 0,
        [Range(0, 10)] double reviews = 0,
        [Range(1, int.MaxValue)] int page = 1)
    {
        if (!locales.TryGet(locale, out var localeData))
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]>
            {
                ["locale"] = [$"Unknown locale '{locale}'."]
            }));

        var pageSize = options.Value.PageSize;
        var firstIndex = (long)(page - 1) * pageSize + 1;

        return Enumerable.Range(0, pageSize)
            .Select(i => Build(seed!.Value, localeData, firstIndex + i, likes, reviews))
            .ToArray();
    }

    private Movie Build(ulong seed, LocaleData locale, long index, double likes, double reviews)
    {
        var info = movies.Generate(seed, locale, index);
        return new Movie(
            index,
            info.Title,
            info.Actors,
            info.Year,
            info.Genre,
            likesGenerator.Generate(seed, locale, index, likes),
            reviewGenerator.Generate(seed, locale, index, reviews),
            trailerGenerator.Generate(seed, locale, index, info));
    }
}
