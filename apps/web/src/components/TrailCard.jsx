import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DIFFICULTY_LABELS,
  TRAIL_FEATURE_LABELS,
  formatDistance,
  formatDuration,
  formatElevation,
  haversineKm,
  trailXp,
} from '@trail-atlas/shared';
import Icon from './Icons';
import Stars from './Stars';
import FavouriteButton from './FavouriteButton';
import { assetUrl } from '../services/api';

export default function TrailCard({
  trail,
  origin = null,
  showFavourite = false,
  isFavourite = false,
  onFavouriteChange,
  variant = 'grid',
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = assetUrl(trail.coverImage || trail.coverImageUrl || trail.photos?.[0]);
  const href = `/routes/${trail.slug || trail._id}`;
  const coordinates = trail.startLocation?.coordinates;
  const start = coordinates?.length === 2
    ? { latitude: coordinates[1], longitude: coordinates[0] }
    : trail.coordinates?.[0];
  const distanceAway =
    origin && start
      ? haversineKm(Number(origin.lat), Number(origin.lng), start.latitude, start.longitude)
      : null;
  const features = trail.features || [];
  const xp = trailXp(trail);

  return (
    <article className={`trail-card trail-card-${variant}`}>
      <div className="trail-card-media">
        <Link to={href} className="trail-card-image" aria-label={trail.name}>
          {image && !imageFailed ? (
            <img src={image} alt={trail.name} loading="lazy" onError={() => setImageFailed(true)} />
          ) : (
            <span className="image-fallback">
              <Icon name="mountain" size={40} />
            </span>
          )}
        </Link>
        <span className={`trail-difficulty trail-difficulty-${trail.difficulty || 'moderate'}`}>
          {DIFFICULTY_LABELS[trail.difficulty] || trail.difficulty || 'Moderate'}
        </span>
        {showFavourite && (
          <FavouriteButton
            trailId={trail._id}
            initial={isFavourite}
            className="card-favourite"
            onChange={onFavouriteChange}
          />
        )}
      </div>

      <div className="trail-card-body">
        <div className="trail-card-overline">
          <p className="trail-card-location">
            <Icon name="map-pin" size={13} />
            {[trail.region, trail.country].filter(Boolean).join(', ') || 'Nepal'}
            {distanceAway !== null ? (
              <span className="trail-card-near">
                {' '}· {distanceAway < 1 ? '<1 km away' : `${formatDistance(distanceAway)} away`}
              </span>
            ) : null}
          </p>
          <span className="trail-card-xp">{xp} XP</span>
        </div>

        <h3>
          <Link to={href}>{trail.name}</Link>
        </h3>
        {trail.summary ? <p className="trail-card-summary">{trail.summary}</p> : null}

        <dl className="trail-card-specs">
          <div>
            <dt>Distance</dt>
            <dd>{formatDistance(trail.distanceKm)}</dd>
          </div>
          <div>
            <dt>Ascent</dt>
            <dd>{formatElevation(trail.elevationGainM)}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{formatDuration(trail.estimatedDurationMinutes)}</dd>
          </div>
        </dl>

        {features.length ? (
          <div className="trail-card-features" aria-label="Trail features">
            {features.slice(0, variant === 'lead' ? 4 : 3).map((feature) => (
              <span key={feature} className="feature-tag">
                {TRAIL_FEATURE_LABELS[feature] || feature}
              </span>
            ))}
            {features.length > (variant === 'lead' ? 4 : 3) ? (
              <span className="feature-tag feature-tag-more">
                +{features.length - (variant === 'lead' ? 4 : 3)}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="trail-card-footer">
          {trail.ratingCount ? (
            <Stars value={trail.ratingAverage} count={trail.ratingCount} size={14} />
          ) : (
            <span className="muted-small">New route</span>
          )}
          <Link className="card-link" to={href}>
            View route <Icon name="arrow-right" size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
