#!/usr/bin/env python3
import json
import sys
import urllib.error
import urllib.request

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5273").rstrip("/")
failed = 0

def get(query: str):
    try:
        with urllib.request.urlopen(f"{BASE}/api/movies?{query}", timeout=30) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)

def check(name: str, ok: bool) -> None:
    global failed
    failed += not ok
    print(("OK  " if ok else "FAIL"), name)

def without(movies, *keys):
    return [{k: v for k, v in m.items() if k not in keys} for m in movies]

base = "locale=en-US&seed=123&likes=3.7&reviews=1.2"
_, page1 = get(f"{base}&page=1")
check("a page holds 20 films numbered 1..20", [m["index"] for m in page1] == list(range(1, 21)))
check("the same request gives the same films", get(f"{base}&page=1")[1] == page1)
check("page 2 starts at 21", get(f"{base}&page=2")[1][0]["index"] == 21)
check("another language gives other films", get("locale=ru-RU&seed=123&page=1")[1][0]["title"] != page1[0]["title"])
status, big = get("locale=en-US&seed=281474976710655&page=1")
check("the 48-bit seed 281474976710655 works", status == 200 and len(big) == 20)

check("likes 0: nobody has a like", all(m["likes"] == 0 for m in get("locale=en-US&seed=5&likes=0")[1]))
check("likes 10: everybody has 10", all(m["likes"] == 10 for m in get("locale=en-US&seed=5&likes=10")[1]))
check("likes 0.5: 0 or 1", {m["likes"] for m in get("locale=en-US&seed=5&likes=0.5")[1]} <= {0, 1})
likes = [m["likes"] for p in range(1, 26) for m in get(f"locale=en-US&seed=7&likes=1.2&page={p}")[1]]
share = likes.count(2) / len(likes)
check(f"likes 1.2: 1 or 2, about 20% twos (got {share:.0%})", set(likes) <= {1, 2} and 0.14 < share < 0.26)
check("changing likes changes only likes",
      without(get("locale=en-US&seed=123&likes=9&reviews=1.2")[1], "likes") == without(page1, "likes"))

a = get("locale=en-US&seed=9&reviews=2.7")[1]
b = get("locale=en-US&seed=9&reviews=3.2")[1]
check("reviews 2.7 -> 3.2: old reviews stay, new ones go to the end",
      all(y["reviews"][: len(x["reviews"])] == x["reviews"] for x, y in zip(a, b)))
check("reviews 2.7 -> 3.2: nothing else changes", without(a, "reviews") == without(b, "reviews"))

every = page1 + big
check("every film has a trailer with a title card at the end",
      all(m["trailer"]["scenes"][-1]["text"] == m["title"] for m in every))
check("trailers last 5-10 seconds", all(5 <= sum(s["duration"] for s in m["trailer"]["scenes"]) <= 10 for m in every))
check("no placeholders left in titles", not any("{" in m["title"] for m in every))

voiced = [m for m in page1 if m["trailer"].get("voice", {}).get("url")]
if voiced:
    url = f"{BASE}{voiced[0]['trailer']['voice']['url']}"
    with urllib.request.urlopen(url, timeout=60) as r:
        first, kind, spans = r.read(), r.headers.get("Content-Type"), r.headers.get("Voice-Segments", "")
    with urllib.request.urlopen(url, timeout=60) as r:
        second = r.read()
    length = sum(s["duration"] for s in voiced[0]["trailer"]["scenes"])
    ends = [float(p.split("-")[1]) for p in spans.split(",") if "-" in p]
    check("the voice-over is a WAV, the same each time", kind == "audio/wav" and first[:4] == b"RIFF" and first == second)
    check("the voice speaks a line and the title within the trailer", len(ends) == 2 and max(ends) <= length + 1.5)
else:
    print("--   no voice-over on this server (no voices installed): voice checks skipped")

for query, what in [("locale=xx-XX&seed=1", "unknown language"), ("locale=en-US&seed=1&likes=11", "likes over 10"),
                    ("locale=en-US&seed=1&page=0", "page 0"), ("locale=en-US&seed=abc", "seed not a number")]:
    check(f"400 for {what}", get(query)[0] == 400)

print(f"\n{'All checks passed.' if not failed else f'{failed} checks failed.'}")
sys.exit(1 if failed else 0)
