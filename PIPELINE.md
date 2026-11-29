# What If It Vanished: full video pipeline

This branch holds everything used to make and schedule the channel's Shorts.

| Folder | What it does |
|---|---|
| `make.py`, `voice.py` | Single-video pipeline: script, Chatterbox voiceover, faster-whisper captions, MP4 (see README.md). |
| `series/` | The 130-topic series. `topics.py`, `topics2.py` and `topics3.py` hold every script (7 scenes each). `make_videos.py` narrates each topic with Kokoro (voice `am_michael`) and renders the original card-style video plus `voice.wav` and `voice_log.json`. |
| `3d/` | Remotion project that turns each narrated topic into the 3D cartoon-story version (the style now being posted). |

## Making a new batch

1. **Write scripts.** Add a new `series/topicsN.py` in the same format and `exec` it at the end of `series/topics.py` (like `topics3.py`). Keep each narration line short (about 12 words) so it fits its 4.5 s scene.
2. **Narrate.** From `series/`, run `make_videos.py <slug> ...` with Python that has `kokoro-onnx`, `soundfile`, `numpy` and Pillow. Set `KOKORO_DIR` to a folder holding `kokoro.onnx` and `voices.bin` from the kokoro-onnx release.
3. **Prep the 3D data.** From `3d/`, run `python prep.py <slug> ...` (needs torchaudio and faster-whisper, e.g. the `.venv` from `requirements.txt`). It reads the narration from the series folder; adjust the `SRC` path at the top of `prep.py` if it lives somewhere other than `/home/user/whatif`.
4. **Shot lists.** `python3 gen_story.py` creates `public/story/<id>.json` for every new video: set, character pose, camera move and emoji props for each shot.
5. **Render.** Run `npm i` once, then `./chunk3d.sh 2` repeatedly (two videos per run, about 3.5 minutes each on a 4-core CPU). Finished files go to `out3d/` and are pushed to the `media` branch by `push3d.sh`.
6. **Schedule.** Each post uses the video's raw GitHub URL (`https://raw.githubusercontent.com/<owner>/<repo>/media/videos3d/<id>-3d.mp4`), the caption from `make_videos.py`'s `caption()`, Instagram Reel + YouTube Short, 8 AM and 4 PM America/Detroit.

## Where the finished videos are

Branch `media`: `videos/` (original style), `videos2d/` (2D character), `videos3d/` (3D story, the scheduled ones).

## Hook-v2 videos (new style, from Nov 2026)

Built to fix low "stayed to watch" (43% on the old style). Rules live in `series/script_rules.py`.

1. **Script:** add a topic to `series/topics_v2.py` with `add2(...)`:
   - 3 hook options, each with shock, curiosity and clarity scores. The highest total is used.
   - An optional stakes line.
   - 4–6 beats that escalate, each bigger than the last.
   - A specific yes/no closing question.

   Check the scripts with `python3 series/script_rules.py`. It rejects "What if…" openers, hooks over 10 words, generic CTAs, and scripts estimated outside 20–40 s.
2. **Voice:** `KOKORO_DIR=... <kokoro python> series/make_v2.py <slug>`.
   - Each line keeps its natural length.
   - The hook is read at speed 1.15, the rest at 1.10.
   - The video ends 0.8 s after the last line.
   - Writes `series/build_v2/<slug>/` (voice, audio, line timings, `meta.json`).
3. **Prep:** from `3d/`, run `<.venv python> prep.py --v2 <slug>`. This writes `public/data/v2-<slug>.json` and `out3d/v2-<slug>.meta.json`.
4. **Shots:** `python3 gen_story.py v2-<slug> --force`.
   - Frame 0 is a fast push-in while the topic object vanishes.
   - The longest shot is 2.2 s, and the camera gets more intense across the beats.
   - The last shot loops back to the first.
5. **Backdrops (once):** from `3d/`, run `python3 fetch_backdrops.py`. It downloads the 9 free CC0 Poly Haven 360° photos into `public/hdri/` (about 67 MB, not stored in git).
6. **Render:** `CONC=2 COMP=Story3D DATA=public/story OUT=out3d SUF=-3d node render.mjs v2-<slug>`.

v2 videos use a 2D cartoon narrator (`src/three/Guy2D.tsx`) over real 360° photo backdrops (`src/three/Cartoon.tsx`). He is placed where a 3D character would stand, so he follows every camera move. Each shot faces a different direction inside the panorama.

`meta.json` has `version: "hook-v2"`, the chosen hook, the 2 other hooks with scores, the length and the voice settings. Compare "stayed to watch" for these videos against the 43% baseline.
