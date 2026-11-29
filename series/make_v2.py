"""Hook-v2 narration: lint each script, voice it with natural line lengths, write audio + metadata.

  KOKORO_DIR=<dir with kokoro.onnx + voices.bin> <python with kokoro-onnx> make_v2.py [slug ...]

For each topic in topics_v2.py writes build_v2/<slug>/:
  voice.wav  - narration only (prep.py uses it for word timings and lip-sync)
  audio.m4a  - narration + soft pad, loudness-normalised (the video's soundtrack)
  lines.json - every spoken line with its role, on-screen text and start/end seconds
  meta.json  - topic, channel, all 3 hooks with scores, chosen hook, length, version tag

Unlike make_videos.py there are no fixed 4.5 s slots: each line takes its natural length plus a
short gap, the hook is read a little faster, and the video ends 0.8 s after the closing question.
"""
import json, os, subprocess, sys

import numpy as np
import soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_videos as mv  # noqa: E402  (Kokoro loader, voice name, background pad)
import script_rules as R  # noqa: E402
from topics_v2 import V2  # noqa: E402

BUILD = f"{HERE}/build_v2"
CHANNEL = "What If It Vanished"
HOOK_SPEED, BODY_SPEED = 1.15, 1.10
LEAD, TAIL = 0.05, 0.8  # silence before the hook / after the last line (seconds)


def trim(a, thresh=0.01):
    """Cut Kokoro's leading/trailing silence so the hook lands on frame 1."""
    idx = np.where(np.abs(a) > thresh)[0]
    return a[max(0, idx[0] - 240):idx[-1] + 480] if len(idx) else a


def script_lines(t):
    """[(role, kicker, headline, narration)] in speaking order."""
    h = R.pick_hook(t["hooks"])[0]
    out = [("hook", "", h.upper(), h)]
    if t.get("setup"):
        out.append(("setup", "", t["subject"], t["setup"]))
    out += [("beat", k, hd, n) for k, hd, n in t["beats"]]
    out.append(("closer", "", "YES OR NO?", t["closer"]))
    return out


def narrate(lines, path):
    k = mv.kokoro()
    clips, log, t, sr = [], [], LEAD, 24000
    for i, (role, kicker, headline, text) in enumerate(lines):
        a, sr = k.create(text, voice=mv.VOICE, speed=HOOK_SPEED if i == 0 else BODY_SPEED, lang="en-us")
        a = trim(a)
        clips.append((t, a))
        log.append(dict(role=role, kicker=kicker, headline=headline, text=text,
                        start=round(t, 3), end=round(t + len(a) / sr, 3)))
        t += len(a) / sr + R.GAP
    total = round(log[-1]["end"] + TAIL, 3)
    out = np.zeros(int(total * sr) + 1, dtype=np.float32)
    for s, a in clips:
        i = int(s * sr)
        out[i:i + len(a)] += a
    sf.write(path, out, sr)
    return log, total


def mix(voice, total, dst):
    os.makedirs(mv.BUILD, exist_ok=True)
    pad = mv.pad_track()  # 40.5 s ambient pad from the original series
    f = (f"[0:a]aresample=48000[v];[1:a]aresample=48000,atrim=0:{total},"
         f"afade=t=out:st={max(0, total - 1.5)}:d=1.5[p];"
         f"[v][p]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", voice, "-i", pad, "-filter_complex", f,
                    "-map", "[a]", "-t", str(total), "-c:a", "aac", "-b:a", "160k", dst], check=True)


def build(t):
    errs = R.lint(t)
    if errs:
        raise SystemExit(f"{t['slug']}: script fails hook-v2 rules: {errs}")
    d = f"{BUILD}/{t['slug']}"
    os.makedirs(d, exist_ok=True)
    lines = script_lines(t)
    log, total = narrate(lines, f"{d}/voice.wav")
    mix(f"{d}/voice.wav", total, f"{d}/audio.m4a")
    json.dump(log, open(f"{d}/lines.json", "w"), indent=1, ensure_ascii=False)
    chosen = R.pick_hook(t["hooks"])
    hk = lambda h: dict(text=h[0], shock=h[1], curiosity=h[2], clarity=h[3], total=R.score(h))
    meta = dict(version=R.VERSION, channel=CHANNEL, topic=t["slug"], subject=t["subject"], emoji=t["emoji"],
                chosen_hook=hk(chosen), other_hooks=[hk(h) for h in t["hooks"] if h is not chosen],
                hook_ends_at_s=log[0]["end"], length_s=total, lines=len(log), closer=t["closer"],
                voice=dict(name=mv.VOICE, hook_speed=HOOK_SPEED, body_speed=BODY_SPEED),
                tags=t["tags"])
    json.dump(meta, open(f"{d}/meta.json", "w"), indent=1, ensure_ascii=False)
    print(f"{t['slug']}: {total:.1f}s, hook ends {log[0]['end']:.2f}s  ({chosen[0]!r})", flush=True)


if __name__ == "__main__":
    want = [a for a in sys.argv[1:] if not a.startswith("--")]
    for t in V2:
        if not want or t["slug"] in want:
            build(t)
