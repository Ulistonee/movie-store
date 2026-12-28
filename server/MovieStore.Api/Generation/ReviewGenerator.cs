using MovieStore.Api.Models;

namespace MovieStore.Api.Generation;

public class ReviewGenerator
{
    // Количество и каждый отзыв берутся из своих потоков: при смене 2.7 на 3.2
    // первые отзывы остаются прежними, а новый добавляется в конец.
    public Review[] Generate(ulong seed, LocaleData locale, long index, double avgReviews)
    {
        var count = Fractional.Count(avgReviews,
            new Random(SeedFactory.Create(seed, locale.Code, index, "review-count")));

        return Enumerable.Range(1, count)
            .Select(i => CreateReview(seed, locale, index, i))
            .ToArray();
    }

    private static Review CreateReview(ulong seed, LocaleData locale, long index, int number)
    {
        var faker = FakerFactory.Create(seed, locale, index, $"review-{number}");
        var phrases = locale.ReviewPhrases;

        var author = faker.Name.FullName();
        var text = $"{faker.PickRandom(phrases.Openings)} {faker.PickRandom(phrases.Opinions)} {faker.PickRandom(phrases.Closings)}";

        return new Review(author, text);
    }
}
