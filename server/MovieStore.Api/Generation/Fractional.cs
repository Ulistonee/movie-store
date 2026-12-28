namespace MovieStore.Api.Generation;

public static class Fractional
{
    public static int Count(double average, Random rng)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(average);
        var whole = (int)Math.Floor(average);
        return whole + (rng.NextDouble() < average - whole ? 1 : 0);
    }

    public static Func<T, T> Times<T>(this double n, Func<T, T> fn, Random rng) => arg =>
        Enumerable.Range(0, Count(n, rng)).Aggregate(arg, (acc, _) => fn(acc));
} 