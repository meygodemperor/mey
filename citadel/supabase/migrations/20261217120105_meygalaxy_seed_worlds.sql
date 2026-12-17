-- MeyGalaxy catalogue seed: target-world dossiers, pre-seeded snapshot.
-- Source: NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api), fetched 2026-12-17 by scripts/fetch-dossiers.mjs
-- (kept in the builder drawer; snapshot JSON recorded shapes verbatim).
-- Audit note: api.le-systeme-solaire.net was probed first on 2026-12-17 and
-- returned HTTP 401 "API key is missing" (key-required), so it was NOT used;
-- every value below is JPL SBDB phys_par/orbit verbatim, labelled per row
-- with source + fetched date. Hygiea density is NULL in SBDB — kept NULL,
-- never invented. Idempotent: on conflict (slug) do nothing.

insert into public.meygalaxy_worlds (
  id, slug, name, kind, designation, class, diameter_km, density_g_cm3,
  abs_mag_h, albedo, rotation_h, orbit_period_d, semimajor_au, eccentricity,
  inclination_deg, source, source_fetched_on, source_ref, owner_id, notes
) values
  ('9a7a0001-7101-4000-8000-000000000001', 'ceres', 'Ceres', 'catalogue', '1', 'Main-belt Asteroid',
   939.4, 2.162, 3.34, 0.09,
   9.07417, 1680, 2.77, 0.0797,
   10.6, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Nature vol. 537, pp515-517 (22 September 2016)', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0002-7101-4000-8000-000000000002', 'pallas', 'Pallas', 'catalogue', '2', 'Main-belt Asteroid',
   513, 2.89, 4.12, 0.155,
   7.8132214, 1680, 2.77, 0.231,
   34.9, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Marsset et al., Nature Astronomy 4, 569-576 (2020)', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0003-7101-4000-8000-000000000003', 'vesta', 'Vesta', 'catalogue', '4', 'Main-belt Asteroid',
   522.77, 3.46, 3.25, 0.4228,
   5.3421276322, 1330, 2.36, 0.0902,
   7.14, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Park, R.S. et al. 2025, Nat Astron, DOI: 10.1038/s41550-025-02533-7', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0004-7101-4000-8000-000000000004', 'hygiea', 'Hygiea', 'catalogue', '10', 'Main-belt Asteroid',
   407.12, NULL, 5.65, 0.0717,
   13.828, 2040, 3.15, 0.107,
   3.83, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'IRAS-A-FPA-3-RDR-IMPS-V6.0', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0005-7101-4000-8000-000000000005', 'psyche', 'Psyche', 'catalogue', '16', 'Main-belt Asteroid',
   222, 4.172, 6.2, 0.1203,
   4.196, 1830, 2.93, 0.135,
   3.1, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Shepard et al. (2021), The Planetary Science Journal 2, 125', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0006-7101-4000-8000-000000000006', 'eros', 'Eros', 'catalogue', '433', 'Amor',
   16.84, 2.67, 10.4, 0.25,
   5.27, 643, 1.46, 0.223,
   10.8, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Yeomans et al. (2000) Science v.289,pp.2085-2088', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0007-7101-4000-8000-000000000007', 'itokawa', 'Itokawa', 'catalogue', '25143', 'Apollo',
   0.33, 1.9, 19.26, NULL,
   12.132, 556, 1.32, 0.28,
   1.62, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Science 312:1330-1334', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0008-7101-4000-8000-000000000008', 'bennu', 'Bennu', 'catalogue', '101955', 'Apollo',
   0.48444, 1.194, 20.21, 0.044,
   4.296061, 437, 1.13, 0.204,
   6.03, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Daly, M.G., et al., Sci. Adv. 6, eabd3649 (2020)', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.'),
  ('9a7a0009-7101-4000-8000-000000000009', 'ryugu', 'Ryugu', 'catalogue', '162173', 'Apollo',
   0.896, 1.19, 19.55, 0.045,
   7.63262, 475, 1.19, 0.191,
   5.87, 'NASA JPL Small-Body Database API (ssd-api.jpl.nasa.gov/sbdb.api)', DATE '2026-12-17', 'Watanabe, S.; Hirabayashi, M.; Hirata, N.; Hirata, Na.; et al. (2019) Science 364, 267-272.', NULL,
   'Catalogue snapshot row — diameter/density/orbit verbatim from JPL SBDB phys_par + orbit elements.')
on conflict (slug) do nothing;
