import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrailFilter } from '../src/services/trail.service.js';
import { normaliseCoordinates, toGeoPoint } from '../src/utils/geo.js';
import { makeSlug, uniqueSlug } from '../src/utils/slug.js';
import { createTrailSchema, trailQuerySchema } from '../src/validators/trail.validators.js';
import { changePasswordSchema, registerSchema } from '../src/validators/auth.validators.js';
import { reportSchema } from '../src/validators/report.validators.js';
import { buildGpx } from '../src/services/gpx.service.js';
import {
  buildForecastUrl,
  clearWeatherCache,
  describeWeatherCode,
  getForecast,
  parseForecast,
} from '../src/services/weather.service.js';
import { normaliseElevationProfile, normaliseWaypoints } from '../src/services/trail.service.js';
import {
  EMERGENCY_CONTACTS,
  buildTrailChecklist,
  checklistProgress,
  formatElapsed,
  guidePlaceChecklistLabel,
  haversineKm,
  projectOntoRoute,
  relativeTime,
} from '@trail-atlas/shared';
import { startTrekSchema, updateTrekSchema } from '../src/validators/trek.validators.js';

test('buildTrailFilter translates query filters', () => {
  const filter = buildTrailFilter({
    difficulty: 'hard',
    region: 'Khumbu',
    minDistance: 10,
    maxDistance: 50,
    maxDuration: 600,
    tag: 'sunrise',
    search: 'everest (base)',
  });

  assert.equal(filter.published, true);
  assert.equal(filter.difficulty, 'hard');
  assert.match(filter.region.source, /Khumbu/i);
  assert.deepEqual(filter.distanceKm, { $gte: 10, $lte: 50 });
  assert.deepEqual(filter.estimatedDurationMinutes, { $lte: 600 });
  assert.equal(filter.tags.source, '^sunrise$');
  assert.equal(filter.tags.flags, 'i');
  assert.equal(filter.$or.length, 6);
  assert.ok(filter.$or[0].name instanceof RegExp);
});

test('normaliseCoordinates drops invalid points', () => {
  const points = normaliseCoordinates([
    { latitude: 27.7, longitude: 85.3, elevation: '1400' },
    { latitude: 200, longitude: 85.3 },
    { latitude: 'nope', longitude: 85.3 },
  ]);
  assert.equal(points.length, 1);
  assert.deepEqual(points[0], { latitude: 27.7, longitude: 85.3, elevation: 1400 });
});

test('toGeoPoint validates bounds', () => {
  assert.deepEqual(toGeoPoint(27.7, 85.3), { type: 'Point', coordinates: [85.3, 27.7] });
  assert.equal(toGeoPoint(100, 85.3), null);
  assert.equal(toGeoPoint('x', 85.3), null);
});

test('slugs are url safe', () => {
  assert.equal(makeSlug('Everest Base Camp Trek!'), 'everest-base-camp-trek');
  assert.equal(makeSlug(''), 'trail');
  assert.match(uniqueSlug('Annapurna'), /^annapurna-[a-z0-9]+$/);
});

test('trail query schema coerces and validates', () => {
  const parsed = trailQuerySchema.parse({ page: '2', limit: '24', minDistance: '5', sort: 'rating' });
  assert.equal(parsed.page, 2);
  assert.equal(parsed.limit, 24);
  assert.equal(parsed.minDistance, 5);
  assert.equal(parsed.sort, 'rating');
  assert.throws(() => trailQuerySchema.parse({ limit: '500' }));
});

test('createTrailSchema requires core fields and valid coordinates', () => {
  const valid = createTrailSchema.parse({
    name: 'Test Trail',
    distanceKm: '12.5',
    coordinates: [{ latitude: '27.7', longitude: '85.3' }],
  });
  assert.equal(valid.distanceKm, 12.5);
  assert.equal(valid.coordinates.length, 1);

  assert.throws(() => createTrailSchema.parse({ name: 'No distance' }));
  assert.throws(() =>
    createTrailSchema.parse({
      name: 'Bad coordinate',
      distanceKm: 4,
      coordinates: [{ latitude: 120, longitude: 10 }],
    }),
  );
});

test('registerSchema enforces password length and email format', () => {
  assert.doesNotThrow(() =>
    registerSchema.parse({ name: 'Aakash', email: 'Aakash@Example.com', password: 'password123' }),
  );
  assert.throws(() => registerSchema.parse({ name: 'A', email: 'nope', password: 'short' }));
});

test('buildTrailFilter adds a geospatial radius filter', () => {
  const filter = buildTrailFilter({ lat: 27.7172, lng: 85.324, radiusKm: 25 });
  const [coordinates, radius] = filter.startLocation.$geoWithin.$centerSphere;
  assert.deepEqual(coordinates, [85.324, 27.7172]);
  assert.ok(radius > 0 && radius < 1);
  assert.equal(buildTrailFilter({ lat: 27.7 }).startLocation, undefined);
});

test('changePasswordSchema validates both passwords', () => {
  assert.doesNotThrow(() => changePasswordSchema.parse({ currentPassword: 'oldpass123', newPassword: 'newpass123' }));
  assert.throws(() => changePasswordSchema.parse({ currentPassword: 'oldpass123', newPassword: 'short' }));
  assert.throws(() => changePasswordSchema.parse({ currentPassword: '', newPassword: 'newpass123' }));
});

test('buildTrailFilter requires every requested feature', () => {
  const filter = buildTrailFilter({ features: ['dog-friendly', 'kid-friendly'] });
  assert.deepEqual(filter.features, { $all: ['dog-friendly', 'kid-friendly'] });
  assert.equal(buildTrailFilter({ features: [] }).features, undefined);
  assert.equal(buildTrailFilter({ features: 'paved,forests' }).features.$all.length, 2);
});

test('trail query schema parses feature lists', () => {
  const parsed = trailQuerySchema.parse({ features: 'dog-friendly, kid-friendly' });
  assert.deepEqual(parsed.features, ['dog-friendly', 'kid-friendly']);
  assert.equal(trailQuerySchema.parse({}).features, undefined);
  assert.throws(() => trailQuerySchema.parse({ features: 'flying' }));
});

test('trail schema accepts waypoints, features, and elevation profiles', () => {
  const parsed = createTrailSchema.parse({
    name: 'Feature Trail',
    distanceKm: 8,
    features: ['paved', 'wheelchair-friendly'],
    waypoints: [
      {
        name: 'Viewpoint',
        type: 'viewpoint',
        latitude: 27.7,
        longitude: 85.3,
        elevation: 1500,
      },
    ],
    elevationProfile: [
      { distanceKm: 4, elevationM: 1600 },
      { distanceKm: 0, elevationM: 1400 },
    ],
  });
  assert.equal(parsed.features.length, 2);
  assert.equal(parsed.waypoints[0].type, 'viewpoint');
  assert.equal(parsed.elevationProfile.length, 2);
  assert.throws(() =>
    createTrailSchema.parse({
      name: 'Bad feature',
      distanceKm: 2,
      features: ['teleport-friendly'],
    }),
  );
  assert.throws(() =>
    createTrailSchema.parse({
      name: 'Bad waypoint',
      distanceKm: 2,
      waypoints: [{ name: 'Oops', latitude: 200, longitude: 10 }],
    }),
  );
});

test('normalisers clean waypoints and sort elevation profiles', () => {
  const waypoints = normaliseWaypoints([
    { name: '  Camp  ', type: 'camp', latitude: '27.7', longitude: '85.3', elevation: '' },
    { name: 'Broken', latitude: 'x', longitude: 1 },
  ]);
  assert.deepEqual(waypoints, [
    { name: 'Camp', type: 'camp', description: '', latitude: 27.7, longitude: 85.3, elevation: null },
  ]);
  const profile = normaliseElevationProfile([
    { distanceKm: 5, elevationM: 1200 },
    { distanceKm: 0, elevationM: 1000 },
    { distanceKm: 'bad', elevationM: 1 },
  ]);
  assert.deepEqual(profile, [
    { distanceKm: 0, elevationM: 1000 },
    { distanceKm: 5, elevationM: 1200 },
  ]);
});

test('reportSchema validates condition reports', () => {
  assert.doesNotThrow(() => reportSchema.parse({ condition: 'snowy', note: 'Snow above the pass' }));
  assert.doesNotThrow(() => reportSchema.parse({ condition: 'clear' }));
  assert.throws(() => reportSchema.parse({ condition: 'lava' }));
  assert.throws(() => reportSchema.parse({ condition: 'clear', note: 'x'.repeat(601) }));
});

test('buildGpx exports metadata, waypoints, and track points', () => {
  const xml = buildGpx({
    name: 'Test & Trail <1>',
    summary: 'A "short" walk',
    slug: 'test-trail',
    coordinates: [
      { latitude: 27.7, longitude: 85.3, elevation: 1400 },
      { latitude: 27.8, longitude: 85.4, elevation: 1700 },
    ],
    waypoints: [
      {
        name: 'Sunrise <Point>',
        type: 'viewpoint',
        description: 'Best at dawn',
        latitude: 27.75,
        longitude: 85.35,
        elevation: 1600,
      },
    ],
    startLocation: { type: 'Point', coordinates: [85.3, 27.7] },
  });
  assert.match(xml, /<gpx version="1.1" creator="TrailAtlas"/);
  assert.match(xml, /<name>Test &amp; Trail &lt;1&gt;<\/name>/);
  assert.match(xml, /<wpt lat="27.750000" lon="85.350000">/);
  assert.match(xml, /<name>Sunrise &lt;Point&gt;<\/name>/);
  assert.equal((xml.match(/<trkpt /g) || []).length, 2);
  assert.match(xml, /<ele>1700<\/ele>/);
});

test('weather helpers describe codes, build URLs, and parse forecasts', () => {
  assert.equal(describeWeatherCode(0).kind, 'clear');
  assert.equal(describeWeatherCode(95).kind, 'storm');
  assert.equal(describeWeatherCode(999).description, 'Unknown conditions');
  const url = buildForecastUrl(27.71724, 85.32401);
  assert.match(url, /api\.open-meteo\.com\/v1\/forecast/);
  assert.match(url, /latitude=27\.7172/);
  assert.match(url, /current=temperature_2m/);

  const parsed = parseForecast({
    timezone: 'Asia/Kathmandu',
    elevation: 1400,
    current: { temperature_2m: 12, apparent_temperature: 10, precipitation: 0, weather_code: 1, wind_speed_10m: 8 },
    daily: {
      time: ['2026-12-23'],
      weather_code: [3],
      temperature_2m_max: [15],
      temperature_2m_min: [4],
      precipitation_probability_max: [20],
      wind_speed_10m_max: [14],
      sunrise: ['2026-12-23T06:50'],
      sunset: ['2026-12-23T17:10'],
    },
  });
  assert.equal(parsed.current.description, 'Mainly clear');
  assert.equal(parsed.daily[0].maxC, 15);
  assert.equal(parsed.daily[0].kind, 'cloudy');
  assert.equal(parseForecast(null), null);
});

test('getForecast caches successful responses', async () => {
  clearWeatherCache();
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return {
      ok: true,
      json: async () => ({
        current: { temperature_2m: 5, weather_code: 0 },
        daily: { time: ['2026-12-23'], weather_code: [0], temperature_2m_max: [8], temperature_2m_min: [1] },
      }),
    };
  };
  const first = await getForecast(28.1, 85.2, { fetchImpl, now: 1000 });
  const second = await getForecast(28.1, 85.2, { fetchImpl, now: 2000 });
  assert.equal(calls, 1);
  assert.equal(first.cached, false);
  assert.equal(second.cached, true);
  assert.equal(second.current.kind, 'clear');
  clearWeatherCache();
});

test('shared geo and time helpers work', () => {
  const distance = haversineKm(27.7172, 85.324, 27.8063, 86.7141);
  assert.ok(distance > 130 && distance < 150);
  assert.equal(haversineKm('x', 1, 2, 3), null);
  assert.equal(relativeTime(new Date()), 'just now');
  assert.equal(relativeTime(new Date(Date.now() - 3 * 60 * 60 * 1000)), '3h ago');
});


test('trek helpers project progress and build checklists', () => {
  const route = [
    { latitude: 27.7, longitude: 85.3 },
    { latitude: 27.8, longitude: 85.4 },
  ];
  const middle = projectOntoRoute(route, 27.75, 85.35);
  assert.ok(middle);
  assert.ok(middle.progressPercent > 48 && middle.progressPercent < 52);
  assert.ok(middle.distanceFromRouteKm < 0.01);
  assert.ok(middle.remainingKm > 6 && middle.remainingKm < 8);

  const offRoute = projectOntoRoute(route, 28.2, 85.35);
  assert.ok(offRoute.distanceFromRouteKm > 40);
  assert.equal(projectOntoRoute(route, 'x', 85.3), null);
  assert.equal(formatElapsed(3725), '1:02:05');
  assert.equal(formatElapsed(65), '01:05');

  const checklist = buildTrailChecklist({
    waypoints: [{ name: 'Poon Hill', latitude: 28.4, longitude: 83.69 }],
    highlights: ['Poon Hill', 'Rhododendron forest'],
  });
  assert.ok(checklist.some((item) => item.label === 'Reach Poon Hill' && item.kind === 'waypoint'));
  assert.ok(checklist.some((item) => item.label === 'See Rhododendron forest'));
  assert.equal(checklist.filter((item) => item.label === 'See Poon Hill').length, 0);
  const progress = checklistProgress([
    { done: true },
    { done: false },
    { done: true },
  ]);
  assert.deepEqual(progress, { total: 3, done: 2, percent: 67 });
  assert.equal(guidePlaceChecklistLabel({ name: 'Lodge', type: 'stay' }), 'Stay at Lodge');
  assert.equal(guidePlaceChecklistLabel({ name: 'Cafe', type: 'food' }), 'Eat at Cafe');
  assert.equal(guidePlaceChecklistLabel({ name: 'Sunrise walk', type: 'activity' }), 'Visit Sunrise walk');
  assert.ok(EMERGENCY_CONTACTS.some((contact) => contact.number === '1144'));
});

test('trek validators accept tracking payloads and reject bad positions', () => {
  assert.doesNotThrow(() => startTrekSchema.parse({ trailId: 'abc', checklist: [{ label: 'Pack water' }] }));
  assert.doesNotThrow(() =>
    updateTrekSchema.parse({
      status: 'paused',
      checklist: [{ id: 'a', label: 'Reach top', done: true, doneAt: new Date().toISOString() }],
      trackPoints: [{ latitude: 27.7, longitude: 85.3, elevation: 1400, timestamp: new Date().toISOString() }],
      distanceKm: 1.2,
      progressPercent: 40,
    }),
  );
  assert.throws(() => updateTrekSchema.parse({ lastPosition: { latitude: 100, longitude: 85.3 } }));
  assert.throws(() => updateTrekSchema.parse({ status: 'finished' }));
});
