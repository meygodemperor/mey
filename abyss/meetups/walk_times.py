#!/usr/bin/env python3
"""Geocode candidate venues and compute real foot-routing times from 1 Nagenoeg, Boston.
Caches results so re-runs are cheap. Nominatim 1 req/s; OSRM foot profile.
"""
import json, os, time, urllib.parse, urllib.request

ORIGIN = (18.6256831, -33.8982430)  # lon, lat
UA = "mey-meetups-research/1.0 (local walkability study)"
CACHE = "/mey/abyss/meetups/geocode_cache.json"

VENUES = [
    ("Jack Muller / Danie Uys Park", ["Jack Muller Danie Uys Park, Bellville", "Jack Muller Park, Bellville"]),
    ("Willowbridge Shopping Centre", ["Willowbridge Shopping Centre, Bellville", "Willowbridge, Carl Cronje Drive, Cape Town"]),
    ("Tyger Valley Shopping Centre", ["Tyger Valley Shopping Centre, Bellville", "Tygervalley Centre, Bellville"]),
    ("NG Kerk Bellville-Uitsig (Uitsig Kersmark)", ["Mountainview Drive, Ridgeworth, Bellville", "Uitsig Dutch Reformed Church, Bellville"]),
    ("Bellville Public Library", ["Bellville Public Library, Bellville", "Bellville Library, Carl Van Aswegen"]),
    ("Bellville Velodrome", ["Bellville Velodrome, Bellville"]),
    ("University of the Western Cape", ["University of the Western Cape, Bellville"]),
    ("CPUT Bellville campus", ["CPUT Bellville Campus, Bellville", "Cape Peninsula University of Technology, Bellville"]),
    ("Edgemead Community Hall", ["Edgemead Community Hall, Edgemead", "Edgemead, Cape Town"]),
    ("CapeGate Shopping Centre", ["CapeGate Shopping Centre, Brackenfell", "Capegate, Brackenfell"]),
    ("Meridian School Pinehurst (All Star Market)", ["Meridian School, Pinehurst, Durbanville", "6 Campus Way, Durbanville"]),
    ("Durbanville town centre", ["Durbanville, Cape Town"]),
    ("Parow Civic Centre", ["Parow Civic Centre, Parow", "Parow, Cape Town"]),
    ("Goodwood town centre", ["Goodwood, Cape Town"]),
    ("N1 City Mall", ["N1 City, Goodwood, Cape Town"]),
    ("Bellville Golf Club", ["Bellville Golf Club, Welgemoed"]),
    ("Tygerberg Hospital", ["Tygerberg Hospital, Parow"]),
    ("Kuils River town centre", ["Kuils River, Cape Town"]),
    ("Brackenfell town centre", ["Brackenfell, Cape Town"]),
    ("Boston, Bellville", ["Boston, Bellville, Cape Town"]),
    ("Oakdale, Bellville", ["Oakdale, Bellville, Cape Town"]),
    ("Kenridge, Bellville", ["Kenridge, Bellville, Cape Town"]),
    ("Welgemoed, Bellville", ["Welgemoed, Bellville, Cape Town"]),
    ("Durbanville Craft Market (Durbanville Town Hall area)", ["Durbanville Town Hall, Durbanville"]),
    ("Monte Vista (Bean Authentic market)", ["Monte Vista, Cape Town"]),
    ("Protea Valley Church, Van Riebeeckshof", ["Protea Valley Church, Van Riebeeckshof", "Van Riebeeckshof, Bellville"]),
    ("Bellville South", ["Bellville South, Cape Town"]),
    ("Ridgeworth, Bellville", ["Ridgeworth, Bellville, Cape Town"]),
    ("Stellenberg, Bellville", ["Stellenberg, Bellville, Cape Town"]),
    ("Eversdal, Bellville", ["Eversdal, Bellville, Cape Town"]),
]

def load_cache():
    if os.path.exists(CACHE):
        with open(CACHE) as f:
            return json.load(f)
    return {}

def save_cache(c):
    with open(CACHE, "w") as f:
        json.dump(c, f, indent=2)

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=25) as r:
        return json.loads(r.read().decode())

def geocode(queries):
    for q in queries:
        url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(
            {"q": q, "format": "jsonv2", "limit": 1})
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
results = []
for name, queries in VENUES:
    if name in cache and "error" not in cache[name]:
        results.append(cache[name])
        print(f"{name}: {cache[name]['walk_km']} km, {cache[name]['walk_min']} min (cached)")
        continue
    try:
        g = geocode(queries)
        if not g:
            results.append({"venue": name, "error": "no geocode"})
            print(f"{name}: NO GEOCODE")
            continue
        lon, lat, display = g
        dur, dist = foot((lon, lat))
        rec = {
            "venue": name, "lat": round(lat, 6), "lon": round(lon, 6),
            "walk_km": round(dist / 1000, 2),
            "walk_min": round(dur / 60),
            "route": display,
        }
        results.append(rec)
        cache[name] = rec
        print(f"{name}: {dist/1000:.2f} km, {dur/60:.0f} min")
    except Exception as e:
        results.append({"venue": name, "error": str(e)})
        print(f"{name}: ERROR {e}")
    time.sleep(1.05)

save_cache(cache)
with open("/mey/abyss/meetups/walk_times.json", "w") as f:
    json.dump(results, f, indent=2)
print("DONE")
