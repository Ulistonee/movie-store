# Movie Store

A store of films that never existed. The server generates every film from a seed: title, actors, year,
genre, likes, reviews and a trailer script that the browser plays on a canvas with synthesized music.
The same seed, language and settings always give the same films and trailers.

- **Server:** ASP.NET Core (C#), Bogus for fake data — `server/`
- **Client:** Vue 3, TypeScript, Tailwind — `client/`
- **Trailer clips:** short videos from Pixabay in `server/MovieStore.Api/wwwroot/clips/`, with the source of each in `clips.json`

## Run locally

```bash
# API on http://localhost:5273
cd server/MovieStore.Api && dotnet run

# App on http://localhost:5173 (proxies /api and /clips to the API)
cd client && npm install && npm run dev
```

## Run as one container

The image builds the client and serves it from the API, so the page, the API and the clips share one address.

```bash
docker build -t movie-store .
docker run -p 8080:8080 movie-store   # http://localhost:8080
```

`GET /health` answers `ok` for the host's health check.

## Check

```bash
python3 tools/check_api.py                         # local API
python3 tools/check_api.py https://your-site.example  # deployed site
```

The script tries the rules from the task: stable results for a seed, fractional likes and reviews,
reviews that only grow at the end, trailer length, and errors for wrong parameters.

## Clip library

`tools/clip-queries.json` lists the searches the library is built from and how many clips each should give.
`python3 tools/fetch_clips.py tools/clip-queries.json` fetches what is missing (it needs a Pixabay API key in
`media/.pixabay-key` and FFmpeg). Changing the library changes the trailers for every seed.
