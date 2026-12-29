namespace MovieStore.Api.Generation;

public record GenreStyle(
    MusicStyle Music,
    string[] Themes,
    string[] Grades,
    string[] Transitions,
    string[] Animations,
    string[] Fonts,
    string[] Moods,
    int MinBpm,
    int MaxBpm)
{
    public static GenreStyle For(string genreId) => Styles.GetValueOrDefault(genreId, Default);

    private static readonly GenreStyle Default = new(
        Music: new(
            Beds: ["pad", "drone", "ostinato", "arp", "keys"],
            Beats: ["thump", "taiko", "heartbeat", "tick", "bounce", "none"],
            Leads: ["bell", "piano", "synth", "strings"],
            Risers: ["noise", "tone", "roll"],
            Hits: ["braam", "stab", "gong", "boom"]),
        Themes: [],
        Grades: ["teal-orange", "noir", "warm", "cold", "bleach", "vivid", "sepia", "dream", "toxic"],
        Transitions: ["cut", "fade", "flash", "whip", "glitch"],
        Animations: ["fade", "zoom", "spread", "rise", "flicker", "type"],
        Fonts: ["oswald", "playfair", "russo", "cormorant", "unbounded"],
        Moods: ["minor", "dark", "epic", "bright", "tender", "tense"],
        MinBpm: 70, MaxBpm: 110);

    private static readonly Dictionary<string, GenreStyle> Styles = new()
    {
        ["action"] = new(
            new(["ostinato", "pad"], ["taiko", "thump"], ["synth", "strings"], ["roll", "noise"], ["braam", "stab"]),
            ["chase", "cars", "fire", "explosion", "city", "storm"],
            ["teal-orange", "bleach", "cold"], ["cut", "flash", "whip"], ["zoom", "spread", "rise"],
            ["oswald", "russo"], ["epic", "minor"], 95, 120),
        ["adventure"] = new(
            new(["arp", "pad"], ["taiko", "thump"], ["strings", "bell"], ["tone", "roll"], ["stab", "braam"]),
            ["mountains", "desert", "ocean", "forest", "sky", "snow", "water"],
            ["warm", "teal-orange", "vivid"], ["fade", "cut", "whip"], ["zoom", "spread", "rise"],
            ["playfair", "oswald", "cormorant"], ["epic", "bright"], 80, 105),
        ["animation"] = new(
            new(["arp", "keys"], ["bounce"], ["bell", "piano"], ["tone"], ["stab"]),
            ["colorful", "animals", "bright", "kids", "magic", "sky"],
            ["vivid", "warm"], ["cut", "whip", "flash"], ["rise", "zoom", "type"],
            ["unbounded", "russo"], ["bright"], 100, 125),
        ["comedy"] = new(
            new(["keys", "arp"], ["bounce", "none"], ["piano", "bell"], ["tone"], ["stab"]),
            ["party", "kids", "animals", "bright", "colorful", "celebration", "people"],
            ["vivid", "warm"], ["cut", "whip"], ["rise", "type", "zoom"],
            ["unbounded", "russo", "oswald"], ["bright"], 100, 125),
        ["crime"] = new(
            new(["ostinato", "drone"], ["tick", "thump"], ["synth", "piano"], ["noise"], ["boom", "braam"]),
            ["city", "night", "neon", "rain", "cars"],
            ["noir", "cold", "teal-orange"], ["cut", "flash", "glitch"], ["type", "fade", "spread"],
            ["oswald", "russo"], ["dark", "minor", "tense"], 85, 105),
        ["documentary"] = new(
            new(["pad", "keys"], ["none", "thump"], ["piano", "strings"], ["tone"], ["gong", "stab"]),
            ["animals", "nature", "ocean", "crowd", "space", "sky", "city"],
            ["warm", "cold", "teal-orange"], ["fade", "cut"], ["fade", "rise", "type"],
            ["oswald", "playfair"], ["minor", "epic"], 70, 90),
        ["drama"] = new(
            new(["pad", "keys"], ["none", "heartbeat"], ["piano", "strings"], ["tone"], ["gong", "boom"]),
            ["people", "rain", "sunset", "water", "couple", "ocean"],
            ["warm", "bleach", "cold", "dream"], ["fade", "cut"], ["fade", "rise", "spread"],
            ["playfair", "cormorant"], ["minor", "tender"], 70, 90),
        ["fantasy"] = new(
            new(["pad", "arp"], ["taiko", "none"], ["bell", "strings"], ["tone", "noise"], ["gong", "braam"]),
            ["castle", "forest", "fog", "magic", "mountains", "snow", "sky"],
            ["dream", "warm", "teal-orange"], ["fade", "flash"], ["zoom", "spread", "fade"],
            ["cormorant", "playfair"], ["epic", "minor"], 75, 95),
        ["horror"] = new(
            new(["drone"], ["heartbeat", "tick", "none"], ["bell", "piano"], ["noise"], ["boom"]),
            ["dark", "abandoned", "fog", "forest", "storm", "smoke"],
            ["noir", "cold", "toxic"], ["flash", "glitch", "cut"], ["flicker", "fade", "zoom"],
            ["cormorant", "oswald"], ["dark", "tense"], 60, 80),
        ["mystery"] = new(
            new(["drone", "arp"], ["tick", "heartbeat"], ["bell", "piano"], ["noise", "tone"], ["boom", "gong"]),
            ["fog", "night", "abandoned", "forest", "rain", "dark"],
            ["cold", "noir", "toxic"], ["fade", "glitch", "cut"], ["flicker", "type", "fade"],
            ["cormorant", "playfair", "oswald"], ["dark", "minor", "tense"], 65, 85),
        ["romance"] = new(
            new(["keys", "pad"], ["none"], ["piano", "strings"], ["tone"], ["gong", "stab"]),
            ["couple", "sunset", "beach", "flowers", "rain"],
            ["dream", "warm"], ["fade"], ["fade", "rise", "spread"],
            ["playfair", "cormorant"], ["tender", "bright"], 70, 90),
        ["sci-fi"] = new(
            new(["arp", "drone"], ["thump", "tick"], ["synth", "bell"], ["tone", "noise"], ["braam", "boom"]),
            ["space", "tech", "neon", "lab"],
            ["cold", "teal-orange", "toxic"], ["glitch", "flash", "cut"], ["type", "spread", "zoom"],
            ["russo", "unbounded", "oswald"], ["epic", "tense"], 85, 110),
        ["thriller"] = new(
            new(["ostinato", "drone"], ["tick", "heartbeat", "thump"], ["synth", "piano"], ["noise", "roll"], ["braam", "boom"]),
            ["night", "chase", "dark", "rain", "storm", "cars", "city"],
            ["cold", "bleach", "noir"], ["cut", "flash", "glitch"], ["type", "zoom", "flicker"],
            ["oswald", "russo"], ["tense", "dark", "minor"], 90, 115),
        ["war"] = new(
            new(["ostinato", "drone"], ["taiko", "thump"], ["strings", "synth"], ["roll", "noise"], ["braam", "boom"]),
            ["smoke", "fire", "ruins", "soldiers", "explosion", "storm"],
            ["bleach", "noir", "sepia"], ["cut", "flash", "whip"], ["spread", "zoom", "rise"],
            ["oswald", "russo"], ["epic", "minor"], 70, 95),
        ["western"] = new(
            new(["arp", "keys"], ["thump", "none"], ["strings", "bell"], ["tone"], ["stab", "gong"]),
            ["desert", "horses", "sunset"],
            ["sepia", "warm"], ["fade", "cut"], ["spread", "fade", "rise"],
            ["playfair", "oswald", "cormorant"], ["minor", "epic"], 70, 95),
    };
}

public record MusicStyle(string[] Beds, string[] Beats, string[] Leads, string[] Risers, string[] Hits);
