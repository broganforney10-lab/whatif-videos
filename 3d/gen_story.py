"""Auto-build a 3D story shot list for every video from its narration data.

  python3 gen_story.py            # all public/data/*.json -> public/story/*.json (skips hand-made ones)
  python3 gen_story.py 05-mosquitoes --force

Each narration scene becomes two shots (~2.25 s each). Every shot gets a set, a character
action, a camera move and emoji props picked from the scene's words.
"""
import glob, hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
HAND = {"02-bees": "bees"}  # hand-written shot lists in stories/<slug>.py

CATS = {
    "ocean": (["beach", "beach", "town", "store", "beach", "home"],
              "ocean fish whale shark coral seaweed plankton gulf ship cable suez panama nile tides moon"),
    "space": (["night", "meadow", "town", "night", "home", "snow"],
              "sun satellite gps ozone magnetic moon space streetlight cloud wind"),
    "ice": (["snow", "beach", "town", "snow", "home", "night"], "antarctic greenland glacier ice helium"),
    "food": (["meadow", "store", "wheat", "town", "home", "orchard"],
             "bee banana rice wheat corn potato tea coffee cacao sugar salt tomato peanut orange cow chicken grass fungi bamboo fertilizer soil earthworm insect ant spider bird bat frog snake vulture tree amazon"),
    "tech": (["home", "town", "store", "home", "night", "meadow"],
             "internet smartphone email social microchip lithium vending elevator fridge refrigerator air-conditioner traffic cash money"),
    "build": (["town", "home", "store", "meadow", "town", "night"],
              "bridge road car plane train bicycle concrete steel glass aluminum copper sand rubber plastic paper oil gas coal nuclear solar dam power zipper soap gold silver cat dog volcano great-lakes"),
}

EMO = {
    "crab": "🦀", "crabs": "🦀", "blood": "🩸", "barcode": "🏷️", "pallet": "📦", "box": "📦", "boxes": "📦",
    "forklifts": "🚜", "beer": "🍺", "wine": "🍷", "donuts": "🍩", "pancakes": "🥞", "poop": "💩", "flies": "🪰",
    "krill": "🦐", "shrimp": "🦐", "penguins": "🐧", "wolves": "🐺", "elk": "🦌", "otter": "🦦", "otters": "🦦",
    "kelp": "🌿", "beaver": "🦫", "ducks": "🦆", "wasp": "🐝", "figs": "🫐", "monkeys": "🐒", "clock": "🕐",
    "sundial": "☀️", "cats": "🐈", "toilets": "🚽", "plumber": "🔧", "pools": "🏊", "bleach": "🧴", "fax": "📠",
    "stamp": "📮", "gummy": "🍬", "marshmallows": "🍡", "capsules": "💊", "lipstick": "💄", "orangutans": "🦧",
    "vanilla": "🍦", "cream": "🍦", "yogurt": "🥛", "bug": "🐞", "germs": "🦠", "bacteria": "🦠", "leeches": "🩸",
    "whisky": "🥃", "ladybug": "🐞", "aphids": "🐛", "oyster": "🦪", "oysters": "🦪", "pearls": "🦪",
    "parrotfish": "🐠", "dust": "🌪️", "sunsets": "🌅", "hurricanes": "🌀",
    "bee": "🐝", "honey": "🍯", "almond": "🌰", "food": "🍽️", "crop": "🌾", "crops": "🌾", "farm": "🚜", "farmers": "👩‍🌾",
    "price": "💸", "prices": "💸", "money": "💰", "cash": "💵", "dollar": "💵", "bank": "🏦", "billion": "💰",
    "water": "💧", "rain": "🌧️", "river": "🏞️", "rivers": "🏞️", "ocean": "🌊", "sea": "🌊", "flood": "🌊", "floods": "🌊",
    "fish": "🐟", "whale": "🐋", "whales": "🐋", "shark": "🦈", "sharks": "🦈", "coral": "🪸", "seal": "🦭", "otter": "🦦",
    "bird": "🐦", "birds": "🐦", "frog": "🐸", "snake": "🐍", "spider": "🕷️", "ant": "🐜", "ants": "🐜", "bat": "🦇",
    "insect": "🐛", "insects": "🐛", "bugs": "🐛", "mosquito": "🦟", "mosquitoes": "🦟", "worm": "🪱", "worms": "🪱",
    "cow": "🐄", "cows": "🐄", "cattle": "🐄", "chicken": "🐔", "egg": "🥚", "eggs": "🥚", "milk": "🥛", "cheese": "🧀",
    "burger": "🍔", "burgers": "🍔", "steak": "🥩", "meat": "🥩", "bread": "🍞", "pizza": "🍕", "pasta": "🍝", "cake": "🎂",
    "rice": "🍚", "wheat": "🌾", "corn": "🌽", "potato": "🥔", "fries": "🍟", "tea": "🍵", "coffee": "☕", "chocolate": "🍫",
    "sugar": "🍬", "candy": "🍭", "soda": "🥤", "salt": "🧂", "tomato": "🍅", "ketchup": "🍅", "peanut": "🥜", "orange": "🍊",
    "juice": "🧃", "banana": "🍌", "bananas": "🍌", "apple": "🍎", "apples": "🍎", "avocado": "🥑", "avocados": "🥑",
    "tree": "🌳", "trees": "🌳", "forest": "🌲", "forests": "🌲", "flower": "🌸", "wildflowers": "🌼", "grass": "🌱",
    "mushroom": "🍄", "fungus": "🍄", "bamboo": "🎋", "panda": "🐼", "pandas": "🐼", "seaweed": "🌿", "kelp": "🌿",
    "sun": "☀️", "sunlight": "☀️", "moon": "🌕", "moonlight": "🌕", "star": "⭐", "stars": "⭐", "space": "🪐",
    "planet": "🪐", "planets": "🪐", "earth": "🌍", "satellite": "🛰️", "satellites": "🛰️", "rocket": "🚀", "compass": "🧭",
    "cloud": "☁️", "clouds": "☁️", "wind": "💨", "storm": "⛈️", "storms": "⛈️", "snow": "❄️", "ice": "🧊", "cold": "🥶",
    "heat": "🥵", "hot": "🥵", "fire": "🔥", "volcano": "🌋", "volcanoes": "🌋", "dark": "🌑", "darkness": "🌑", "night": "🌙",
    "light": "💡", "lights": "💡", "electricity": "⚡", "power": "⚡", "grid": "⚡", "battery": "🔋", "batteries": "🔋",
    "phone": "📱", "phones": "📱", "internet": "🌐", "email": "📧", "computer": "💻", "laptops": "💻", "chips": "💾",
    "car": "🚗", "cars": "🚗", "truck": "🚚", "trucks": "🚚", "bus": "🚌", "buses": "🚌", "train": "🚆", "trains": "🚆",
    "plane": "✈️", "planes": "✈️", "flights": "✈️", "ship": "🚢", "ships": "🚢", "boat": "⛵", "boats": "⛵", "bike": "🚲",
    "bikes": "🚲", "road": "🛣️", "roads": "🛣️", "bridge": "🌉", "bridges": "🌉", "traffic": "🚦", "map": "🗺️", "maps": "🗺️",
    "house": "🏠", "homes": "🏠", "building": "🏢", "buildings": "🏢", "skyscrapers": "🏙️", "city": "🏙️", "cities": "🏙️",
    "hospital": "🏥", "hospitals": "🏥", "doctor": "🩺", "medicine": "💊", "vaccines": "💉", "infections": "🦠", "surgery": "🩺",
    "oil": "🛢️", "gas": "⛽", "coal": "⚫", "nuclear": "☢️", "solar": "🔆", "factory": "🏭", "factories": "🏭", "steel": "🔩",
    "glass": "🪟", "windows": "🪟", "paper": "📄", "books": "📚", "plastic": "🧴", "clothes": "👕", "jeans": "👖", "shirt": "👕",
    "gold": "🥇", "silver": "🥈", "ring": "💍", "rings": "💍", "jewelry": "💍", "copper": "🔌", "wiring": "🔌",
    "soap": "🧼", "hands": "🙌", "cat": "🐈", "cats": "🐈", "dog": "🐕", "dogs": "🐕", "mice": "🐭", "rats": "🐀",
    "balloons": "🎈", "party": "🎉", "music": "🎵", "school": "🏫", "kids": "🧒", "people": "👥", "jobs": "💼",
    "work": "💼", "store": "🏪", "supermarkets": "🛒", "shelves": "🛒", "shopping": "🛒", "zipper": "🤐", "belt": "👖",
    "tires": "🛞", "sand": "🏖️", "beach": "🏖️", "desert": "🏜️", "island": "🏝️", "islands": "🏝️", "lake": "🏞️",
    "lakes": "🏞️", "tide": "🌊", "tides": "🌊", "time": "⏰", "years": "📅", "decades": "📅", "never": "🚫", "gone": "💨",
}

CAMS = {
    "dolly": dict(**{"from": [0, 1.6, 6.5]}, to=[0, 1.6, 4], look=[0, 1.4, 0]),
    "orbitL": dict(**{"from": [4, 2.2, 4]}, to=[-4, 2.2, 4], look=[0, 1.1, 0]),
    "orbitR": dict(**{"from": [-4, 2.2, 4]}, to=[4, 2.2, 4], look=[0, 1.1, 0]),
    "crane": dict(**{"from": [0, 6, 8.5]}, to=[0, 2.6, 5.5], look=[0, 1, -1]),
    "push": dict(**{"from": [1.2, 1.7, 3.6]}, to=[0.4, 1.7, 2.5], look=[0, 1.6, 0]),
    "pull": dict(**{"from": [0, 1.7, 2.8]}, to=[0, 3.2, 7.5], look=[0, 1.4, 0]),
    "low": dict(**{"from": [-1.8, 0.6, 3.6]}, to=[1.6, 0.8, 3.6], look=[0, 1.6, 0]),
    "walkcam": dict(**{"from": [-0.5, 1.6, 7]}, to=[0, 1.6, 4.6], look=[0, 1.3, 0]),
}
LOOKS = [("straw", "#c8352e"), ("top", "#2f4f8f"), ("cap", "#3f8f4f"), ("top", "#c8352e"), ("cap", "#e07a2e"), ("straw", "#7a3fa0")]


def h(s):
    return int(hashlib.md5(s.encode()).hexdigest(), 16)


# Explicit picks for slugs where the keyword match would choose a poor set (videos 131-160).
CAT_OVERRIDE = {
    "horseshoe-crabs": "ocean", "krill": "ocean", "sea-otters": "ocean", "mangroves": "ocean",
    "oysters": "ocean", "parrotfish": "ocean",
    "yeast": "food", "dung-beetles": "food", "wolves": "food", "beavers": "food", "fig-wasps": "food",
    "gelatin": "food", "palm-oil": "food", "vanilla": "food", "cochineal": "food", "gut-bacteria": "food",
    "leeches": "food", "peat-bogs": "food", "ladybugs": "food", "sahara-dust": "food",
    "barcodes": "tech", "time-zones": "tech", "atomic-clocks": "tech", "fax-machines": "tech",
    "pallets": "build", "ball-bearings": "build", "sulfuric-acid": "build", "cardboard": "build",
    "sewers": "build", "chlorine": "build",
}


def category(vid):
    slug = vid.split("-", 1)[1]
    if slug in CAT_OVERRIDE:
        return CAT_OVERRIDE[slug]
    for cat, (_, words) in CATS.items():
        if any(w in slug for w in words.split()):
            return cat
    return "build"


def emojis_for(text, topic_emoji, n=3):
    found = []
    for w in re.findall(r"[a-zA-Z\-]+", text.lower()):
        e = EMO.get(w) or EMO.get(w.rstrip("s"))
        if e and e not in found:
            found.append(e)
    if topic_emoji not in found:
        found.append(topic_emoji)
    return found[:n]


def mood_pose(mood):
    return {"shock": "shock", "point": "point", "worried": "sad", "think": "think", "excited": "cheer", "wave": "wave"}[mood]


def spread(es, y=2.5, z=-0.6, anim="grow", s=0.75):
    xs = {1: [1.3], 2: [-1.2, 1.2], 3: [-1.5, 0, 1.5]}[len(es)]
    return [dict(ch=e, pos=[x, y + (0.4 if x == 0 and len(es) == 3 else 0), z], s=s, anim=anim) for e, x in zip(es, xs)]


def build(vid):
    d = json.load(open(f"{HERE}/public/data/{vid}.json"))
    sets = CATS[category(vid)][0]
    hat, coat = LOOKS[h(vid) % len(LOOKS)]
    topic = d["emoji"]
    words = d["words"]
    shots = []
    n = len(d["scenes"])
    for i, sc in enumerate(d["scenes"]):
        t0, t1 = sc["from"] / 30, (sc["from"] + sc["dur"]) / 30
        said = " ".join(w["w"] for w in words if t0 <= w["start"] < t1)
        text = f'{sc["kicker"]} {sc["headline"]} {sc["sub"]} {said}'
        es = emojis_for(text, topic)
        pose = mood_pose(sc["mood"])
        st = sets[i % len(sets)] if i < n - 1 else sets[0]
        seed = h(vid + str(i))
        base = dict(set=st, hat=hat, coat=coat)
        if i == 0:  # hook: walk in among the topic thing, then it vanishes in a puff
            ring = [dict(ch=topic, pos=[1.4, 2.3, -0.4], s=0.7, anim="buzz"), dict(ch=topic, pos=[-1.5, 2.6, -0.8], s=0.6, anim="buzz"),
                    dict(ch=topic, pos=[0.3, 3.0, -1.2], s=0.55, anim="buzz")]
            a = dict(base, pose="walk", walk=[[-1.6, -1.2], [0, 0.8]], cam=CAMS["walkcam"], props=ring)
            b = dict(base, pose="idle", pose2="shock", poseAt=0.4, heading=0.25, cam=CAMS["push"],
                     props=[dict(p, anim="poof", pos=[p["pos"][0] * 0.8, p["pos"][1] - 0.2, 0.3]) for p in ring])
        elif i == n - 1:  # outro: wave
            a = dict(base, pose="wave", cam=CAMS["dolly"], props=[dict(ch="❓", pos=[1.0, 2.6, 0], s=0.55, anim="float")])
            b = dict(base, pose="wave", cam=CAMS["pull"])
        else:
            m1 = ["crane", "orbitL", "orbitR", "dolly", "low"][seed % 5]
            m2 = ["push", "low", "dolly", "push"][(seed // 7) % 4]
            neg = pose in ("sad", "shock")
            walk_first = seed % 3 == 0 and pose != "shock"
            a = dict(base, pose="walk" if walk_first else pose, cam=CAMS["walkcam" if walk_first else m1],
                     props=spread(es, anim="grow"))
            if walk_first:
                a["walk"] = [[1.4, -1.2], [0, 0.6]]
            b = dict(base, pose=pose, heading=[0, 0.3, -0.3][seed % 3], cam=CAMS[m2],
                     props=spread(es[:2], y=2.4, z=0.2, anim="shrink" if neg else "float", s=0.6))
            if pose == "cheer":
                b["held"] = es[0]
            if st == "store":
                a["fill"], b["fill"] = ([1, 0.7], [0.7, 0.3]) if neg else ([1, 1], [1, 1])
            if st == "meadow" and neg:
                a["wilt"], b["wilt"] = [0, 0.6], [0.6, 1]
        h1 = sc["dur"] // 2
        a.update({"from": sc["from"], "dur": h1}); b.update({"from": sc["from"] + h1, "dur": sc["dur"] - h1})
        shots += [a, b]
    return {"id": vid, "durationInFrames": d["durationInFrames"], "audio": d["audio"], "shots": shots,
            "words": d["words"], "mouth": d["mouth"]}


# ---------------- hook-v2 ----------------
MAX_SHOT = 90  # frames (3 s): never hold one shot longer than this
CAMS_V2 = dict(CAMS,
    slam={"from": [0, 1.75, 3.6], "to": [0, 1.62, 2.15], "look": [0, 1.5, 0], "fov": 50},
    whip={"from": [3.2, 1.9, 2.6], "to": [-1.2, 1.7, 2.4], "look": [0, 1.4, 0], "lookTo": [0, 1.5, 0]},
    rise={"from": [0, 0.5, 2.6], "to": [0, 2.9, 4.2], "look": [0, 1.6, 0]},
    wide={"from": [-2, 4.6, 11], "to": [2, 4.0, 9.5], "look": [0, 1.2, -3], "fov": 38},
    tele={"from": [-2.5, 1.8, 15], "to": [2.5, 1.7, 14], "look": [0, 1.5, 0], "fov": 16},
    ground={"from": [-1.6, 0.3, 2.3], "to": [1.4, 0.35, 2.6], "look": [0, 1.9, 0], "fov": 68},
    topdown={"from": [0.6, 5.2, 4.2], "to": [-0.4, 4.6, 3.6], "look": [0, 1.2, 0], "fov": 44},  # high angle, face visible
    dutch={"from": [1.3, 1.7, 3.8], "to": [0.5, 1.65, 2.6], "look": [0, 1.6, 0], "roll": 0.07},
    dutchL={"from": [-1.3, 1.7, 3.8], "to": [-0.5, 1.65, 2.6], "look": [0, 1.6, 0], "roll": -0.07},
)


def soften(cam, f=0.45):
    """Shorten a camera move to a fraction of its travel: slow, steady glides instead of whips."""
    c = dict(cam, to=[a + (b - a) * f for a, b in zip(cam["from"], cam["to"])])
    if "lookTo" in cam:
        c["lookTo"] = [a + (b - a) * f for a, b in zip(cam["look"], cam["lookTo"])]
    return c
# camera moves from calm to aggressive as the stakes escalate
ESCALATE = [["wide", "dolly", "tele", "orbitL"], ["orbitR", "crane", "walkcam", "ground", "topdown", "tele"],
            ["push", "whip", "rise", "dutch", "ground", "dutchL"], ["slam", "whip", "dutch", "dutchL", "push"]]
SHAKE = [0, 0, 0, 0]  # no handheld shake: it read as shaky footage
PALETTE_NAMES = ["day", "golden", "dusk"]


def lift(cam, dy=0.6):
    """Aim the camera higher so the character sits low in frame, leaving the top clear for the hook text."""
    c = dict(cam, look=[cam["look"][0], cam["look"][1] + dy, cam["look"][2]])
    if "lookTo" in cam:
        c["lookTo"] = [cam["lookTo"][0], cam["lookTo"][1] + dy, cam["lookTo"][2]]
    return c


def eye_level(cam, look_y=1.3):
    """Photo backdrops: keep the camera near eye level so the real place (horizon, buildings) fills
    the frame instead of the ground. A higher look_y sits the character lower in frame."""
    c = dict(cam, **{"from": [cam["from"][0], min(1.45, max(0.9, cam["from"][1])), cam["from"][2]],
                     "to": [cam["to"][0], min(1.45, max(0.9, cam["to"][1])), cam["to"][2]]})
    c["look"] = [cam["look"][0], look_y, cam["look"][2]]
    if "lookTo" in cam:
        c["lookTo"] = [cam["lookTo"][0], look_y, cam["lookTo"][2]]
    return c


def split_frames(f0, dur):
    n = max(1, -(-dur // MAX_SHOT))
    edges = [f0 + round(dur * i / n) for i in range(n + 1)]
    return [(a, b - a) for a, b in zip(edges, edges[1:])]


def build_v2(vid):
    """Hook-v2 shot list: motion on frame 0, a cut at least every 2.2 s, escalating camera, looping end."""
    d = json.load(open(f"{HERE}/public/data/{vid}.json"))
    base_sets = CATS[category(vid)][0]
    off = h(vid + "sets") % len(base_sets)  # each video starts in a different set
    sets = base_sets[off:] + base_sets[:off]
    hat, coat = LOOKS[h(vid) % len(LOOKS)]
    topic = d["emoji"] or "❓"
    words = d["words"]
    scenes = d["scenes"]
    beats = [i for i, sc in enumerate(scenes) if sc["role"] == "beat"]
    ring = [dict(ch=topic, pos=[1.3, 2.2, -0.3], s=0.75), dict(ch=topic, pos=[-1.4, 2.5, -0.6], s=0.65),
            dict(ch=topic, pos=[0.2, 2.95, -1.0], s=0.6)]
    shots = []
    for i, sc in enumerate(scenes):
        t0, t1 = sc["from"] / 30, (sc["from"] + sc["dur"]) / 30
        said = " ".join(w["w"] for w in words if t0 <= w["start"] < t1)
        es = emojis_for(f'{sc["kicker"]} {sc["headline"]} {said}', topic)
        pose = mood_pose(sc["mood"])
        st = sets[0] if sc["role"] in ("hook", "closer") else sets[(i % (len(sets) - 1)) + 1]
        base = dict(set=st, hat=hat, coat=coat)
        parts = split_frames(sc["from"], sc["dur"])
        if sc["role"] == "hook":
            # frame 0: fast push-in on an already-shocked face while the topic objects vanish (~0.4 s)
            f0, f1 = sc["from"], sc["from"] + sc["dur"]
            cut = min(f0 + 45, f0 + sc["dur"] // 2)
            parts = [(f0, cut - f0)] + split_frames(cut, f1 - cut)
            seq = [dict(base, pose="shock", cam=lift(soften(CAMS_V2["slam"], 0.7)), flash=True,
                        props=[dict(p, anim="poof") for p in ring])]
            seq += [dict(base, pose="shock", pose2="sad", poseAt=0.6, heading=0.2,
                         cam=lift(soften(CAMS_V2[["whip", "orbitR", "push"][j % 3]]))) for j in range(len(parts) - 1)]
        elif sc["role"] == "closer":
            # end on the opening composition with the objects back, so the loop into frame 0 is seamless
            seq = [dict(base, pose="think", cam=soften(CAMS_V2[["orbitL", "dolly"][j % 2]]),
                        props=[dict(ch="❓", pos=[1.1, 2.6, 0], s=0.6, anim="float")]) for j in range(len(parts) - 1)]
            seq.append(dict(base, pose="shock", cam=lift({"from": [0, 1.8, 4.4], "to": CAMS_V2["slam"]["from"],
                                                          "look": [0, 1.5, 0], "fov": 50}),
                            props=[dict(p, anim="grow") for p in ring]))
        else:
            level = 0 if sc["role"] == "setup" else 1 + min(2, (beats.index(i) * 3) // max(1, len(beats)))
            seq = []
            for j in range(len(parts)):
                seed = h(vid + str(i) + str(j))
                cam = CAMS_V2[ESCALATE[level][seed % len(ESCALATE[level])]]
                if j > 0 and len(seq) and cam is seq[-1]["cam"]:  # never repeat the same move back to back
                    cam = CAMS_V2[ESCALATE[level][(seed + 1) % len(ESCALATE[level])]]
                neg = pose in ("sad", "shock")
                sh = dict(base, pose=pose if j % 2 == 0 else ("think" if pose == "point" else pose),
                          heading=[0, 0.3, -0.3][seed % 3], cam=soften(cam),
                          props=spread(es[:3] if j % 2 == 0 else es[:2], anim="grow" if j % 2 == 0 else
                                       ("shrink" if neg else "float"), s=0.7 if j % 2 == 0 else 0.6))
                if SHAKE[level]:
                    sh["shake"] = SHAKE[level]
                far = min(abs(cam["from"][2]), abs(cam["to"][2])) >= 4 and cam is not CAMS_V2["topdown"]
                if far and (seed // 5) % 3:  # off-centre only on wider shots, or the character leaves frame
                    sh["offset"] = [[0, -0.45, 0.45][(seed // 5) % 3], 0]  # slightly off-centre, never cut off
                if cam is CAMS_V2["walkcam"] and pose != "shock":
                    sh["pose"], sh["walk"] = "walk", [[1.4, -1.2], [0, 0.6]]
                if st == "store":
                    sh["fill"] = [0.7, 0.3] if neg else [1, 1]
                if st == "meadow" and neg:
                    sh["wilt"] = [0, 1]
                if pose == "cheer" and j == 0:
                    sh["held"] = es[0]
                seq.append(sh)
        for j, (sh, (f, n)) in enumerate(zip(seq, parts)):
            # each shot faces a different part of the 360° backdrop; hook and closer match for the loop
            yaw = 0.6 if sc["role"] in ("hook", "closer") else (h(vid + str(i) + str(j) + "yaw") % 628) / 100
            # while the hook text is on screen, aim higher so the character sits below it
            sh.update({"from": f, "dur": n, "yaw": yaw,
                       "cam": eye_level(sh["cam"], 2.0 if sc["role"] == "hook" else 1.3)})
            shots.append(sh)
    return {"id": vid, "durationInFrames": d["durationInFrames"], "audio": d["audio"], "shots": shots,
            "words": words, "mouth": d["mouth"], "v2": True, "hook": d["hook"], "label": d["label"],
            "palette": PALETTE_NAMES[h(vid + "pal") % len(PALETTE_NAMES)], "photo": True}


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ids = args or sorted(os.path.basename(p)[:-5] for p in glob.glob(f"{HERE}/public/data/*.json"))
    os.makedirs(f"{HERE}/public/story", exist_ok=True)
    for vid in ids:
        if vid in HAND:
            continue
        out = f"{HERE}/public/story/{vid}.json"
        if os.path.exists(out) and "--force" not in sys.argv:
            continue
        is_v2 = json.load(open(f"{HERE}/public/data/{vid}.json")).get("v2")
        json.dump((build_v2 if is_v2 else build)(vid), open(out, "w"), ensure_ascii=False, separators=(",", ":"))
    print("stories:", len(glob.glob(f"{HERE}/public/story/*.json")))
