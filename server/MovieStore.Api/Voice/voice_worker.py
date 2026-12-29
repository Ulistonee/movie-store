import base64
import json
import sys
from pathlib import Path

from piper_tts import PiperVoice, SynthesisConfig

voices_dir = Path(sys.argv[1])
loaded: dict[str, PiperVoice] = {}

def voice(name: str) -> PiperVoice:
    if name not in loaded:
        path = voices_dir / f"{name}.onnx"
        if not path.is_file():
            raise FileNotFoundError(f"no voice {name} in {voices_dir}")
        loaded[name] = PiperVoice.load(path)
    return loaded[name]

def synthesize(request: dict) -> dict:
    config = SynthesisConfig(
        length_scale=float(request.get("length_scale", 1.0)),
        noise_scale=0.0,
        noise_w_scale=0.0,
    )
    chunks = list(voice(request["voice"]).synthesize(request["text"], syn_config=config))
    if not chunks:
        return {"rate": 22050, "pcm": ""}
    pcm = b"".join(c.audio_int16_bytes for c in chunks)
    return {"rate": chunks[0].sample_rate, "pcm": base64.b64encode(pcm).decode("ascii")}

for line in sys.stdin:
    if not line.strip():
        continue
    try:
        answer = synthesize(json.loads(line))
    except Exception as e:
        answer = {"error": f"{type(e).__name__}: {e}"}
    sys.stdout.write(json.dumps(answer) + "\n")
    sys.stdout.flush()
