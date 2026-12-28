using Bogus;
using MovieStore.Api.Models;

namespace MovieStore.Api.Generation;

public static class FakerFactory
{
    public static Faker Create(ulong seed, LocaleData locale, long index, string stream) =>
        new(locale.BogusLocale)
        {
            Random = new Randomizer(SeedFactory.Create(seed, locale.Code, index, stream))
        };
}
