"""Download the photo backdrops used by v2 videos (Poly Haven HDRIs, CC0: free for any use, no account).

  python3 fetch_backdrops.py          # writes public/hdri/<set>.jpg (8192x4096 equirectangular)

Each set maps to one Poly Haven panorama. We use Poly Haven's tonemapped JPG (plain sRGB image)
and shrink it to 8192 px wide, the largest texture size that is safe in software WebGL.
To swap a backdrop, change the id here and re-run; browse options at https://polyhaven.com/hdris
"""
import io, json, os, sys, urllib.request

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = f"{HERE}/public/hdri"
SETS = {
    "town": "urban_street_01",
    "store": "phone_shop",
    "home": "lythwood_lounge",
    "meadow": "meadow_2",
    "orchard": "citrus_orchard_road",
    "wheat": "farm_field",
    "beach": "spiaggia_di_mondello",
    "night": "cobblestone_street_night",
    "snow": "passendorf_snow",
}
Image.MAX_IMAGE_PIXELS = None  # source panoramas are up to 16k wide


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "whatif-videos-backdrops"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    want = [a for a in sys.argv[1:] if not a.startswith("--")] or list(SETS)
    credits = {}
    for s in want:
        pid = SETS[s]
        dst = f"{OUT}/{s}.jpg"
        credits[s] = f"https://polyhaven.com/a/{pid}"
        if os.path.exists(dst) and "--force" not in sys.argv:
            print("have", s)
            continue
        url = json.loads(get(f"https://api.polyhaven.com/files/{pid}"))["tonemapped"]["url"]
        im = Image.open(io.BytesIO(get(url))).convert("RGB")
        if im.width > 8192:
            im = im.resize((8192, 4096), Image.LANCZOS)
        im.save(dst, quality=90)
        print(f"{s}: {pid} {im.size}", flush=True)
    json.dump(credits, open(f"{OUT}/SOURCES.json", "w"), indent=1)
