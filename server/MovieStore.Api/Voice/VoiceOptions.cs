namespace MovieStore.Api.Voice;

public class VoiceOptions
{
    public string Python { get; set; } = "python3";

    public string VoicesPath { get; set; } = "voices";

    public string? CachePath { get; set; }
}
