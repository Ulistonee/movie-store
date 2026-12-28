using System.Text;

namespace MovieStore.Api.Generation;

public static class SeedFactory
{
    public static int Create(ulong userSeed, string locale, long index, string stream)
    {
        var hash = 14695981039346656037UL;
        foreach (var b in Encoding.UTF8.GetBytes($"{userSeed}|{locale}|{index}|{stream}"))
            hash = unchecked((hash ^ b) * 1099511628211UL);
        return unchecked((int)(hash ^ (hash >> 32)));
    }
}