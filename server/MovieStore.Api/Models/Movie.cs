namespace MovieStore.Api.Models;

public record Movie(
    long Index,
    string Title,
    string[] Actors,
    int Year,
    GenreData Genre,
    int Likes,
    Review[] Reviews,
    Trailer Trailer);