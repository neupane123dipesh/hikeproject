import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrailFilter } from '../src/services/trail.service.js';
import { normaliseCoordinates, toGeoPoint } from '../src/utils/geo.js';
import { makeSlug, uniqueSlug } from '../src/utils/slug.js';
import { createTrailSchema, trailQuerySchema } from '../src/validators/trail.validators.js';
import { registerSchema } from '../src/validators/auth.validators.js';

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
