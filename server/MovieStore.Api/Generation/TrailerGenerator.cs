using Bogus;
using MovieStore.Api.Models;
using MovieStore.Api.Services;

namespace MovieStore.Api.Generation;

public class TrailerGenerator(ClipStore clips)
{
    public Trailer Generate(ulong seed, LocaleData locale, long index, MovieInfo movie)
    {
        var faker = FakerFactory.Create(seed, locale, index, "trailer");
        var style = GenreStyle.For(movie.Genre.Id);

        var withThirdClip = faker.Random.Bool();
        var picked = PickClips(faker, style, withThirdClip ? 3 : 2);
        var tagline = Card(faker, style, faker.PickRandom(locale.Trailer.Taglines.Append(locale.Trailer.ComingSoon)));
        var starring = Card(faker, style, $"{locale.Trailer.Starring}\n{faker.PickRandom(movie.Actors)}");
        var (firstCard, secondCard) = faker.Random.Bool() ? (tagline, starring) : (starring, tagline);

        var scenes = new List<Scene>
        {
            ClipScene(faker, style, picked[0], Round(faker.Random.Double(2.0, 2.5)), "fade"),
            firstCard,
            ClipScene(faker, style, picked[1], Round(faker.Random.Double(1.5, 2.0)), faker.PickRandom(style.Transitions)),
            secondCard,
        };
        if (withThirdClip)
            scenes.Add(ClipScene(faker, style, picked[2], 1.5, faker.PickRandom(style.Transitions)));
        var hitAt = Round(scenes.Sum(s => s.Duration));
        scenes.Add(new Scene("card", 2.0, Text: movie.Title, Animation: "zoom"));

        var music = new Music(
            faker.Random.Int(style.MinBpm, style.MaxBpm),
            faker.Random.Int(36, 47),
            faker.PickRandom(style.Moods),
            hitAt);
        var font = faker.PickRandom(style.Fonts);
        var voice = new Voiceover(faker.PickRandom(locale.Trailer.Narration), LineAt: 0.3, TitleAt: Round(hitAt + 0.15));
        music = music with
        {
            Bed = faker.PickRandom(style.Music.Beds),
            Beat = faker.PickRandom(style.Music.Beats),
            Lead = faker.PickRandom(style.Music.Leads),
            Motif = Motif(faker),
            Riser = faker.PickRandom(style.Music.Risers),
            Hit = faker.PickRandom(style.Music.Hits),
        };
        return new Trailer(scenes.ToArray(), music, font, voice);
    }

    private ClipInfo?[] PickClips(Faker faker, GenreStyle style, int count)
    {
        var matching = clips.All.Where(c => c.Tags.Intersect(style.Themes).Any()).ToList();
        IReadOnlyList<ClipInfo> pool = matching.Count >= count ? matching : clips.All;
        return pool.Count >= count
            ? faker.PickRandom(pool, count).ToArray()
            : new ClipInfo?[count];
    }

    private static Scene ClipScene(Faker faker, GenreStyle style, ClipInfo? clip, double duration, string transition)
    {
        var speed = Round(faker.Random.Double(0.6, 1.0));
        var maxStart = clip is null ? 0 : Math.Max(0, clip.Duration - duration * speed - 0.1);
        var start = Round(faker.Random.Double(0, maxStart));
        var zoomIn = faker.Random.Bool();
        var zoom = Round(faker.Random.Double(1.05, 1.18));
        return new Scene("clip", duration,
            Clip: clip is null ? null : $"/clips/{clip.File}",
            Start: start,
            Speed: speed,
            ZoomFrom: zoomIn ? 1 : zoom,
            ZoomTo: zoomIn ? zoom : 1,
            Grade: faker.PickRandom(style.Grades),
            Transition: transition);
    }

    private static int[] Motif(Faker faker)
    {
        var length = faker.Random.Int(3, 5);
        var notes = new int[length];
        notes[0] = faker.PickRandom(0, 4);
        for (var i = 1; i < length - 1; i++)
            notes[i] = Math.Clamp(notes[i - 1] + faker.PickRandom(-2, -1, 1, 2, 3), -2, 9);
        notes[^1] = faker.PickRandom(0, 2, 4, 7);
        return notes;
    }

    private static Scene Card(Faker faker, GenreStyle style, string text) =>
        new("card", 1.0, Text: text, Animation: faker.PickRandom(style.Animations));

    private static double Round(double value) => Math.Round(value, 2);
}
