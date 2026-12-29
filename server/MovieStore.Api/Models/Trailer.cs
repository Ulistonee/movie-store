namespace MovieStore.Api.Models;

public record Trailer(Scene[] Scenes, Music Music, string Font, Voiceover? Voice = null);

public record Voiceover(string Line, double LineAt, double TitleAt, string? Url = null);

public record Scene(
    string Kind,
    double Duration,
    string? Clip = null,
    double Start = 0,
    double Speed = 1,
    double ZoomFrom = 1,
    double ZoomTo = 1,
    string? Grade = null,
    string? Transition = null,
    string? Text = null,
    string? Animation = null);

public record Music(
    int Bpm,
    int RootNote,
    string Mood,
    double HitAt,
    string Bed = "pad",
    string Beat = "thump",
    string Lead = "synth",
    int[]? Motif = null,
    string Riser = "noise",
    string Hit = "braam");
