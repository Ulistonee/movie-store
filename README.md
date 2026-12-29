# Movie Store

A store of films that never existed. The server generates every film from a seed: title, actors, year,
genre, likes, reviews and a trailer script that the browser plays on a canvas with synthesized music
and a spoken voice-over.
The same seed, language and settings always give the same films and trailers.

- **Server:** ASP.NET Core (C#), Bogus for fake data — `server/`
- **Client:** Vue 3, TypeScript, Tailwind — `client/`
- **Trailer clips:** short videos from Pixabay in `server/MovieStore.Api/wwwroot/clips/`, with the source of each in `clips.json`

## Run locally

The voice-over needs [Piper](https://github.com/OHF-Voice/piper1-gpl) and two voices. Without them the trailers play
without a voice. To set them up once (they go to `media/`, which git ignores):

```bash
python3 -m venv media/piper-venv && media/piper-venv/bin/pip install piper-tts==1.9.3
media/piper-venv/bin/python -m piper.download_voices --data-dir media/voices en_US-ryan-high ru_RU-dmitri-medium
```

```bash
# API on http://localhost:5273
cd server/MovieStore.Api && dotnet run

# App on http://localhost:5173 (proxies /api and /clips to the API)
cd client && npm install && npm run dev
```

## Run as one container

The image builds the client and serves it from the API, so the page, the API and the clips share one address.

```bash
docker build -t movie-store .                               # without the voice-over
docker build -t movie-store --build-arg WITH_VOICE=true .   # with Piper and the voices
docker run -p 8080:8080 movie-store                         # http://localhost:8080
```

## Deploy on Render

`render.yaml` describes a free web service built from the Dockerfile, without the voice-over: the free plan has
512 MB of memory and a tenth of a CPU, too little for speech synthesis. On Render, New → Blueprint, pick this
repository, and it builds and starts the site. A free service sleeps when nobody visits it, so the first visit
after a pause takes about a minute.

`GET /health` answers `ok` for the host's health check.

## Check

```bash
python3 tools/check_api.py                         # local API
python3 tools/check_api.py https://your-site.example  # deployed site
```

The script tries the rules from the task: stable results for a seed, fractional likes and reviews,
reviews that only grow at the end, trailer length, and errors for wrong parameters.

## Voice-over

The server picks a line from `narration` in `Locales/*.json` and speaks it near the start, then the title on the hit.
`GET /api/movies/{index}/voice?locale=&seed=` renders the speech once with Piper (noise off, so the same trailer
always sounds the same) and keeps it in a disk cache. The player lowers the music while the voice speaks.

## Clip library

`tools/clip-queries.json` lists the searches the library is built from and how many clips each should give.
`python3 tools/fetch_clips.py tools/clip-queries.json` fetches what is missing (it needs a Pixabay API key in
`media/.pixabay-key` and FFmpeg). Changing the library changes the trailers for every seed.
