using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;
using MovieStore.Api.Models;

namespace MovieStore.Api.Voice;

public record VoiceTrack(byte[] Wav, string Segments);

public sealed class VoiceService : IDisposable
{
    private const string CacheVersion = "v1";
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(30);

    private readonly ILogger<VoiceService> _log;
    private readonly string _python;
    private readonly string _voices;
    private readonly string _worker;
    private readonly string _cache;
    private readonly SemaphoreSlim _lock = new(1, 1);
    private Process? _process;

    public VoiceService(IOptions<VoiceOptions> options, IWebHostEnvironment env, ILogger<VoiceService> log)
    {
        _log = log;
        var o = options.Value;
        _python = o.Python.Contains('/') || o.Python.Contains('\\') ? Path.GetFullPath(o.Python, env.ContentRootPath) : o.Python;
        _voices = Path.GetFullPath(o.VoicesPath, env.ContentRootPath);
        _worker = Path.Combine(AppContext.BaseDirectory, "Voice", "voice_worker.py");
        _cache = o.CachePath is null
            ? Path.Combine(Path.GetTempPath(), "movie-store-voice")
            : Path.GetFullPath(o.CachePath, env.ContentRootPath);
        Directory.CreateDirectory(_cache);

        if (!Directory.Exists(_voices) || !File.Exists(_worker))
            _log.LogWarning("Trailer voice-over is off: no voices in {Voices} or no worker at {Worker}", _voices, _worker);
    }

    public bool HasVoice(string voice) =>
        File.Exists(_worker) && File.Exists(Path.Combine(_voices, $"{voice}.onnx"));

    public async Task<VoiceTrack> RenderAsync(string voice, Voiceover over, string title, double duration, CancellationToken ct)
    {
        var key = Hash($"{CacheVersion}|{voice}|{over.Line}|{over.LineAt}|{title}|{over.TitleAt}|{duration}");
        var wavPath = Path.Combine(_cache, $"{key}.wav");
        var segPath = Path.Combine(_cache, $"{key}.txt");
        if (File.Exists(wavPath) && File.Exists(segPath))
            return new VoiceTrack(await File.ReadAllBytesAsync(wavPath, ct), await File.ReadAllTextAsync(segPath, ct));

        var line = await SpeakFittingAsync(voice, over.Line, over.TitleAt - over.LineAt - 0.4, ct);
        var name = await SpeakFittingAsync(voice, title, duration + 1.2 - over.TitleAt, ct);

        var rate = line.Rate;
        var samples = new short[(int)Math.Ceiling((duration + 1.5) * rate)];
        var lineEnd = Place(samples, line.Samples, over.LineAt, rate);
        var nameEnd = Place(samples, name.Samples, over.TitleAt, rate);
        var segments = FormattableString.Invariant($"{over.LineAt:0.00}-{lineEnd:0.00},{over.TitleAt:0.00}-{nameEnd:0.00}");
        var wav = Wav(samples, rate);

        Directory.CreateDirectory(_cache);
        var tmp = Path.Combine(_cache, $"{key}.{Guid.NewGuid():N}.tmp");
        await File.WriteAllBytesAsync(tmp, wav, ct);
        File.Move(tmp, wavPath, overwrite: true);
        await File.WriteAllTextAsync(tmp, segments, ct);
        File.Move(tmp, segPath, overwrite: true);
        return new VoiceTrack(wav, segments);
    }

    private record Speech(short[] Samples, int Rate)
    {
        public double Seconds => (double)Samples.Length / Rate;
    }

    private async Task<Speech> SpeakFittingAsync(string voice, string text, double room, CancellationToken ct)
    {
        var speech = await SpeakAsync(voice, text, 1.0, ct);
        if (speech.Seconds <= room || room <= 0)
            return speech;
        return await SpeakAsync(voice, text, Math.Max(0.7, room / speech.Seconds), ct);
    }

    private async Task<Speech> SpeakAsync(string voice, string text, double lengthScale, CancellationToken ct)
    {
        await _lock.WaitAsync(ct);
        try
        {
            var process = EnsureWorker();
            var request = JsonSerializer.Serialize(new { voice, text, length_scale = Math.Round(lengthScale, 3) });
            await process.StandardInput.WriteLineAsync(request);
            await process.StandardInput.FlushAsync();

            using var timeout = new CancellationTokenSource(Timeout);
            var answer = await process.StandardOutput.ReadLineAsync(timeout.Token)
                ?? throw new InvalidOperationException("The voice worker stopped.");
            using var json = JsonDocument.Parse(answer);
            if (json.RootElement.TryGetProperty("error", out var error))
                throw new InvalidOperationException($"The voice worker failed: {error.GetString()}");

            var pcm = Convert.FromBase64String(json.RootElement.GetProperty("pcm").GetString()!);
            var samples = new short[pcm.Length / 2];
            Buffer.BlockCopy(pcm, 0, samples, 0, samples.Length * 2);
            return new Speech(samples, json.RootElement.GetProperty("rate").GetInt32());
        }
        catch (Exception e) when (e is not OperationCanceledException || !ct.IsCancellationRequested)
        {
            StopWorker();
            throw;
        }
        finally
        {
            _lock.Release();
        }
    }

    private Process EnsureWorker()
    {
        if (_process is { HasExited: false })
            return _process;
        var start = new ProcessStartInfo(_python)
        {
            RedirectStandardInput = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardInputEncoding = new UTF8Encoding(false),
            StandardOutputEncoding = Encoding.UTF8,
            UseShellExecute = false,
        };
        start.ArgumentList.Add("-W");
        start.ArgumentList.Add("ignore");
        start.ArgumentList.Add(_worker);
        start.ArgumentList.Add(_voices);
        start.Environment["PYTHONUNBUFFERED"] = "1";
        _process = Process.Start(start) ?? throw new InvalidOperationException("Cannot start the voice worker.");
        _process.ErrorDataReceived += (_, e) =>
        {
            if (!string.IsNullOrWhiteSpace(e.Data)) _log.LogWarning("voice worker: {Line}", e.Data);
        };
        _process.BeginErrorReadLine();
        _log.LogInformation("Voice worker started with {Python}", _python);
        return _process;
    }

    private void StopWorker()
    {
        try { _process?.Kill(); } catch (InvalidOperationException) { }
        _process?.Dispose();
        _process = null;
    }

    private static double Place(short[] track, short[] speech, double at, int rate)
    {
        var start = (int)(at * rate);
        var count = Math.Min(speech.Length, track.Length - start);
        var fade = Math.Min(count, rate / 20);
        for (var i = 0; i < count; i++)
        {
            var gain = count < speech.Length && i >= count - fade ? (double)(count - i) / fade : 1.0;
            track[start + i] = (short)(speech[i] * gain);
        }
        return Math.Round((double)(start + count) / rate, 2);
    }

    private static byte[] Wav(short[] samples, int rate)
    {
        using var stream = new MemoryStream(44 + samples.Length * 2);
        using var w = new BinaryWriter(stream);
        w.Write("RIFF"u8);
        w.Write(36 + samples.Length * 2);
        w.Write("WAVEfmt "u8);
        w.Write(16);
        w.Write((short)1);
        w.Write((short)1);
        w.Write(rate);
        w.Write(rate * 2);
        w.Write((short)2);
        w.Write((short)16);
        w.Write("data"u8);
        w.Write(samples.Length * 2);
        foreach (var s in samples) w.Write(s);
        w.Flush();
        return stream.ToArray();
    }

    private static string Hash(string text) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text)))[..32].ToLowerInvariant();

    public void Dispose()
    {
        StopWorker();
        _lock.Dispose();
    }
}
