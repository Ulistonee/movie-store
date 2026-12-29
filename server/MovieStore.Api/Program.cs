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

var app = builder.Build();

app.UseStaticFiles();

app.MapControllers();

app.Run();
