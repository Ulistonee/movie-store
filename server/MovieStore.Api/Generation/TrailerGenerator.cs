using Bogus;
using MovieStore.Api.Models;
using MovieStore.Api.Services;

namespace MovieStore.Api.Generation;

public class TrailerGenerator(ClipStore clips)
{
    private static readonly string[] Grades = ["teal-orange", "noir", "warm", "cold", "bleach"];
    private static readonly string[] Transitions = ["cut", "fade", "flash"];
    private static readonly string[] CardAnimations = ["fade", "zoom", "spread"];
    private static readonly string[] Fonts = ["oswald", "playfair", "russo"];
    private static readonly string[] Moods = ["minor", "dark", "epic"];

    public Trailer Generate(ulong seed, LocaleData locale, long index, MovieInfo movie)
    {
        var faker = FakerFactory.Create(seed, locale, index, "trailer");
        var withThirdClip = faker.Random.Bool();
        var picked = PickClips(faker, withThirdClip ? 3 : 2);
        var grade = faker.PickRandom(Grades);

        var scenes = new List<Scene>
        {
            ClipScene(faker, picked[0], Round(faker.Random.Double(2.0, 2.5)), grade, "fade"),
            Card(faker, faker.PickRandom(locale.Trailer.Taglines), 1.0),
            ClipScene(faker, picked[1], Round(faker.Random.Double(1.5, 2.0)), grade, faker.PickRandom(Transitions)),
            Card(faker, $"{locale.Trailer.Starring}\n{movie.Actors[0]}", 1.0),
        };
        if (withThirdClip)
            scenes.Add(ClipScene(faker, picked[2], 1.5, faker.PickRandom(Grades), "flash"));
        var hitAt = Round(scenes.Sum(s => s.Duration));
        scenes.Add(new Scene("card", 2.0, Text: movie.Title, Animation: "zoom"));

        var music = new Music(faker.Random.Int(70, 110), faker.Random.Int(36, 47), faker.PickRandom(Moods), hitAt);
        return new Trailer(scenes.ToArray(), music, faker.PickRandom(Fonts));
    }

    private ClipInfo?[] PickClips(Faker faker, int count) =>
        clips.All.Count >= count
            ? faker.PickRandom(clips.All, count).ToArray()
            : new ClipInfo?[count]; // no clip library yet: the player draws a dark backdrop

    private static Scene ClipScene(Faker faker, ClipInfo? clip, double duration, string grade, string transition)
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
            Grade: grade,
            Transition: transition);
    }

    private static Scene Card(Faker faker, string text, double duration) =>
        new("card", duration, Text: text, Animation: faker.PickRandom(CardAnimations));

    private static double Round(double value) => Math.Round(value, 2);
}
