#!/usr/bin/env python3
"""Pegelkurve und Satz-Zeiten für die Audio-Interviews.

Aufruf (im Projektordner): python3 scripts/generate_interview_levels.py
Liest src/interviews.json, schreibt src/generated/interviews.json:
  - levels: Lautstärke pro Frame (0..1) für die Wellenform-Grafik
  - phrases: Untertitel-Zeilen mit Start/Ende in Frames (relativ zum Ausschnitt),
    verteilt nach Textlänge und auf echte Sprechpausen eingerastet.
"""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "src" / "interviews.json"
OUT = ROOT / "src" / "generated" / "interviews.json"
FPS = 30
SR = 16000


def decode(path: Path, start: float, end: float) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{start}", "-t", f"{end - start}", "-i", str(path),
         "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def main() -> None:
    cfg = json.loads(CONFIG.read_text(encoding="utf-8"))
    out = {}
    for key, it in cfg.items():
        if not key.startswith("interview"):
            continue
        audio = decode(ROOT / "public" / it["file"], it["start"], it["end"])
        hop = SR // FPS
        frames = len(audio) // hop
        rms = np.array([np.sqrt(np.mean(audio[i * hop:(i + 1) * hop] ** 2)) for i in range(frames)])
        db = 20 * np.log10(np.maximum(rms, 1e-5))
        levels = np.clip((db + 50) / 40, 0, 1)
        # Sprechpausen: mindestens 3 Frames unter -36 dB
        quiet = db < -36
        pauses = []
        i = 0
        while i < frames:
            if quiet[i]:
                j = i
                while j < frames and quiet[j]:
                    j += 1
                if j - i >= 3:
                    pauses.append((i + j) / 2)
                i = j
            else:
                i += 1
        texts = it["phrases"]
        weights = np.array([len(t) for t in texts], dtype=float)
        bounds = np.concatenate([[0], np.cumsum(weights) / weights.sum() * frames])
        snapped = [0.0]
        for b in bounds[1:-1]:
            near = [p for p in pauses if abs(p - b) <= 1.4 * FPS and p > snapped[-1] + FPS * 0.8]
            snapped.append(min(near, key=lambda p: abs(p - b)) if near else float(b))
        snapped.append(float(frames))
        out[key] = {
            "frames": int(frames),
            "levels": [round(float(v), 3) for v in levels],
            "phrases": [
                {"text": t, "from": int(round(snapped[k])), "to": int(round(snapped[k + 1]))}
                for k, t in enumerate(texts)
            ],
        }
        print(key, frames, "frames,", len(pauses), "Pausen,", [p["from"] for p in out[key]["phrases"]])
    OUT.write_text(json.dumps(out, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
