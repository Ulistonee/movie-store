using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using MovieStore.Api.Generation;
using MovieStore.Api.Models;
using MovieStore.Api.Services;
using MovieStore.Api.Voice;

namespace MovieStore.Api.Controllers;

[ApiController]
[Route("api/movies")]
public class MoviesController(
    LocaleStore locales,
    MovieGenerator movies,
    LikesGenerator likesGenerator,
    ReviewGenerator reviewGenerator,
    TrailerGenerator trailerGenerator,
    VoiceService voice,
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
            return UnknownLocale(locale);

        var pageSize = options.Value.PageSize;
        var firstIndex = (long)(page - 1) * pageSize + 1;

        return Enumerable.Range(0, pageSize)
            .Select(i => Build(seed!.Value, localeData, firstIndex + i, likes, reviews))
            .ToArray();
    }

    [HttpGet("{index:long}/voice")]
    public async Task<IActionResult> GetVoice(
        [Range(1, long.MaxValue)] long index,
        [Required] string locale,
        [Required] ulong? seed,
        CancellationToken ct)
    {
        if (!locales.TryGet(locale, out var localeData))
            return UnknownLocale(locale);
        if (!voice.HasVoice(localeData.Trailer.Voice))
            return NotFound();

        var info = movies.Generate(seed!.Value, localeData, index);
        var trailer = trailerGenerator.Generate(seed.Value, localeData, index, info);
        var track = await voice.RenderAsync(
            localeData.Trailer.Voice, trailer.Voice!, info.Title, trailer.Scenes.Sum(s => s.Duration), ct);

        Response.Headers["Voice-Segments"] = track.Segments;
        Response.Headers.CacheControl = "public, max-age=86400";
        return File(track.Wav, "audio/wav");
    }

    private ActionResult UnknownLocale(string locale) =>
        ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]>
        {
            ["locale"] = [$"Unknown locale '{locale}'."]
        }));

    private Movie Build(ulong seed, LocaleData locale, long index, double likes, double reviews)
    {
        var info = movies.Generate(seed, locale, index);
        var trailer = trailerGenerator.Generate(seed, locale, index, info);
        trailer = voice.HasVoice(locale.Trailer.Voice)
            ? trailer with { Voice = trailer.Voice! with { Url = $"/api/movies/{index}/voice?locale={Uri.EscapeDataString(locale.Code)}&seed={seed}" } }
            : trailer with { Voice = null };
        return new Movie(
            index,
            info.Title,
            info.Actors,
            info.Year,
            info.Genre,
            likesGenerator.Generate(seed, locale, index, likes),
            reviewGenerator.Generate(seed, locale, index, reviews),
            trailer);
    }
}
