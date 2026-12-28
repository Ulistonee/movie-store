namespace MovieStore.Api.Generation;

public class GenerationOptions
{
    public int PageSize { get; set; } = 20;
    public int MinYear { get; set; } = 1960;
    public int MaxYear { get; set; } = 2025;
}
