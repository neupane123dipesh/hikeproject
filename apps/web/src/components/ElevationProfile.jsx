import { useId, useMemo } from 'react';
import { formatDistance, formatElevation } from '@trail-atlas/shared';
import Icon from './Icons';

function deriveProfile(trail) {
  const stored = (trail.elevationProfile || [])
    .map((point) => ({
      distanceKm: Number(point.distanceKm),
      elevationM: Number(point.elevationM),
    }))
    .filter((point) => Number.isFinite(point.distanceKm) && Number.isFinite(point.elevationM))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  if (stored.length >= 2) {
    return { points: stored, estimated: false };
  }

  const total = Number(trail.distanceKm) || 0;
  if (total <= 0) return null;

  const gain = Number(trail.elevationGainM) || 0;
  const peak = Number(trail.maxAltitudeM) || gain + 900 || 1200;
  const base = Math.max(0, peak - gain);
  const isPointToPoint = trail.routeType === 'point-to-point';
  const samples = 24;
  const points = [];

  for (let step = 0; step <= samples; step += 1) {
    const ratio = step / samples;
    const shape = isPointToPoint
      ? 0.15 + 0.85 * ratio
      : Math.sin(Math.PI * ratio);
    points.push({
      distanceKm: Math.round(total * ratio * 10) / 10,
      elevationM: Math.round(base + (peak - base) * shape),
    });
  }

  return { points, estimated: true };
}

export default function ElevationProfile({ trail }) {
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const profile = useMemo(() => deriveProfile(trail), [trail]);

  if (!profile) {
    return <p className="muted">Add distance and altitude data to generate an elevation profile.</p>;
  }

  const { points, estimated } = profile;
  const elevations = points.map((point) => point.elevationM);
  const minElevation = Math.min(...elevations);
  const maxElevation = Math.max(...elevations);
  const range = Math.max(maxElevation - minElevation, 1);
  const totalDistance = points[points.length - 1].distanceKm || Number(trail.distanceKm) || 1;

  const width = 600;
  const height = 180;
  const padX = 10;
  const padTop = 16;
  const padBottom = 14;
  const x = (distance) => padX + (distance / totalDistance) * (width - padX * 2);
  const y = (elevation) =>
    padTop + (1 - (elevation - minElevation) / range) * (height - padTop - padBottom);

  const line = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.distanceKm).toFixed(1)} ${y(point.elevationM).toFixed(1)}`)
    .join(' ');
  const area = `${line} L ${x(totalDistance).toFixed(1)} ${height - padBottom} L ${x(0).toFixed(1)} ${height - padBottom} Z`;
  const gain = Number(trail.elevationGainM) || maxElevation - minElevation;

  return (
    <div className="elevation-card">
      <div className="elevation-chart-wrap">
        <svg
          className="elevation-chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Elevation profile for ${trail.name || 'this trail'}`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--clay)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="var(--clay)" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((ratio) => {
            const gridY = padTop + ratio * (height - padTop - padBottom);
            return (
              <line
                key={ratio}
                x1={padX}
                x2={width - padX}
                y1={gridY}
                y2={gridY}
                className="elevation-grid"
              />
            );
          })}
          <path d={area} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" className="elevation-line" />
        </svg>
      </div>
      <div className="elevation-labels">
        <span>
          <Icon name="route" size={15} /> {formatDistance(points[0].distanceKm)} start
        </span>
        <span>
          <Icon name="elevation" size={15} /> {formatElevation(gain)} gain
        </span>
        <span>
          <Icon name="mountain" size={15} /> {formatElevation(maxElevation)} max
        </span>
        <span>
          <Icon name="flag" size={15} /> {formatDistance(totalDistance)} total
        </span>
      </div>
      {estimated ? (
        <p className="elevation-note">
          Estimated from distance and altitude. Local conditions may vary.
        </p>
      ) : null}
    </div>
  );
}
