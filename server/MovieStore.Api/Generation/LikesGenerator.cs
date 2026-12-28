using MovieStore.Api.Models;

namespace MovieStore.Api.Generation;

public class LikesGenerator
{
    public int Generate(ulong seed, LocaleData locale, long index, double avgLikes) =>
        Fractional.Count(avgLikes, new Random(SeedFactory.Create(seed, locale.Code, index, "likes")));
}
