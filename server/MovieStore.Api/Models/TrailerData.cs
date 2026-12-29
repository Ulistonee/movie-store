namespace MovieStore.Api.Models;

public record TrailerData(
    string[] Taglines,
    string Starring,
    string ComingSoon,
    string[] Narration,
    string Voice
);
