#!/usr/bin/env python3
"""Consolidate the ten research streams into one deduplicated dataset."""
import json, csv

E = []
def add(**kw): E.append(kw)

# ---------------- TIER 1: doorstep (<=30 min) ----------------
add(id="parkrun", name="Bellville parkrun", category="Run / community",
    date_start="2026-11-21", date_end="2027-01-16",
    date_text="Every Saturday: 21 & 28 Nov; 5, 12, 19 & 26 Dec; 2, 9 & 16 Jan",
    time_text="08:00–09:15", venue="Jack Muller – Danie Uys Park", suburb="Boston, Bellville",
    walk_km=1.31, walk_min=18, entry="R0", free="confirmed",
    source="https://www.parkrun.co.za/bellville/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Free 5 km; run, jog, walk or volunteer. Register once, bring barcode. No dogs. No Christmas Day event in SA; Bellville has not declared New Year's Day.")

add(id="kreuzkirche", name="Kreuzkirche Advent Bazaar", category="Market / faith",
    date_start="2026-11-28", date_end="2026-11-28", date_text="Sat 28 Nov only",
    time_text="09:00–15:00", venue="Kreuzkirche, 33 Middel St", suburb="Bellville central",
    walk_km=1.09, walk_min=15, entry="R0 entry (pay for goods)", free="likely",
    source="https://capelutheranchurch.org.za/event/bell-ville-kreuzkirche-advent-bazaar-2026/", confidence="confirmed (date/time); free entry not printed",
    daylight="safe", status="include",
    notes="German-style Advent market: wreaths, stollen, bratwurst, waffles, kids' activities. Closest proper market to the house.")

add(id="bostonopen", name="Boston Open Studios (6th edition)", category="Art / open studios",
    date_start="2026-12-04", date_end="2026-12-05", date_text="Fri 4 – Sat 5 Dec",
    time_text="Fri 13:00–18:00; Sat 09:00–17:00", venue="Working studios across Boston (44 Broadway etc.)", suburb="Boston, Bellville",
    walk_km=2.46, walk_min=33, entry="R0 (no ticket advertised)", free="likely",
    source="https://bostonopenstudios.co.za/", confidence="confirmed (dates); free entry inferred",
    daylight="safe", status="include",
    notes="Artists open their working studios; buy direct at studio prices. Saturday is the better day. A 30-minute walk from the house.")

add(id="artb_echoes", name="Art.b — 'Echoes of the End'", category="Art exhibition",
    date_start="2026-11-16", date_end="2026-11-28", date_text="16–28 Nov",
    time_text="Mon–Thu 10:00–18:00; Fri 10:00–17:00; Sat 10:00–13:00", venue="Art.b Gallery, The Library Centre", suburb="Bellville",
    walk_km=0.76, walk_min=10, entry="R0", free="confirmed",
    source="https://www.artb.co.za/echoes-of-the-end-four-south-african-artists-on-faith-mysticism-and-a-world-in-quiet-decline/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Four-artist group show on faith and mysticism. Closed Sundays and public holidays.")

add(id="artb_uncurated", name="Art.b — 'Uncurated' year-end show", category="Art exhibition",
    date_start="2026-12-05", date_end="2027-01-22", date_text="5 Dec – 22 Jan; opening Sat 5 Dec",
    time_text="Opening 09:00–13:00 (11:00 official); then Mon–Thu 10:00–18:00, Fri 10:00–17:00, Sat 10:00–13:00", venue="Art.b Gallery, The Library Centre", suburb="Bellville",
    walk_km=0.76, walk_min=10, entry="R0", free="confirmed",
    source="https://www.artb.co.za/uncurated-art-without-limits-stories-without-boundaries/", confidence="confirmed",
    daylight="safe", status="include",
    notes="~40 small solo shows plus a lucky draw. Closed 25 Dec and 1 Jan.")

add(id="sanlam", name="Sanlam Art Gallery — 'Re Mmôgô / We are Together'", category="Art exhibition",
    date_start="2026-11-16", date_end="2026-12-05", date_text="Until 5 Dec",
    time_text="Mon–Fri 09:00–16:30", venue="Sanlam Art Gallery, Sanlam Head Office, 2 Strand Rd", suburb="Bellville",
    walk_km=2.05, walk_min=27, entry="R0 (always free)", free="confirmed",
    source="https://www.sanlamartcollection.co.za/visit", confidence="confirmed",
    daylight="safe", status="include",
    notes="Sanlam and MTN collections. Weekdays only; last viewing Fri 4 Dec.")

add(id="chess", name="Bellville Library Chess Club", category="Club / games",
    date_start="2026-11-23", date_end="2027-01-11",
    date_text="Mondays: 23 & 30 Nov; 7, 14, 21 & 28 Dec; 4 & 11 Jan",
    time_text="15:00–16:00", venue="Bellville Public Library", suburb="Bellville",
    walk_km=0.76, walk_min=10, entry="R0", free="likely",
    source="https://www.facebook.com/Kraaifonteinlibrary/photos/807433188081317/", confidence="likely",
    daylight="safe", status="include",
    notes="Drop-in, all ages and skills, no registration. School-holiday pause possible — phone 021 444 0300.")

add(id="bac_mon", name="Bellville Athletic Club — Monday club run", category="Run club",
    date_start="2026-11-23", date_end="2027-01-11",
    date_text="Mondays: 23 & 30 Nov; 7, 14, 21 & 28 Dec; 4 & 11 Jan",
    time_text="17:40–18:20 (6 km) / ~18:45 (10 km)", venue="Bellville AC clubhouse, Danie Uys Park", suburb="Boston, Bellville",
    walk_km=1.31, walk_min=18, entry="R0 (membership optional)", free="likely",
    source="https://www.bellville.run/p/our-club-runs.html", confidence="likely",
    daylight="caution", status="include",
    notes="Open to non-members. 6 km finishes in daylight; 10 km finishes near sunset. Confirm no festive break on the club's WhatsApp.")

add(id="bac_thu", name="Bellville Athletic Club — Thursday time trial", category="Run club",
    date_start="2026-11-19", date_end="2027-01-14",
    date_text="Thursdays: 19 & 26 Nov; 3, 10, 17, 24 & 31 Dec; 7 & 14 Jan",
    time_text="18:00–18:45", venue="Bellville AC clubhouse, Danie Uys Park", suburb="Boston, Bellville",
    walk_km=1.31, walk_min=18, entry="R0", free="likely",
    source="https://www.bellville.run/p/new-members.html", confidence="likely",
    daylight="caution", status="include",
    notes="3 km and 5 km options. Starts at 18:00; still daylight in summer, but 24 and 31 Dec may be cancelled.")

add(id="heritage_bellville", name="Bellville heritage walk (self-guided, 19 stops)", category="Walk / heritage",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Any day, daylight",
    time_text="~2–3 hours", venue="Start: 12th Milepost, cnr Voortrekker & Durban Rds (Elizabeth Park)", suburb="Bellville",
    walk_km=1.5, walk_min=20, entry="R0", free="confirmed",
    source="https://gtp.org.za/bellville-heritage-tour-2/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Free map/stops: Bloemhof, Dugmore Prison, St John's Chapel, Elizabeth Park, Elsieskraal. The guided food-tour version is paid; this is not.")

add(id="jackmuller_gym", name="Jack Muller Park outdoor gym", category="Outdoor / fitness",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Daily",
    time_text="06:00–18:00", venue="Jack Muller – Danie Uys Park", suburb="Boston, Bellville",
    walk_km=1.31, walk_min=18, entry="R0", free="confirmed",
    source="https://www.capetown.gov.za/family-and-home/see-all-city-facilities/our-recreational-facilities/district-parks/jack-muller-park/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Free outdoor gym equipment; no organised sessions. Park gate closes 18:00.")

# ---------------- TIER 2: 30-60 min ----------------
add(id="uitsig", name="Uitsig Kersmark (26th)", category="Market",
    date_start="2026-11-16", date_end="2026-12-05", date_text="16 Nov – 5 Dec (closed Sundays)",
    time_text="Mon–Fri 10:00–19:00; Sat 09:00–16:00", venue="NG Kerk Bellville-Uitsig, cnr Mountainview & Ridgeworth Dr", suburb="Ridgeworth, Bellville",
    walk_km=3.80, walk_min=51, entry="R0 entry and parking", free="confirmed",
    source="https://kersmark.co.za/", confidence="confirmed",
    daylight="caution", status="include",
    notes="200+ makers, indoor, central pay point. Weekday 19:00 close is an evening risk; go Saturday and leave by 16:00.")

add(id="slowmarket_wb", name="Slow Market @ Willowbridge", category="Market",
    date_start="2026-11-21", date_end="2027-01-16", date_text="Every Sat & Sun through the window",
    time_text="Sat 09:00–16:00; Sun 09:00–14:00", venue="Willowbridge Shopping Centre, 39 Carl Cronje Dr", suburb="Tyger Valley, Bellville",
    walk_km=3.82, walk_min=51, entry="R0", free="confirmed",
    source="https://www.slowmarket.co.za/slow-market-willowbridge", confidence="confirmed",
    daylight="safe", status="include",
    notes="Artisan food, deli, local wine, design. Covered, wheelchair accessible. The most reliable free weekend outing in range.")

add(id="tv_festive", name="Tyger Valley Festive Market (~250 stalls)", category="Market",
    date_start="2026-11-14", date_end="2026-12-27", date_text="14 Nov – 27 Dec; closed 25 Dec",
    time_text="Mon–Sat 09:00–20:00; Sun 09:00–17:00 (24/26/27 Dec 08:00–17:00)", venue="Tyger Valley Shopping Centre, The Arena, lower food court", suburb="Bellville Park",
    walk_km=3.49, walk_min=47, entry="R0", free="confirmed",
    source="https://www.tygervalley.co.za/current-events", confidence="confirmed",
    daylight="caution", status="include",
    notes="Indoor. Mall trades to 20:00, so go before 18:00 to walk home in daylight. Sunday is the safest day.")

add(id="slowmarket_lane", name="Slow Market Lane @ Tyger Valley", category="Market",
    date_start="2026-11-20", date_end="2027-01-16", date_text="Every Fri, Sat, Sun",
    time_text="Fri 12:00–20:00; Sat 09:00–20:00; Sun 09:00–17:00", venue="Tyger Valley Shopping Centre, food-court lanes", suburb="Bellville Park",
    walk_km=3.49, walk_min=47, entry="R0", free="likely",
    source="https://www.slowmarket.co.za/slow-market-lane-tygervalley", confidence="confirmed",
    daylight="caution", status="include",
    notes="Fri/Sat close 20:00 = evening risk. Sunday 09:00–17:00 is the daylight-safe slot.")

add(id="wb_live", name="Willowbridge Live Music", category="Music",
    date_start="2026-11-21", date_end="2026-11-28", date_text="Sat 21 & Sat 28 Nov",
    time_text="12:00–14:00", venue="Willowbridge Shopping Centre (Col'Cacchio 21 Nov; Hussar Grill 28 Nov)", suburb="Tyger Valley, Bellville",
    walk_km=3.82, walk_min=51, entry="R0", free="confirmed",
    source="https://www.willowbridge.co.za/live-music/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Local artists, lunchtime. December slots not yet published — recheck early Dec.")

add(id="fallen_angels", name="Fallen Angels Adoption Day", category="Community / pets",
    date_start="2026-11-28", date_end="2026-12-20", date_text="28–29 Nov and 19–20 Dec",
    time_text="09:00–14:00", venue="Willowbridge Shopping Centre", suburb="Tyger Valley, Bellville",
    walk_km=3.82, walk_min=51, entry="R0", free="confirmed",
    source="https://www.willowbridge.co.za/fallen-angels-adoption-day/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Puppies and kittens; donations of food/blankets welcome. Adopting is the only cost.")

add(id="blood_drive", name="Willowbridge Blood Donation Drive", category="Community / charity",
    date_start="2026-12-21", date_end="2027-01-04", date_text="21 Dec – 4 Jan",
    time_text="10:00–15:00", venue="Willowbridge Shopping Centre, parking area", suburb="Tyger Valley, Bellville",
    walk_km=3.82, walk_min=51, entry="R0", free="confirmed",
    source="https://www.willowbridge.co.za/events/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Runs across the festive break including public holidays; closes 15:00, so no night walk.")

add(id="kenridge", name="Kenridge Geskenke Mark", category="Market",
    date_start="2026-11-18", date_end="2026-11-28", date_text="18–28 Nov (closed Sundays)",
    time_text="Mon–Fri 10:00–19:00; Sat 09:00–15:00", venue="NG Kerk Kenridge, 2 Maestricht St", suburb="De Bron / Kenridge, Bellville",
    walk_km=5.03, walk_min=67, entry="R0", free="likely",
    source="https://capemarkets.co.za/markets/kenridge-geskenke-mark/", confidence="confirmed dates; free entry per CapeMarkets only",
    daylight="caution", status="include",
    notes="Small curated church gift market, back after a rebuild year. Weekday 19:00 close = evening risk; use Saturday 21 or 28 Nov.")

add(id="ironmen", name="Iron Men Ou Meul — Friday coffee", category="Meetup / faith",
    date_start="2026-11-20", date_end="2027-01-15", date_text="Every Friday",
    time_text="06:30–07:30", venue="Ou Meul Bakery, Shop G40, Willowbridge Centre", suburb="Tyger Valley, Bellville",
    walk_km=3.82, walk_min=51, entry="R0 to attend (buy own coffee)", free="confirmed",
    source="https://www.meetup.com/living-the-grace-life/events/317425586/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Men's faith-based coffee/social group, small (1–2 RSVPs). The only live Meetup series inside the radius. 51 min each way for a 1-hour coffee — best if combined with the Slow Market.")

add(id="nobs", name="NOBS MCC Road Safety Awareness", category="Community / civic",
    date_start="2026-11-28", date_end="2026-11-28", date_text="Sat 28 Nov (one listing says Sun 29)",
    time_text="09:00–", venue="Cnr Durban Rd & Raglan Rd", suburb="Bellville / Chrismar",
    walk_km=2.30, walk_min=31, entry="R0", free="confirmed",
    source="https://allevents.in/bellville/nobs-mcc-road-safety-awareness-campaign/200030953545033", confidence="unverified (date conflict)",
    daylight="safe", status="include",
    notes="Motorcycle club road-safety picket; spectators welcome. Confirm on NOBS MCC Facebook before walking.")

add(id="bellville_south_story", name="Bellville South Library — Storytelling Thursdays", category="Kids / library",
    date_start="2026-11-19", date_end="2027-01-14", date_text="Every Thursday (Dec/Jan continuation TBC)",
    time_text="14:00–15:00", venue="Bellville South Public Library, Kasselsvlei Rd", suburb="Bellville South",
    walk_km=3.39, walk_min=45, entry="R0", free="likely",
    source="https://www.globgov.com/ZA/Bellville/293007820830961/Bellville-South-Public-Library", confidence="likely",
    daylight="safe", status="include",
    notes="Free after-school storytelling for children. Branch also runs ad-hoc Lego/craft days; check the page.")

add(id="tv_library", name="Tyger Valley Library — Summer Holiday Adventures", category="Kids / library",
    date_start="2026-11-25", date_end="2027-01-06", date_text="25 Nov – 6 Jan; individual sessions TBC",
    time_text="During library hours (Mon–Thu 09:30–17:00; Fri 10:00–16:00; Sat 09:00–12:00)", venue="Tyger Valley Public Library, Lower Level, Tyger Valley Centre", suburb="Bellville Park",
    walk_km=3.48, walk_min=47, entry="R0", free="confirmed (programme); dates TBC",
    source="https://www.capetown.gov.za/family-and-home/see-all-city-facilities/our-service-facilities/libraries/tyger-valley-public-library/", confidence="likely",
    daylight="safe", status="include",
    notes="Ages 6–12: storytimes, crafts, wildlife sessions, Pokémon family game day, water safety, music. RSVP 021 400 3451.")

# ---------------- TIER 3: 60-90 min ----------------
add(id="cfc_play", name="Community Family Church — 'One Starry Night' children's play", category="Faith / family",
    date_start="2026-12-06", date_end="2026-12-06", date_text="Sun 6 Dec",
    time_text="09:30–", venue="Durbanville Primary Hall, 13 Weyers Ave", suburb="Durbanville",
    walk_km=7.76, walk_min=104, entry="R0", free="likely",
    source="https://allevents.in/durbanville/one-starry-night-childrens-church-christmas-play/200031004697311", confidence="likely",
    daylight="safe", status="include",
    notes="Morning service slot; end time not published. Long walk — treat as a half-day outing.")

add(id="cfc_carols", name="Community Family Church — 'Glory in the Highest' carols", category="Faith / carols",
    date_start="2026-12-13", date_end="2026-12-13", date_text="Sun 13 Dec",
    time_text="09:30–11:00", venue="Durbanville Primary Hall, 13 Weyers Ave", suburb="Durbanville",
    walk_km=7.76, walk_min=104, entry="R0", free="confirmed",
    source="https://allevents.in/durbanville/glory-in-the-highest-christmas-carols-service-and-christmas-the-whole-story-wk-4/200030984769446", confidence="confirmed",
    daylight="safe", status="include",
    notes="Carols plus a short Advent message. Daylight, ends 11:00 — walk home before lunch.")

add(id="cfc_xmas", name="Community Family Church — Christmas Day service", category="Faith",
    date_start="2026-12-25", date_end="2026-12-25", date_text="Fri 25 Dec",
    time_text="09:00–10:00", venue="Durbanville Primary Hall, 13 Weyers Ave", suburb="Durbanville",
    walk_km=7.76, walk_min=104, entry="R0", free="confirmed",
    source="https://allevents.in/durbanville/god-with-us-christmas-day-service/200030984769245", confidence="confirmed",
    daylight="safe", status="include",
    notes="Christmas morning; home by mid-morning.")

add(id="ngk_durbanville_xmas", name="NG Kerk Durbanville — Christmas Day service", category="Faith",
    date_start="2026-12-25", date_end="2026-12-25", date_text="Fri 25 Dec",
    time_text="09:00–", venue="NG Kerk Durbanville (Moedergemeente), cnr Kerk & Weyers St", suburb="Durbanville",
    walk_km=7.78, walk_min=104, entry="R0", free="confirmed",
    source="https://dgkerk.co.za/wp-content/uploads/2025/12/2026-Kalender-DIGI.pdf", confidence="confirmed",
    daylight="safe", status="include",
    notes="Official 2026 congregational calendar. Daylight service.")

add(id="durbanville_nr", name="Durbanville Nature Reserve", category="Outdoor / nature",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Daily except 25 Dec",
    time_text="Weekdays 07:30–16:00; Sat/Sun 08:00–16:00", venue="Racecourse Rd", suburb="Durbanville",
    walk_km=7.18, walk_min=96, entry="R0", free="confirmed",
    source="https://www.capetown.gov.za/family-and-home/see-all-city-facilities/our-recreational-facilities/nature-reserves/durbanville-nature-reserve/", confidence="confirmed",
    daylight="safe", status="include",
    notes="6 ha renosterveld/fynbos reserve, wheelchair-friendly paths, picnic sites. No organised walk; 96 min each way makes it a half-day.")

add(id="majik", name="Majik Forest trails", category="Outdoor / walk",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Daily, daylight",
    time_text="Daylight hours", venue="Majik Forest, Van Riebeeck Rd", suburb="Van Riebeeckshof / Durbanville edge",
    walk_km=6.48, walk_min=87, entry="R0", free="confirmed",
    source="https://www.alltrails.com/trail/south-africa/western-cape/majik-forest-walking-trail", confidence="confirmed",
    daylight="safe", status="include",
    notes="Popular walking/running/MTB loop; dog-friendly but leads on shared paths. No organised meetup found.")

add(id="rustenvrede", name="Rust-en-Vrede — IAC ceramics + CUBE + Clay Museum", category="Art / museum",
    date_start="2026-11-16", date_end="2027-01-23", date_text="Until 23 Jan",
    time_text="Mon–Fri 10:00–16:00; Sat 09:00–13:00", venue="Rust-en-Vrede Gallery + Clay Museum, 10 Wellington Rd", suburb="Durbanville",
    walk_km=8.49, walk_min=113, entry="R0", free="confirmed",
    source="https://rust-en-vrede.com/blog/iac-south-african-members-exhibition", confidence="confirmed",
    daylight="safe", status="include",
    notes="Three free things in one building: IAC members' ceramics, CUBE 'Embellished', and the permanent Clay Museum. Saturday closes 13:00, leaving a daylight walk home.")

add(id="durbanville_craft", name="Durbanville Craft Market (40th year)", category="Market",
    date_start="2026-12-05", date_end="2026-12-05", date_text="Sat 5 Dec only (no January market)",
    time_text="09:00–14:00", venue="Durbanville Presbyterian Church, 5 Louw St", suburb="Durbanville",
    walk_km=8.12, walk_min=109, entry="R0", free="confirmed",
    source="https://capemarkets.co.za/markets/durbanville-craft-market/", confidence="confirmed",
    daylight="safe", status="include",
    notes="Strictly handmade, pets welcome, rain can cancel. At the 2-hour edge: leave by 12:30 to be home by ~14:20.")

add(id="village_square", name="Village Square Market", category="Market",
    date_start="2026-11-28", date_end="2027-01-09", date_text="28 Nov; 12 Dec (unconfirmed); 26 Dec (unconfirmed); 9 Jan (unconfirmed)",
    time_text="09:00–15:00", venue="The Village Square, cnr Oxford & Queen St", suburb="Durbanville",
    walk_km=8.61, walk_min=115, entry="R0 (first 90 min parking free)", free="confirmed",
    source="https://capemarkets.co.za/markets/village-square-market", confidence="dates unverified",
    daylight="safe", status="include",
    notes="Local makers and treats. Operator publishes no dated 2026/27 calendar; confirm on Facebook. Right at the 2-hour limit.")

add(id="bonsai", name="Tygerberg Bonsai Club", category="Club / hobby",
    date_start="2026-12-12", date_end="2027-01-09", date_text="12 Dec and 9 Jan (2nd Saturday)",
    time_text="13:00–15:00", venue="Durbanville Public Library", suburb="Durbanville",
    walk_km=8.70, walk_min=116, entry="R0 (no fee published)", free="unverified",
    source="https://www.facebook.com/tygerbergbonsai/", confidence="unverified",
    daylight="safe", status="include",
    notes="Low-key demo/repotting table. Walk at the 2-hour limit; library closes 13:00 on Saturdays, so confirm which hall.")

add(id="durbanville_walk", name="Historic Durbanville walk (self-guided, 17 stops)", category="Walk / heritage",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Any day, daylight",
    time_text="~1.5–2 hours", venue="Start: Rust-en-Vrede, 10 Wellington Rd", suburb="Durbanville",
    walk_km=8.49, walk_min=113, entry="R0", free="confirmed",
    source="https://www.theheritageportal.co.za/article/walking-tour-historic-durbanville", confidence="confirmed",
    daylight="safe", status="include",
    notes="Free PDF brochure: Rust-en-Vrede, King's Court, 1835 cottages, synagogue, NG Kerk. Pair with the gallery so the trip is worth it.")

add(id="parow_library", name="Parow Library holiday programme", category="Kids / library",
    date_start="2026-12-01", date_end="2027-01-15", date_text="Dec/Jan schedule TBC",
    time_text="During library hours", venue="Parow Public Library, cnr McIntyre St & 1st Ave", suburb="Parow",
    walk_km=4.17, walk_min=56, entry="R0", free="likely",
    source="https://www.capetown.gov.za/family-and-home/see-all-city-facilities/our-service-facilities/libraries/parow-public-library/", confidence="dates TBC",
    daylight="safe", status="include",
    notes="Branch states the holiday programme is free and needs no registration. Dates for this cycle not yet posted.")

add(id="proteaville", name="Proteaville Recreation Centre holiday programme", category="Kids / community",
    date_start="2026-12-01", date_end="2027-01-15", date_text="Dec/Jan schedule TBC",
    time_text="Daytime sessions TBC", venue="Proteaville Recreation Centre, Abduragmaan Ave", suburb="Bellville South",
    walk_km=3.94, walk_min=53, entry="R0 entry; some activities may charge", free="likely",
    source="https://www.capetown.gov.za/family-and-home/see-all-city-facilities/our-recreational-facilities/community-centres/proteaville-recreation-centre/", confidence="dates TBC",
    daylight="safe", status="include",
    notes="Sports, board games, arts and crafts, talent shows, movie days. Also hosts the City's free Bellville South Community Music Programme.")

# ---------------- WATCHLIST / UNVERIFIED ----------------
add(id="carols_park", name="Carols in the Park (Friends of Jack Muller Park)", category="Carols",
    date_start="2026-12-01", date_end="2026-12-31", date_text="2026 date not yet published (2025: Sat 6 Dec)",
    time_text="Gates ~18:30; carols ~19:00", venue="Jack Muller Park amphitheatre", suburb="Boston, Bellville",
    walk_km=1.31, walk_min=18, entry="R0", free="likely",
    source="https://novanews.co.za/tygerburger/carols-in-the-park-returns-to-jack-muller/", confidence="unverified",
    daylight="evening", status="watchlist",
    notes="The one big hyper-local event, but it starts at dusk and runs past dark. Only viable with a lift home. Watch TygerBurger Bellville / Friends of Jack Muller Park.")

add(id="carols_square", name="Carols in the Square — One Life Church", category="Carols",
    date_start="2026-12-12", date_end="2026-12-12", date_text="Sat 12 Dec",
    time_text="Time TBC (2025 edition was 19:00–20:00)", venue="The Village Square, cnr Oxford & Queen St", suburb="Durbanville",
    walk_km=8.61, walk_min=115, entry="R0", free="likely",
    source="https://www.instagram.com/p/DRzrzwAiMlG", confidence="unverified",
    daylight="evening", status="watchlist",
    notes="Live carols by One Life Church. If it is another 19:00 start, it is an evening event 115 min from home — do not walk back.")

add(id="bellville_vallei", name="NG Kerk Bellville-Vallei Christmas market (lead)", category="Market",
    date_start="2026-11-27", date_end="2027-01-02", date_text="27 Nov – 2 Jan (UNCONFIRMED)",
    time_text="Daily 09:00–18:00 (UNCONFIRMED)", venue="NG Kerk Bellville-Vallei, 61 Postma St", suburb="Oakdale, Bellville",
    walk_km=1.70, walk_min=23, entry="R0 (assumed)", free="unverified",
    source="https://capemarkets.co.za/ (no 2026 listing)", confidence="unverified",
    daylight="safe", status="watchlist",
    notes="A 2025/26 market ran here 15 Dec–3 Jan. One Facebook post suggests 27 Nov–2 Jan daily, but the connection is not verifiable. If real, it would be the closest big market. Phone Family Market Fun 072 168 1716 or the church.")

add(id="tv_lib_tbc", name="City Library & Recreation Dec/Jan programme (all branches)", category="Kids / library",
    date_start="2026-12-01", date_end="2027-01-15", date_text="Schedule not yet published",
    time_text="TBC", venue="Bellville, Bellville South, Parow, Goodwood, Durbanville, Brackenfell branches", suburb="Northern Suburbs",
    walk_km=0.76, walk_min=10, entry="R0 (some activities small fee)", free="likely",
    source="https://www.capetown.gov.za/city-connect/activities-and-programmes/sport-and-recreation/holiday-programmes/", confidence="dates TBC",
    daylight="safe", status="watchlist",
    notes="City still hosts the June/July 2026 PDF. The summer edition usually appears late Nov/early Dec. Re-check in the last week of November.")

add(id="silent_book", name="Bellville Library Silent Book Club", category="Club / books",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Monthly; Dec/Jan date TBC",
    time_text="10:00–11:00", venue="Bellville Public Library", suburb="Bellville",
    walk_km=0.76, walk_min=10, entry="R0", free="likely",
    source="https://www.facebook.com/Bellvillelibrary/", confidence="unverified",
    daylight="safe", status="watchlist",
    notes="Bring a book, read quietly for an hour. Ran Apr–Oct 2026 but no Nov/Dec/Jan date posted yet.")

add(id="durb_lib_booksale", name="Friends of Durbanville Library book sale", category="Books / fundraiser",
    date_start="2026-11-28", date_end="2026-11-28", date_text="Monthly Saturday; Nov/Dec date TBC",
    time_text="Morning", venue="Durbanville Public Library hall", suburb="Durbanville",
    walk_km=8.70, walk_min=116, entry="R0 entry (books priced)", free="likely",
    source="https://www.facebook.com/100064680850107/", confidence="unverified",
    daylight="safe", status="watchlist",
    notes="Monthly pattern confirmed by an Oct 2026 post, but no Nov/Dec/Jan date. 26 Dec (Boxing Day) almost certainly skipped.")

add(id="df_showcase", name="DF Akademie drama showcase", category="School / performance",
    date_start="2026-11-27", date_end="2026-11-27", date_text="Fri 27 Nov",
    time_text="Time not published", venue="DF Akademie (formerly Hoërskool DF Malan), Frans Conradie Dr", suburb="Boston, Bellville",
    walk_km=1.00, walk_min=13, entry="Not stated", free="unverified",
    source="https://www.dfakademie.com/df-kalender/", confidence="unverified",
    daylight="caution", status="watchlist",
    notes="Date is on the school's official 2026 calendar, but public access, start time and cost are unpublished. Phone 021 948 8781 before walking.")

add(id="durb_brick", name="Durbanville Library Brick Club", category="Kids / library",
    date_start="2026-11-28", date_end="2027-01-09", date_text="Roughly every 4 weeks; Dec/Jan date TBC",
    time_text="TBC", venue="Durbanville Public Library activity room", suburb="Durbanville",
    walk_km=8.53, walk_min=114, entry="R0 (pre-registration)", free="likely",
    source="https://www.govserv.org/ZA/Durbanville/620566344800035/Durbanville-Library", confidence="unverified",
    daylight="safe", status="watchlist",
    notes="Free LEGO/Duplo session, volunteer-run. At the 2-hour limit; register via the Google Form on the branch page.")

add(id="janu_worry", name="Janu-worry Market (just after the window)", category="Market",
    date_start="2027-01-30", date_end="2027-02-06", date_text="30 Jan – 6 Feb 2027 (outside the 16 Jan cutoff)",
    time_text="TBC", venue="NG Kerk Bellville-Vallei, 61 Postma St", suburb="Oakdale, Bellville",
    walk_km=1.70, walk_min=23, entry="R0 (assumed)", free="likely",
    source="https://capemarkets.co.za/ (listing)", confidence="unverified",
    daylight="safe", status="watchlist",
    notes="Closest big-market lead for after this window: 23 min walk. Confirm dates on CapeMarkets/Facebook before going.")

# ---------------- EXCLUDED ----------------
add(id="ilovecy", name="I ❤️ CY Park Festival", category="Music festival",
    date_start="2026-12-06", date_end="2026-12-06", date_text="Sun 6 Dec",
    time_text="13:00–19:00", venue="Jack Muller Park", suburb="Boston, Bellville",
    walk_km=1.31, walk_min=18, entry="R175 early bird / R250 standard / R950 VIP", free="paid",
    source="https://www.quicket.co.za/events/299744-i-love-cy-park-festival-2026/", confidence="confirmed",
    daylight="evening", status="exclude",
    notes="Paid, and ends at 19:00 — double exclusion. Quicket's 'FREE' tag is for under-6s only.")

add(id="carols_valley", name="Carols in the Valley", category="Carols",
    date_start="2026-12-12", date_end="2026-12-12", date_text="Sat 12 Dec",
    time_text="14:00 and 17:00", venue="Protea Valley Church, 47 Van Riebeeckshof Rd", suburb="Bellville",
    walk_km=6.48, walk_min=86, entry="R125–R150; family R475", free="paid",
    source="https://www.quicket.co.za/events/390680-carols-in-the-valley/", confidence="confirmed",
    daylight="caution", status="exclude",
    notes="Paid. The 14:00 show would otherwise be walkable, but the ticket price fails the brief.")

add(id="capegate", name="CapeGate Festive Market", category="Market",
    date_start="2026-11-27", date_end="2026-12-24", date_text="27 Nov – 24 Dec",
    time_text="Mall hours (approx. 09:00–19:00)", venue="CapeGate Shopping Centre", suburb="Brackenfell",
    walk_km=9.68, walk_min=129, entry="R0", free="confirmed",
    source="https://capemarkets.co.za/markets/capegate-festive-market/", confidence="confirmed",
    daylight="caution", status="exclude",
    notes="Free and tempting, but 129 min one way — over the 2-hour cap. Also an evening mall close. A fast walker might do it in ~2h05; not recommended.")

add(id="edgemead", name="Edgemead Christmas Market", category="Market",
    date_start="2026-12-05", date_end="2026-12-24", date_text="5–24 Dec",
    time_text="10:00–20:00", venue="Edgemead Community Hall", suburb="Edgemead",
    walk_km=10.73, walk_min=143, entry="R0", free="confirmed",
    source="https://capemarkets.co.za/markets/edgemead-christmas-market", confidence="confirmed",
    daylight="evening", status="exclude",
    notes="450 exhibitors, free, but 143 min one way and open to 20:00. Out on distance and night.")

add(id="allstar", name="All Star Christmas Market", category="Market",
    date_start="2026-12-11", date_end="2026-12-23", date_text="11–23 Dec",
    time_text="Mon–Sat 09:00–19:00; Sun 09:00–17:00", venue="Meridian School, 6 Campus Way, Pinehurst", suburb="Durbanville",
    walk_km=13.08, walk_min=175, entry="R0", free="confirmed",
    source="https://capemarkets.co.za/markets/all-star-christmas-market/", confidence="confirmed",
    daylight="caution", status="exclude",
    notes="Free, 160+ crafters, but 175 min one way. Out on distance.")

add(id="durb_night", name="Durbanville Charity Night Market", category="Market",
    date_start="2026-12-04", date_end="2026-12-04", date_text="Fri 4 Dec",
    time_text="~17:00–21:00", venue="Durbanville Presbyterian Church, 5 Louw St", suburb="Durbanville",
    walk_km=8.12, walk_min=109, entry="R0", free="confirmed",
    source="https://www.ruslamere.co.za/durbanville-charity-night-market", confidence="confirmed",
    daylight="evening", status="exclude",
    notes="Free entry, but ends ~21:00 and is 109 min from home. Do not walk back.")

add(id="ngk_kersklanke", name="NG Kerk Durbanville — Kersklanke en Piekniek", category="Carols",
    date_start="2026-11-29", date_end="2026-11-29", date_text="Sun 29 Nov",
    time_text="18:30–", venue="NG Kerk Durbanville, cnr Kerk & Weyers St", suburb="Durbanville",
    walk_km=7.78, walk_min=104, entry="R0", free="confirmed",
    source="https://dgkerk.co.za/wp-content/uploads/2025/12/2026-Kalender-DIGI.pdf", confidence="confirmed",
    daylight="evening", status="exclude",
    notes="Free, but starts 18:30 and is 104 min from home — walk home in the dark. Only with a lift.")

add(id="meerendal", name="Festival of Lights at Meerendal", category="Festival",
    date_start="2026-12-04", date_end="2027-01-03", date_text="4 Dec – 3 Jan",
    time_text="19:00–23:00", venue="Meerendal Wine Estate, Vissershok Rd", suburb="Durbanville",
    walk_km=None, walk_min=None, entry="From R150 (family R400)", free="paid",
    source="https://whatsonincapetown.com/festive-season-events-in-cape-town", confidence="confirmed",
    daylight="evening", status="exclude",
    notes="Paid and evening, and the estate is well outside the walk radius.")

add(id="tygerberg_nr", name="Tygerberg Nature Reserve", category="Outdoor / nature",
    date_start="2026-11-17", date_end="2027-01-16", date_text="Daily",
    time_text="07:30–18:00 weekdays; 07:30–19:00 weekends", venue="Totius St", suburb="Welgemoed",
    walk_km=5.90, walk_min=79, entry="R40 adult / R20 child-student-senior", free="paid",
    source="https://www.capetown.gov.za/family-and-home/see-all-city-facilities/our-recreational-facilities/nature-reserves/tygerberg-nature-reserve/", confidence="confirmed",
    daylight="safe", status="exclude",
    notes="Walkable (79 min to the Meybohm Rd gate) but no longer free. The free alternative is Durbanville Nature Reserve or Majik Forest.")

with open("/mey/abyss/meetups/events.json", "w") as f:
    json.dump(E, f, indent=2, ensure_ascii=False)

cols = ["id","name","category","date_text","time_text","venue","suburb","walk_km","walk_min","entry","free","source","confidence","daylight","status","notes"]
with open("/mey/abyss/meetups/events.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
    w.writeheader()
    for e in E:
        w.writerow(e)

inc = [e for e in E if e["status"] == "include"]
print(f"total={len(E)} include={len(inc)} watchlist={sum(1 for e in E if e['status']=='watchlist')} exclude={sum(1 for e in E if e['status']=='exclude')}")
for e in inc:
    print(f"{e['walk_min']:>4} min  {e['name']}")
