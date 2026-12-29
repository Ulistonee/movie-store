using Microsoft.AspNetCore.ResponseCompression;
using MovieStore.Api.Generation;
using MovieStore.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.DefaultIgnoreCondition =
        System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull);
builder.Services.AddSingleton<LocaleStore>();
builder.Services.Configure<GenerationOptions>(builder.Configuration.GetSection("Generation"));
builder.Services.AddSingleton<MovieGenerator>();
builder.Services.AddSingleton<LikesGenerator>();
builder.Services.AddSingleton<ReviewGenerator>();
builder.Services.AddSingleton<ClipStore>();
builder.Services.AddSingleton<TrailerGenerator>();

builder.Services.AddResponseCompression(o =>
{
    o.EnableForHttps = true;
    o.Providers.Add<BrotliCompressionProvider>();
    o.Providers.Add<GzipCompressionProvider>();
});

var app = builder.Build();

app.UseResponseCompression();

app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        var path = ctx.Context.Request.Path;
        if (path.StartsWithSegments("/assets"))
            ctx.Context.Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        else if (path.StartsWithSegments("/clips"))
            ctx.Context.Response.Headers.CacheControl = "public, max-age=604800";
        else
            ctx.Context.Response.Headers.CacheControl = "no-cache";
    },
});

app.MapControllers();
app.MapGet("/health", () => Results.Ok("ok"));

app.Run();
