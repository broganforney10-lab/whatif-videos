# Hook-v2 "What if ___ vanished overnight?" scripts. Format and rules: script_rules.py.
# The spoken script never repeats the title: it opens on the most dramatic consequence.
# Hook scores are (shock, curiosity, clarity), 1-10 each; the highest total is used.
# Numbers in narration are spelled out so the voice reads them cleanly; headlines use digits.

V2 = []


def add2(slug, subject, emoji, tags, hooks, setup, beats, closer):
    V2.append(dict(slug=slug, subject=subject, emoji=emoji, tags=tags, hooks=hooks, setup=setup,
                   beats=beats, closer=closer))


add2("cash", "BANKNOTE AND COIN", "💵", "#money #finance #whatif", [
    ("Two trillion dollars just vanished. Overnight.", 9, 8, 9),
    ("Every bill in your wallet is gone.", 7, 7, 9),
    ("One point four billion people just lost everything.", 9, 8, 6),
], "Every bill and coin on Earth. Gone.", [
    ("PIGGY BANKS", "EMPTY", "Piggy banks, tip jars, coin jars. Empty."),
    ("STREET VENDORS", "STUCK", "Food trucks and street vendors can't make a single sale."),
    ("CARD NETWORKS", "CRASH", "Then everyone pays by card at once. Networks crash."),
    ("NO BANK ACCOUNT", "1.4 BILLION", "One point four billion adults have no bank account. Their life savings? Gone."),
    ("BY DAY 3", "BARTER", "By day three, people trade eggs and fuel just to eat."),
], "Would you survive one week with no cash? Yes or no?")

add2("sewers", "SEWER", "🚽", "#sewers #cities #whatif", [
    ("Every toilet on Earth just stopped working.", 8, 9, 9),
    ("Your whole city now smells like a swamp.", 8, 7, 8),
    ("London once called this the Great Stink.", 5, 9, 5),
], "Every sewer pipe, gone overnight. Here's what happens next.", [
    ("FIRST FLUSH", "NOWHERE", "The first flush goes nowhere. It comes right back up."),
    ("ONE RAINSTORM", "FLOOD", "One rainstorm, and streets flood. The storm drains are gone too."),
    ("DAY 2", "THE SMELL", "By day two, every city smells like a swamp."),
    ("DISEASE", "RETURNS", "Then cholera comes back. Sewers are what stopped it."),
    ("MOST VALUABLE JOB", "PLUMBER", "The most valuable person on Earth now? Your plumber."),
], "Could you go one week without flushing? Yes or no?")
