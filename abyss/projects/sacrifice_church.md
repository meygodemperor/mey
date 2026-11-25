# Christian churches within 1 hour's walk of 1 Nagenoeg, Boston, Bellville

Origin: 1 Nagenoeg, Boston, Bellville, Cape Town (Nagenoeg, Boston, Ward 2, Bellville)
Origin coords (owner GPS pin, Nov 2026): `-33.898150112862254, 18.62573865402092`
NOTE: first survey used the OSM "Nagenoeg" area centroid `-33.8982430, 18.6256831`
— the true pin is ~11m away, so all distances below stand as printed. OSM has
no Nagenoeg street geometry (it reverse-geocodes to Weltevreden Street).
Date compiled: 2026-11-19
File: `abyss/projects/sacrifice_church.md`

> You asked for every single one, ordered closest-first. This is a best-effort exhaustive list, not a guarantee of 100% completeness — see Methodology.

## 1. Walk radius for 1 hour

Average adult walking speed on flat paved road: ~5 km/h.
Slow / uphill / with stops: ~4 km/h.

- Standard 1-hour radius: **5.0 km straight-line** (5000 m)
- Conservative 1-hour radius: **4.0 km straight-line** (4000 m)
- Walk-time math used below: `minutes @5km/h = dist_m * 0.012`, `minutes @4km/h = dist_m * 0.015`
- Real road walk is ~1.2–1.4x straight-line distance. A church at 4000 m straight is ~4800–5600 m on foot = 58–67 min @5km/h. Treat 4.0–5.0 km entries as borderline.

## 2. Methodology (map API + directories)

Overpass API (`overpass-api.de`) was at capacity (HTTP 502), so I used the OpenStreetMap map API that was reachable:

1. **Nominatim geocode** for origin: `1 Nagenoeg Boston Bellville` → `-33.8982430, 18.6256831`
2. **Nominatim bounded box harvest** (`viewbox 18.57,-33.853,18.681,-33.943 + bounded=1`, = ~5 km box around origin) with queries: `church`, `NG Kerk`, `Methodist Church`, `Baptist`, `Catholic Church`, `Apostolic Church`, `Anglican Church`, `Presbyterian Church`, `Moravian Church`, `Lutheran Church`, `Reformed Church`, `Pentecostal Church`, `Full Gospel`, `Congregational Church`, `Evangelical Church`, `Adventist`, `Kingdom Hall`, `Latter-day Saints`, `Dutch Reformed` + `extratags=1`
3. **Haversine distance** from origin to each result, filtered to `<=5000 m`, Christian only (`religion=christian`). Muslim/Hindu places of worship returned by `q=church` were excluded.
4. **Directory cross-check** (Google Maps listings, JoinMyChurch, OriginSA, ChurchesNearMe, church websites, area profile) for Boston/Bellville churches missing from OSM. OSM in Bellville is incomplete — e.g. `Baptist` returned 0 OSM results, yet Bellville Baptist at 24 5th Ave exists. Those were geocoded street-by-street via Nominatim where possible, otherwise marked `address-estimate`.
5. Sorted everything by straight-line distance ascending.

Counts:
- OSM Christian places of worship ≤5000 m found in box: ~45 distinct sites (after dedupe)
- Directory-only Boston/Bellville churches ≤~5 km added: ~25
- Borderline 5000–5450 m noted separately, not counted in core 1-hour set

Always phone / check website before visiting — service times move, and Christ Embassy Bellville was reported in 2022 as no longer at 9 Adam Tas.

## 3. Full list — closest walk first

`Dist` = straight-line from 1 Nagenoeg. `Walk ~` = straight-line time @5km/h; add ~20–40% for real streets.

| # | Church | Address | Denomination | Dist | Walk ~5km/h | Walk ~4km/h | Source |
|---|---|---|---|---|---|---|---|
| 1 | Bellville Presbyterian Church | 18 Rhos St / Lingen St, Boston, 7530 | Uniting Presbyterian (UPCSA) | 120 m | 1 min | 2 min | OSM + directory |
| 2 | Bellville Methodist Church (Boston Society) | 3 Krige St, Boston, 7530 | Methodist Church of Southern Africa | ~130 m | 2 min | 2 min | directory + street geocode |
| 3 | Ethiopian Orthodox Church | Synagogue St, Boston, Bellville | Ethiopian Orthodox | ~210 m | 3 min | 3 min | OSM |
| 4 | Our Lady of Fatima Catholic Church | Cnr Rhos & Welgemeend St, Boston/Eikenbosch, 7530 | Roman Catholic | 247 m | 3 min | 4 min | OSM + directory |
| 5 | NG Kerk Bellville-Wes + Kerksaal | 10 8th Ave, Boston, 7530 | Nederduitse Gereformeerde Kerk (Dutch Reformed) | 363–379 m | 4–5 min | 5–6 min | OSM + ngbellvillewes.co.za |
| 6 | NG Kerk Bellville (Moedergemeente) | 6 Pastorie St / Hugenoot St, Bellville Central | Nederduitse Gereformeerde Kerk | ~426–438 m | 5 min | 6 min | OSM + directory |
| 7 | Church of the Transfiguration (Anglican) | 1 Sydney St, Oakdale/Boston, 7530 | Anglican Church of Southern Africa | 465–566 m | 6–7 min | 7–8 min | OSM |
| 8 | Bellville Baptist Church | 24 5th Ave (listed as 20 5th Ave / De La Haye Ave), Boston, 7530 | Baptist | ~769 m | 9 min | 12 min | directory + street geocode |
| 9 | Kingdom Hall of Jehovah's Witnesses (Bellville) | 8 Duminy St, Bellville West A | Jehovah's Witnesses | 1077 m | 13 min | 16 min | OSM |
| 10 | Vredelust NG Kerk | 87 13th Ave, Boston, 7530 (hall: 54 Boston St) | Nederduitse Gereformeerde Kerk | ~1188–1198 m | 14 min | 18 min | OSM + directory |
| 11 | Shofar Boston | 5 D J Wood St, Bellville Business Park West, 7530 | Shofar (charismatic/evangelical) | ~1200 m | 14 min | 18 min | directory/Google |
| 12 | Bellville Church of the Cross / Kreuzkirche Bellville | 33 Middle/Middel St, Bellville, 7530 | Lutheran Church of SA / German Lutheran | ~1200 m | 14 min | 18 min | directory |
| 13 | Bellville Riebeeck NG Kerk | 2 North St, Bellville, 7530 | Nederduitse Gereformeerde Kerk | ~1300 m est | 16 min | 20 min | directory (street geocode fallback was wrong – address authoritative) |
| 14 | Bellville North NG Kerk | 69 Meath Rd, Bellville, 7530 | Nederduitse Gereformeerde Kerk | ~1400 m est | 17 min | 21 min | directory (no OSM geocode) |
| 15 | Bellville Gereformeerde Kerk | 6 Broadway St, Bellville, 7530 | Gereformeerde Kerke in SA | ~1423 m | 17 min | 21 min | directory + street geocode |
| 16 | AGS Bellville / Bellville Apostolic Faith Mission | Cnr Dirkie Uys & Retief St, Bellville, 7530 | AFM-AGS (Pentecostal) | ~1500 m est | 18 min | 23 min | directory (agsbellville.com) |
| 17 | Christ Embassy Bellville | 9 Adam Tas / Belrail Rd, Bellville, 7530 – NOTE: 2022 review says no longer meeting here | Charismatic/Pentecostal | ~1500 m est | 18 min | 23 min | directory/Google – verify |
| 18 | Congregational Church Bellville | 7 Eendrag St (OSM: Eendrag St), Bellville South, 7530 | United Congregational (UCCSA) | 1688 m | 20 min | 25 min | OSM + directory |
| 19 | Bellville Seventh-day Adventist Church | 11 Eendrag St, Bellville South, 7530 | Seventh-day Adventist | 1701 m | 20 min | 26 min | OSM + directory |
| 20 | Christian Family Church Bellville | 44 Mabel St, Bellville | Independent/charismatic | ~1700 m est | 20 min | 26 min | directory |
| 21 | Faith Tabernacle / Full Gospel Church of God Bellville | 66 Mabel St, Oakdale, 7530 | Full Gospel Church of God | ~1800 m est | 22 min | 27 min | directory/Google |
| 22 | Hebron Assembly | Bellville East area (OSM point) | Protestant | 1824 m | 22 min | 27 min | OSM |
| 23 | Bellville Community Church / Harvest City Church Bellville | Durban Rd, Bellville | Community / Charismatic | ~1900 m est | 23 min | 29 min | directory |
| 24 | Beacon of Hope Full Gospel Church | Eendrag St, Bellville South | Full Gospel | 1944 m | 23 min | 29 min | OSM |
| 25 | Holy Family Catholic Church | 18 Eendrag St, Bellville South, 7536 | Roman Catholic | ~2000 m est | 24 min | 30 min | directory (sister parish to Fatima) |
| 26 | Lewende Woord Parow / Bellville (Full Gospel) | Cnr Barnard & Mabel St, Bellville + 127 Fairfield St N, Parow | Volle Evangelie (Full Gospel) | ~2000 m est | 24 min | 30 min | directory |
| 27 | The Church of Jesus Christ of Latter-day Saints (Bellville) | Kiaat Cres, Bellville, 7531 | Latter-day Saints (Mormon) | 2072–2111 m | 25 min | 31–32 min | OSM |
| 28 | Moravian Church Bellville South (Inspan St) | Inspan St, Bellville South | Moravian | ~2084 m | 25 min | 31 min | OSM |
| 29 | Nederduitse Gereformeerde Sendingkerk Bellville-Oos / Bellville East NG Kerk | Cnr Constable & Park St / Constable St, Bellville | Nederduitse Gereformeerde Kerk | 2121 m | 25 min | 32 min | OSM + directory |
| 30 | Logos Christian Church | 3 Hebron Rd, Bellville | Independent | ~2200 m est | 26 min | 33 min | directory |
| 31 | Good Hope Christian Centre | Cnr Vlei & De Lange Rds, Bellville | Charismatic | ~2200 m est | 26 min | 33 min | directory |
| 32 | Bellville East Gereformeerde Kerk | Cnr Cherry & Redwood St / 4 Cherry St, Bellville East | Gereformeerde Kerke in SA | ~2400 m est | 29 min | 36 min | directory |
| 33 | Encounter Church Cape Town (Tygervalley) | 1st Floor Victorian Towers, Cnr Palm St & Durban Rd, Tygervalley, Bellville | Charismatic/Pentecostal | ~2500 m est | 30 min | 38 min | directory |
| 34 | St John's Anglican (Bellville South site) | Industry/Industrie St/Rd, Bellville South | Anglican | ~2500 m est | 30 min | 38 min | directory + OSM parish |
| 35 | Bellville-Vallei NG Kerk | Cnr Postma & St Andrews Rd, Bellville | Nederduitse Gereformeerde Kerk | ~2500 m est | 30 min | 38 min | directory |
| 36 | New Apostolic Church Bellville South | 5 Durham Rd, Bellville South | New Apostolic | ~2600 m est | 31 min | 39 min | directory/Google |
| 37 | Old Apostolic Church Bellville | 28 Hercules Rd, Bellville South | Old Apostolic | ~2700 m est | 32 min | 41 min | directory/Google |
| 38 | Bellville South Methodist Church | 33 School St, Bellville South, 7530 | Methodist | ~2700 m est | 32 min | 41 min | directory |
| 39 | The Redeemed Christian Church of God (Bellville/Parow side) | Briardene St | Pentecostal (RCCG) | ~2772 m | 33 min | 42 min | OSM |
| 40 | La Belle NG Kerk | 16 Brunhilde St, Bellville | Nederduitse Gereformeerde Kerk | ~2800 m est | 34 min | 42 min | directory |
| 41 | Bellville South Christelike Gereformeerde Kerk | Cnr Osborne & Mimosa St, Bellville South | Christelike Gereformeerde Kerk | ~2800 m est | 34 min | 42 min | directory |
| 42 | Mater Dei Catholic Church (Parow Valley) | Parow Valley (OSM point) | Roman Catholic | ~2839 m | 34 min | 43 min | OSM |
| 43 | Old Apostolic Church of Africa – Ravensmead Central | Stroebel St, Ravensmead | Old Apostolic | 2954 m | 35 min | 44 min | OSM |
| 44 | Bellville Moravian Church | Cnr Modderdam & Industry Rd, Bellville, 7530 | Moravian | ~3000 m est | 36 min | 45 min | directory |
| 45 | Moravian Church – Herrnhut (Eden Cres) | Eden Cres | Moravian | 3115 m | 37 min | 47 min | OSM |
| 46 | Bellville-Uitsig NG Kerk | 17 Mountain View Dr / Greenway Dr, Ridgeworth, 7530 | Nederduitse Gereformeerde Kerk | ~3170 m | 38 min | 48 min | OSM + directory |
| 47 | Reformed Old Apostolic Church Bellville | 71 William Taylor Ave, Bellville South Ext 13 | Reformed Old Apostolic | ~3200 m est | 38 min | 48 min | directory/Google |
| 48 | De La Bat NG Kerk | 29 Herta Louw St, Bellville | Nederduitse Gereformeerde Kerk | 3224 m | 39 min | 48 min | directory + geocode |
| 49 | Uniting Reformed Church Moria | Stroebel St | Uniting Reformed / Dutch Reformed | 3361 m | 40 min | 50 min | OSM |
| 50 | Bellville Free Reformed Church | Cnr Stellenberg & Frans Conradie Dr, Bellville | Vrye Gereformeerde Kerke (Free Reformed) | ~3400 m est | 41 min | 51 min | directory |
| 51 | Independent Dutch Mission Church | Florida St | Reformed | ~3514 m | 42 min | 53 min | OSM |
| 52 | African Methodist Episcopal Church | De la Rey St | Methodist (AME) | 3558 m | 43 min | 53 min | OSM |
| 53 | Grace of God International Church | (OSM point, Parow side) | Independent/Pentecostal | ~3571 m | 43 min | 54 min | OSM |
| 54 | Old Apostolic Church of Africa (1st Ave, Cravenby) | 1st Ave, Cravenby | Old Apostolic | 3602 m | 43 min | 54 min | OSM |
| 55 | Alpha Pinkster Protestante Sendingkerk | Napier St | Pentecostal (Pinkster Protestant) | ~3620 m | 43 min | 54 min | OSM |
| 56 | New Apostolic Church Southern Africa (Douglas Cres) | 49 Douglas Cres, Ravensmead | New Apostolic | 3646 m | 44 min | 55 min | OSM |
| 57 | Old Apostolic Church of Africa (De Bron Ave) | De Bron Ave, Kenridge | Old Apostolic | 3795 m | 46 min | 57 min | OSM |
| 58 | NG Kerk La Rochelle | Meerlust St / Cnr Hadley & Meerlust, Bellair | Nederduitse Gereformeerde Kerk | 3818 m | 46 min | 57 min | OSM + directory |
| 59 | Wesley Chapel Methodist Church | Christiaans St, Cravenby/Ravensmead | Methodist | 3872 m | 46 min | 58 min | OSM |
| 60 | Moravian Church (Christiaans St, Cravenby) | Christiaans St, Cravenby | Moravian | 3903 m | 47 min | 59 min | OSM |
| 61 | The Father's House Christian Fellowship / Fellowship church | 9 Bellbusk Cres / Bellbusk Cres, Bellville | Independent | ~3960 m | 48 min | 59 min | OSM + directory (same area – likely same fellowship) |
| 62 | Emmanuel Pinkster Sending Gemeentes | 26 2nd Ave, Cravenby/Ravensmead | Pentecostal | 4060 m | 49 min | 61 min | OSM |
| 63 | Old Apostolic Church of Africa (10th Ave, Cravenby) | 10th Ave, Cravenby | Old Apostolic | 4189 m | 50 min | 63 min | OSM |
| 64 | Kenridge NG Kerk | Maastrichtstr 2, De Bron, Bellville | Nederduitse Gereformeerde Kerk | ~4200 m est | 50 min | 63 min | directory |
| 65 | Die Sending vir Christus Kerk | 14th Ave | Protestant | ~4251 m | 51 min | 64 min | OSM |
| 66 | NG Kerk Stellenberg | Cnr Mountain View & Edelweiss, Eversdal/Stellenberg | Nederduitse Gereformeerde Kerk | 4276 m | 51 min | 64 min | OSM + directory |
| 67 | Independent Congregational Church | Kirkwood Rd, Uitsig | Congregational | 4321 m | 52 min | 65 min | OSM |
| 68 | New Apostolic Church Southern Africa (11th Ave, Cravenby) | 11th Ave, Cravenby | New Apostolic | 4371 m | 52 min | 66 min | OSM |
| 69 | Protea Valley Church | 47 Van Riebeeckshof Rd, Protea Valley, 7530 | Uniting Presbyterian (UPCSA) / evangelical | ~4600 m | 55 min | 69 min | OSM + proteavalleychurch.org |
| 70 | Reformed Church in Africa | Lotus St, Cravenby | Reformed | 4605 m | 55 min | 69 min | OSM |
| 71 | Old Apostolic Church of Africa (Malva Rd, Eureka) | Malva Rd, Eureka | Old Apostolic | 4633 m | 56 min | 69 min | OSM |
| 72 | Apostolic Faith Mission – Uitsig | Uitsig Ave, Uitsig | AFM-AGS (Pentecostal) | 4681 m | 56 min | 70 min | OSM |
| 73 | Immaculate Conception Catholic Church (Goodwood) | 10 Wicht St, Richmond, Goodwood/Parow | Roman Catholic | 4728 m | 57 min | 71 min | OSM |
| 74 | Bellville Church of Christ | Cnr Chantecler & Edmond Rostand Ave / 2 Edmond Rostand Ave, Bellville, 7550 | Church of Christ | ~4800 m est | 58 min | 72 min | directory (OSM point at 2 Edmond Rostand is ~5400 m straight – use directory address as ~4.8 km, borderline) |
| 75 | Verenigende Gereformeerde Kerk – Uitsig | Vinca Way, Uitsig | Uniting Reformed | 4856 m | 58 min | 73 min | OSM |
| 76 | Apostolic Church – Apostle Unity | Uitsig Ave, Uitsig | Apostolic | 4909 m | 59 min | 74 min | OSM |
| 77 | New Apostolic Church – Uitsig | Clivia Rd, Uitsig | New Apostolic | 4963 m | 60 min | 74 min | OSM |

### Borderline: just over 1 hour (5000–5450 m straight – ~60–66 min @5km/h, include if you walk fast)

| Church | Address | Denomination | Dist | Source |
|---|---|---|---|---|
| Uniting Reformed Church (Sarepta) | Cornelissen Cres, Sarepta | Uniting Reformed | 5132 m | OSM |
| Old Apostolic Church of Africa (39th Ave, Eureka) | 39th Ave, Eureka | Old Apostolic | 5177 m | OSM |
| New Apostolic Church – Eureka | St Dominic St, Eureka | New Apostolic | 5231 m | OSM |
| Saint Andrews Anglican Church | Plato Rd, Eureka | Anglican | 5360 m | OSM |
| Calvary Baptist Mission | Eureka St, Eureka | Baptist | ~5406 m | OSM |
| Emmanuel Church (REACH) | Patou Rd, Bellville East | REACH South Africa (Anglican) | ~5403 m | OSM |

### Unverified / no fixed address found (reported in Bellville, likely within 5 km — verify locally)

- Serious Christian Church – Bellville (Facebook only, no street address found)
- Gospel Mission Family Tabernacle Church – listed in Boston area profile, no street address found
- Shofar Christian Church Tygerberg – meets at De Tyger Primary / Tygerberg Sports Centre, Parow (~3–4 km) – part-time venue, not a full-time church building, so missing from OSM
- Old Apostolic Church of Africa – Bellville South Ext 13 (OSM point, no street number)

## 4. What this excludes

- Mosques, Hindu temples, Kingdom Halls are included above only where Christian (`religion=christian` in OSM). Muslim/Hindu sites returned by the `q=church` box search were removed.
- House churches, cell groups, school-hall plants with no OSM entry and no directory listing will be missing. Bellville has many.
- Parow Central, Goodwood Central, Durbanville Central, Brackenfell and Kuils River centres are mostly >5 km straight and excluded, except where OSM showed a site ≤5000 m (e.g. Mater Dei Parow Valley, Immaculate Conception Goodwood).

## 5. Reproduce

Origin geocode:
`https://nominatim.openstreetmap.org/search?q=1%20Nagenoeg%20Boston%20Bellville%20Cape%20Town&format=json&limit=5`

Box harvest example:
`https://nominatim.openstreetmap.org/search?q=church&format=json&limit=50&viewbox=18.5700%2C-33.8530%2C18.6810%2C-33.9430&bounded=1&extratags=1`

Distance: haversine(`-33.8982430,18.6256831`, church lat/lon). Overpass `around:5000` query was attempted but the public server was at capacity (502).
