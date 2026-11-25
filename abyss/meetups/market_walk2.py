#!/usr/bin/env python3
"""Second pass: geocode + foot-route market venues for the markets brief."""
import json, os, time, urllib.parse, urllib.request

ORIGIN = (18.6256831, -33.8982430)  # lon, lat (1 Nagenoeg, Boston, Bellville)
UA = "mey-meetups-research/1.0 (local walkability study)"
CACHE = "/mey/abyss/meetups/geocode_cache.json"

VENUES = [
    ("NG Kenridge (Kenridge Geskenke Mark)", ["NG Kerk Kenridge, Maestricht Street, Bellville", "Kenridge Dutch Reformed Church, Bellville", "Maestricht Street, De Bron, Bellville"]),
    ("Tyger Valley Centre", ["Tyger Valley Shopping Centre, Bellville", "Tygervalley Centre, Bellville, Cape Town"]),
    ("Willowbridge Lifestyle Centre", ["Willowbridge Shopping Centre, Carl Cronje Drive, Bellville", "Willowbridge, Cape Town"]),
    ("NG Kerk Bellville-Uitsig", ["Uitsig Dutch Reformed Church, Ridgeworth, Bellville", "Mountainview Drive, Ridgeworth, Bellville"]),
    ("Durbanville Presbyterian Church", ["Presbyterian Church, Louw Street, Durbanville", "5 Louw Street, Durbanville"]),
    ("Village Square Durbanville", ["Village Square, Oxford Street, Durbanville", "Oxford Street, Durbanville"]),
    ("CapeGate Shopping Centre", ["CapeGate Shopping Centre, Brackenfell", "Capegate, Brackenfell, Cape Town"]),
    ("Bothasig Community Hall", ["Bothasig Community Hall, Cape Town", "Bothasig, Cape Town"]),
    ("Meridian Pinehurst School", ["Meridian Pinehurst, Pinehurst, Cape Town", "Curro Meridian Pinehurst"]),
    ("Durbanville Town Hall", ["Durbanville Town Hall, Durbanville"]),
    ("Bellville Station", ["Bellville Railway Station, Bellville"]),
    ("Oakdale / Bellville High area", ["Oakdale, Bellville, Cape Town"]),
]

def load_cache():
    if os.path.exists(CACHE):
        with open(CACHE) as f:
            return json.load(f)
    return {}

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())

def geocode(queries):
    for q in queries:
        url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
            {"q": q, "format": "jsonv2", "limit": 1, "countrycodes": "za"})
        try:
            data = get(url)
        except Exception:
            data = []
        if data:
            return float(data[0]["lon"]), float(data[0]["lat"]), data[0]["display_name"]
        time.sleep(1.05)
    return None

def foot(coord):
    url = ("https://routing.openstreetmap.de/routed-foot/route/v1/foot/"
           f"{ORIGIN[0]},{ORIGIN[1]};{coord[0]},{coord[1]}?overview=false")
    data = get(url)
    r = data["routes"][0]
    return r["duration"], r["distance"]

cache = load_cache()
for name, queries in VENUES:
    try:
        g = geocode(queries)
        if not g:
            print(f"{name}: NO GEOCODE")
            continue
        lon, lat, display = g
        dur, dist = foot((lon, lat))
        rec = {"venue": name, "lat": round(lat, 6), "lon": round(lon, 6),
               "walk_km": round(dist / 1000, 2), "walk_min": round(dur / 60),
               "route": display}
        cache[name] = rec
        print(f"{name}: {rec['walk_km']} km, {rec['walk_min']} min | {display}")
    except Exception as e:
        print(f"{name}: ERROR {e}")
    time.sleep(1.05)

with open(CACHE, "w") as f:
    json.dump(cache, f, indent=2)
print("DONE")
