using MovieStore.Api.Models;

namespace MovieStore.Api.Generation;

public record MovieInfo(string Title, string[] Actors, int Year, GenreData Genre);
