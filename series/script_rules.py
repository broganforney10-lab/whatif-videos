"""Hook-v2 script rules: pick the best hook and reject scripts that break the retention rules.

A v2 topic (see topics_v2.py) is:
  hooks  - 3 x (text, shock, curiosity, clarity); scores are 1-10, judged when the script is written
  setup  - optional sentence 2: sets the stakes fast ("Every bill and coin on Earth. Gone.")
  beats  - 4-6 x (kicker, headline, narration), ordered so each is bigger than the last
  closer - a short, specific yes/no or either/or question tied to the topic (ideally loops to the hook)
"""
import re

VERSION = "hook-v2"
BANNED_OPENERS = ("what if", "imagine", "let's", "lets ", "hey", "hi ", "hello", "welcome", "today",
                  "ever wondered", "did you know", "so ", "okay", "in this video")
GENERIC_CLOSERS = ("like and subscribe", "follow for more", "subscribe for more", "comment below")
WORDS_PER_SEC = 2.65         # Kokoro am_michael at speed ~1.0 (measured on the v2 test videos)
GAP = 0.4                    # pause between lines (seconds): room to breathe
MIN_LEN, MAX_LEN = 20, 40    # target video length (seconds)


def words(s):
    return re.findall(r"[A-Za-z0-9'%.$-]+", s)


def score(h):
    return h[1] + h[2] + h[3]


def pick_hook(hooks):
    return max(hooks, key=score)


def spoken_lines(t):
    """Narration in order: hook, optional setup, beats, closer."""
    h = pick_hook(t["hooks"])[0]
    return [h] + ([t["setup"]] if t.get("setup") else []) + [b[2] for b in t["beats"]] + [t["closer"]]


def est_seconds(t):
    ls = spoken_lines(t)
    return sum(len(words(l)) for l in ls) / WORDS_PER_SEC + GAP * len(ls) + 0.8


def lint(t):
    """Return a list of rule violations (empty list = script passes)."""
    errs = []
    if len(t["hooks"]) != 3:
        errs.append("need exactly 3 hook options")
    for h in t["hooks"]:
        text = h[0].strip()
        low = text.lower()
        if any(low.startswith(b) for b in BANNED_OPENERS):
            errs.append(f"hook opens with a banned phrase: {text!r}")
        first = re.split(r"(?<=[.!?])\s", text)[0]
        if len(words(first)) > 10:
            errs.append(f"hook first sentence over 10 words: {first!r}")
        if not all(1 <= x <= 10 for x in h[1:]):
            errs.append(f"hook scores must be 1-10: {text!r}")
    if not 4 <= len(t["beats"]) <= 6:
        errs.append(f"need 4-6 beats, got {len(t['beats'])}")
    c = t["closer"].strip()
    if not c.endswith("?"):
        errs.append("closer must end with a question")
    if any(g in c.lower() for g in GENERIC_CLOSERS):
        errs.append("closer is a generic call to action")
    secs = est_seconds(t)
    if not MIN_LEN <= secs <= MAX_LEN:
        errs.append(f"estimated length {secs:.1f}s is outside {MIN_LEN}-{MAX_LEN}s")
    return errs


if __name__ == "__main__":
    from topics_v2 import V2
    bad = 0
    for t in V2:
        e = lint(t)
        h = pick_hook(t["hooks"])
        print(f"{t['slug']:<16} {est_seconds(t):5.1f}s  hook={h[0]!r} ({score(h)})  {'OK' if not e else e}")
        bad += bool(e)
    raise SystemExit(1 if bad else 0)
