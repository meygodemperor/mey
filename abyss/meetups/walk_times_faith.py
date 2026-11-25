#!/usr/bin/env python3
"""Walk times for faith/charity venues from 1 Nagenoeg, Boston, Bellville.
Same method as walk_times.py (Nominatim geocode + OSRM foot profile)."""
import json, os, time, urllib.parse, urllib.request

ORIGIN = (18.6256831, -33.8982430)  # lon, lat
UA = "mey-meetups-research/1.0 (local walkability study)"
CACHE = "/mey/abyss/meetups/geocode_cache_faith.json"

VENUES = [
    ("NG Kerk Bellville-Uitsig (Kersmark)", ["17 Mountainview Drive, Ridgeworth, Bellville", "Uitsig NG Kerk, Ridgeworth, Bellville"]),
    ("NG Kerk Bellville-Wes", ["10 8th Avenue, Boston, Bellville", "NG Kerk Bellville-Wes, Boston"]),
    ("NG Kerk Bellville-Vallei", ["61 Postma Street, Oakdale, Bellville", "Bellville-Vallei NG Kerk"]),
    ("NG Kerk Kenridge (Geskenkemark)", ["2 Maestricht Street, De Bron, Bellville", "NG Kenridge, Bellville"]),
    ("Kreuzkirche Bellville", ["33 Middel Street, Bellville, 7530"]),
    ("Bellville Methodist Church", ["3 Krige Street, Boston, Bellville"]),
    ("Bellville Baptist Church", ["20 5th Avenue, Boston, Bellville"]),
    ("St John's Anglican Church Bellville", ["5 Industrie Road, Bellville"]),
    ("Holy Family Catholic Church Bellville", ["Holy Family Catholic Church, Bellville, Cape Town"]),
    ("Our Lady of Fatima Catholic Church Bellville", ["Our Lady of Fatima Catholic Church, Bellville, Cape Town"]),
    ("Durbanville Presbyterian Church", ["5 Louw Street, Durbanville", "Durbanville Presbyterian Church"]),
    ("Durbanville Primary Hall (Community Family Church)", ["13 Weyers Avenue, Durbanville", "Durbanville Primary School, Weyers Avenue"]),
    ("NG Kerk Durbanville (Moedergemeente)", ["Corner Kerk Street and Weyers Avenue, Durbanville"]),
    ("Palm Grove Centre (Tygerberg Gesinskerk)", ["21 Main Road, Durbanville, 7550", "Palm Grove Centre, Durbanville"]),
    ("Pampoenkraal (One Life Durbanville)", ["Pampoenkraal, Durbanville", "Pampoen Kraal, Durbanville"]),
    ("Protea Valley Church", ["47 Van Riebeeckshof Road, Bellville"]),
    ("Parow Catholic Church", ["Catholic Church, Parow, Cape Town"]),
    ("Durbanville Catholic Church", ["Catholic Church, Durbanville, Cape Town"]),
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
with open("/mey/abyss/meetups/walk_times_faith.json", "w") as f:
    json.dump(results, f, indent=2)
print("DONE")
