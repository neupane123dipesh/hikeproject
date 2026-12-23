import { useMemo, useState } from 'react';
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  ROUTE_TYPES,
  TRAIL_FEATURES,
  WAYPOINT_TYPE_VALUES,
  formatDuration,
  formatElevation,
} from '@trail-atlas/shared';
import Icon from './Icons';
import TrailMap from './TrailMap';
import { assetUrl } from '../services/api';

function parseCoordinates(text) {
  const points = [];
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const parts = line.split(',').map((part) => Number(part.trim()));
    if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
      return { error: `Could not read coordinate line: "${line}". Use "latitude, longitude".` };
    }
    const point = { latitude: parts[0], longitude: parts[1] };
    if (parts.length >= 3 && Number.isFinite(parts[2])) point.elevation = parts[2];
    points.push(point);
  }
  return { points };
}

function parseWaypoints(text) {
  const waypoints = [];
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const parts = line.split('|').map((part) => part.trim());
    if (parts.length < 3) {
      return {
        error: `Could not read waypoint line: "${line}". Use "Name | type | latitude, longitude | description".`,
      };
    }
    const [name, type, coordinates, ...rest] = parts;
    const normalizedType = type.toLowerCase();
    if (!name) {
      return { error: `Waypoint line is missing a name: "${line}".` };
    }
    if (!WAYPOINT_TYPE_VALUES.includes(normalizedType)) {
      return {
        error: `Unknown waypoint type "${type}". Use one of: ${WAYPOINT_TYPE_VALUES.join(', ')}.`,
      };
    }
    const coordinateParts = coordinates.split(',').map((part) => Number(part.trim()));
    if (
      coordinateParts.length < 2 ||
      !Number.isFinite(coordinateParts[0]) ||
      !Number.isFinite(coordinateParts[1])
    ) {
      return {
        error: `Could not read waypoint coordinates in "${line}". Use "latitude, longitude".`,
      };
    }
    const waypoint = {
      name,
      type: normalizedType,
      latitude: coordinateParts[0],
      longitude: coordinateParts[1],
    };
    if (coordinateParts.length >= 3 && Number.isFinite(coordinateParts[2])) {
      waypoint.elevation = coordinateParts[2];
    }
    const description = rest.join('|').trim();
    if (description) waypoint.description = description;
    waypoints.push(waypoint);
  }

  return { points: waypoints };
}

function formatWaypointLines(waypoints = []) {
  return waypoints
    .map((waypoint) =>
      [
        waypoint.name,
        waypoint.type || 'landmark',
        [waypoint.latitude, waypoint.longitude, waypoint.elevation ?? '']
          .filter((value, index) => index < 2 || (value !== '' && value !== null && value !== undefined))
          .join(', '),
        waypoint.description || '',
      ].join(' | '),
    )
    .join('\n');
}

function toInitialForm(trail) {
  if (!trail) {
    return {
      name: '',
      summary: '',
      description: '',
      country: 'Nepal',
      region: '',
      difficulty: 'moderate',
      routeType: 'loop',
      distanceKm: '',
      elevationGainM: '',
      maxAltitudeM: '',
      durationHours: '',
      bestSeason: '',
      permits: '',
      gettingThere: '',
      safetyNotes: '',
      highlights: '',
      tags: '',
      coverImageUrl: '',
      photos: '',
      coordinates: '',
      waypoints: '',
      features: [],
      published: true,
    };
  }

  return {
    name: trail.name || '',
    summary: trail.summary || '',
    description: trail.description || '',
    country: trail.country || 'Nepal',
    region: trail.region || '',
    difficulty: trail.difficulty || 'moderate',
    routeType: trail.routeType || 'loop',
    distanceKm: trail.distanceKm ?? '',
    elevationGainM: trail.elevationGainM ?? '',
    maxAltitudeM: trail.maxAltitudeM ?? '',
    durationHours: trail.estimatedDurationMinutes ? Number((trail.estimatedDurationMinutes / 60).toFixed(2)) : '',
    bestSeason: trail.bestSeason || '',
    permits: trail.permits || '',
    gettingThere: trail.gettingThere || '',
    safetyNotes: trail.safetyNotes || '',
    highlights: (trail.highlights || []).join('\n'),
    tags: (trail.tags || []).join(', '),
    coverImageUrl: trail.coverImageUrl || '',
    photos: (trail.photos || []).join('\n'),
    coordinates: (trail.coordinates || [])
      .map((point) =>
        [point.latitude, point.longitude, point.elevation ?? '']
          .filter((value, index) => index < 2 || value !== '' && value !== null)
          .join(', '),
      )
      .join('\n'),
    waypoints: formatWaypointLines(trail.waypoints || []),
    features: trail.features || [],
    published: trail.published !== false,
  };
}

export default function TrailForm({ initialTrail = null, onSubmit, submitting = false, submitLabel = 'Publish trail' }) {
  const [form, setForm] = useState(() => toInitialForm(initialTrail));
  const [error, setError] = useState('');

  function setField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  }

  const parsedCoordinates = useMemo(() => parseCoordinates(form.coordinates), [form.coordinates]);
  const parsedWaypoints = useMemo(() => parseWaypoints(form.waypoints), [form.waypoints]);

  function toggleFeature(value) {
    setForm((current) => ({
      ...current,
      features: current.features.includes(value)
        ? current.features.filter((item) => item !== value)
        : [...current.features, value],
    }));
  }

  const previewTrail = useMemo(
    () => ({
      _id: 'preview',
      name: form.name || 'Your trail name',
      region: form.region,
      country: form.country,
      difficulty: form.difficulty,
      routeType: form.routeType,
      distanceKm: Number(form.distanceKm) || 0,
      elevationGainM: Number(form.elevationGainM) || 0,
      estimatedDurationMinutes: (Number(form.durationHours) || 0) * 60,
      coverImageUrl: form.coverImageUrl,
      photos: [],
      features: form.features,
      waypoints: parsedWaypoints.error ? [] : parsedWaypoints.points,
      coordinates: parsedCoordinates.error ? [] : parsedCoordinates.points,
    }),
    [form, parsedCoordinates, parsedWaypoints],
  );

  async function submit(event) {
    event.preventDefault();
    setError('');

    if (parsedCoordinates.error) {
      setError(parsedCoordinates.error);
      return;
    }
    if (parsedWaypoints.error) {
      setError(parsedWaypoints.error);
      return;
    }
    if (!form.name.trim() || !form.distanceKm) {
      setError('A trail name and distance are required.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      summary: form.summary.trim(),
      description: form.description.trim(),
      country: form.country.trim() || 'Nepal',
      region: form.region.trim(),
      difficulty: form.difficulty,
      routeType: form.routeType,
      distanceKm: Number(form.distanceKm),
      elevationGainM: Number(form.elevationGainM) || 0,
      maxAltitudeM: Number(form.maxAltitudeM) || 0,
      estimatedDurationMinutes: Math.max(1, Math.round((Number(form.durationHours) || 1) * 60)),
      bestSeason: form.bestSeason.trim(),
      permits: form.permits.trim(),
      gettingThere: form.gettingThere.trim(),
      safetyNotes: form.safetyNotes.trim(),
      highlights: form.highlights
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      tags: form.tags
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
      coverImageUrl: form.coverImageUrl.trim(),
      photos: form.photos
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      coordinates: parsedCoordinates.points,
      waypoints: parsedWaypoints.points,
      features: form.features,
      published: form.published,
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const coverPreview = assetUrl(form.coverImageUrl);

  return (
    <div className="trail-editor-grid">
      <form className="trail-form" onSubmit={submit}>
        {error ? (
          <p className="form-error" role="alert">
            <Icon name="alert" size={16} /> {error}
          </p>
        ) : null}

        <fieldset className="form-section">
          <legend>Trail basics</legend>
          <label className="field">
            <span>Trail name *</span>
            <input name="name" type="text" maxLength={140} value={form.name} onChange={setField} placeholder="e.g. Ghorepani Poon Hill Trek" required />
          </label>
          <label className="field">
            <span>Short summary</span>
            <input name="summary" type="text" maxLength={280} value={form.summary} onChange={setField} placeholder="One sentence that captures the route" />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea name="description" rows={5} maxLength={8000} value={form.description} onChange={setField} placeholder="What makes this trail special? Terrain, scenery, culture, and what to expect." />
          </label>
          <div className="form-grid-3">
            <label className="field">
              <span>Country</span>
              <input name="country" type="text" value={form.country} onChange={setField} />
            </label>
            <label className="field">
              <span>Region</span>
              <input name="region" type="text" value={form.region} onChange={setField} placeholder="e.g. Khumbu" />
            </label>
            <label className="field">
              <span>Difficulty</span>
              <select name="difficulty" value={form.difficulty} onChange={setField}>
                {DIFFICULTIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Trail stats</legend>
          <div className="form-grid-3">
            <label className="field">
              <span>Distance (km) *</span>
              <input name="distanceKm" type="number" min="0.1" step="0.1" value={form.distanceKm} onChange={setField} required />
            </label>
            <label className="field">
              <span>Elevation gain (m)</span>
              <input name="elevationGainM" type="number" min="0" value={form.elevationGainM} onChange={setField} />
            </label>
            <label className="field">
              <span>Max altitude (m)</span>
              <input name="maxAltitudeM" type="number" min="0" value={form.maxAltitudeM} onChange={setField} />
            </label>
            <label className="field">
              <span>Estimated duration (hours)</span>
              <input name="durationHours" type="number" min="0.25" step="0.25" value={form.durationHours} onChange={setField} placeholder="e.g. 6" />
            </label>
            <label className="field">
              <span>Route type</span>
              <select name="routeType" value={form.routeType} onChange={setField}>
                {ROUTE_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Best season</span>
              <input name="bestSeason" type="text" value={form.bestSeason} onChange={setField} placeholder="e.g. Oct–Nov, Mar–May" />
            </label>
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Planning notes</legend>
          <label className="field">
            <span>Permits &amp; fees</span>
            <input name="permits" type="text" value={form.permits} onChange={setField} placeholder="National park permit, TIMS card…" />
          </label>
          <label className="field">
            <span>Getting there</span>
            <textarea name="gettingThere" rows={3} value={form.gettingThere} onChange={setField} placeholder="How to reach the trailhead" />
          </label>
          <label className="field">
            <span>Safety notes</span>
            <textarea name="safetyNotes" rows={3} value={form.safetyNotes} onChange={setField} placeholder="Altitude, weather, water, and other considerations" />
          </label>
        </fieldset>

        <fieldset className="form-section">
          <legend>Accessibility &amp; amenities</legend>
          <p className="field-hint">Help hikers find routes that match their needs.</p>
          <div className="chip-options">
            {TRAIL_FEATURES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`chip ${form.features.includes(item.value) ? 'is-active' : ''}`}
                onClick={() => toggleFeature(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="form-section">
          <legend>Highlights &amp; tags</legend>
          <label className="field">
            <span>Highlights (one per line)</span>
            <textarea name="highlights" rows={4} value={form.highlights} onChange={setField} placeholder={'Sunrise viewpoint\nRhododendron forest\nTeahouse village'} />
          </label>
          <label className="field">
            <span>Tags (comma separated)</span>
            <input name="tags" type="text" value={form.tags} onChange={setField} placeholder="teahouse, sunrise, family" />
          </label>
        </fieldset>

        <fieldset className="form-section">
          <legend>Media &amp; route</legend>
          <label className="field">
            <span>Cover image URL</span>
            <input name="coverImageUrl" type="url" value={form.coverImageUrl} onChange={setField} placeholder="https://images.unsplash.com/…" />
          </label>
          <label className="field">
            <span>Additional photo URLs (one per line)</span>
            <textarea name="photos" rows={3} value={form.photos} onChange={setField} placeholder={'https://…\nhttps://…'} />
          </label>
          <label className="field">
            <span>Route points — latitude, longitude, optional elevation (one per line)</span>
            <textarea
              name="coordinates"
              rows={5}
              value={form.coordinates}
              onChange={setField}
              placeholder={'27.6875, 86.7313, 2840\n27.8063, 86.7141, 3440'}
            />
          </label>
          <label className="field">
            <span>Named waypoints — name | type | latitude, longitude[, elevation] | description (one per line)</span>
            <textarea
              name="waypoints"
              rows={5}
              value={form.waypoints}
              onChange={setField}
              placeholder={'Poon Hill viewpoint | viewpoint | 28.4003, 83.6887, 3210 | Sunrise over the Annapurnas\nUlleri village | village | 28.3592, 83.7213, 2070 | Teahouses and water refill'}
            />
            {parsedWaypoints.error ? <span className="field-error">{parsedWaypoints.error}</span> : null}
            <span className="field-hint">
              Types: {WAYPOINT_TYPE_VALUES.join(', ')}
            </span>
          </label>
          <label className="checkbox-field">
            <input name="published" type="checkbox" checked={form.published} onChange={setField} />
            <span>
              <strong>Publish this trail</strong>
              <small>Uncheck to keep it as a private draft.</small>
            </span>
          </label>
        </fieldset>

        <div className="form-actions">
          <button className="btn btn-primary btn-lg" type="submit" disabled={submitting}>
            {submitting ? 'Saving…' : submitLabel}
            {!submitting ? <Icon name="arrow-right" size={18} /> : null}
          </button>
        </div>
      </form>

      <aside className="editor-preview">
        <div className="panel sticky-card">
          <div className="panel-heading">
            <h2>Live preview</h2>
            <span className="pill pill-light">Draft</span>
          </div>
          <div className="preview-card">
            <div className="preview-media">
              {coverPreview ? (
                <img src={coverPreview} alt="" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
              ) : null}
              <span className="image-fallback">
                <Icon name="mountain" size={34} />
              </span>
              <span className={`badge badge-${previewTrail.difficulty}`}>
                {DIFFICULTY_LABELS[previewTrail.difficulty]}
              </span>
            </div>
            <div className="preview-body">
              <small>{[previewTrail.region, previewTrail.country].filter(Boolean).join(', ')}</small>
              <h3>{previewTrail.name}</h3>
              <div className="preview-meta">
                <span>{previewTrail.distanceKm || 0} km</span>
                <span>{formatElevation(previewTrail.elevationGainM)}</span>
                <span>{formatDuration(previewTrail.estimatedDurationMinutes)}</span>
              </div>
            </div>
          </div>
          <div className="preview-map">
            <TrailMap trail={previewTrail} height={220} interactive={false} />
          </div>
        </div>
      </aside>
    </div>
  );
}
