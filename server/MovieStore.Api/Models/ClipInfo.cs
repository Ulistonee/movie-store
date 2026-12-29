namespace MovieStore.Api.Models;

public record ClipInfo(string Id, string File, double Duration, string[] Tags, string Source);
