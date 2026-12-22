import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DIFFICULTY_LABELS,
  formatDistance,
  formatDuration,
  formatElevation,
} from '@trail-atlas/shared';
import Icon from './Icons';
import Stars from './Stars';
import FavouriteButton from './FavouriteButton';
import { assetUrl } from '../services/api';

export default function TrailCard({ trail, showFavourite = false, isFavourite = false, onFavouriteChange }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = assetUrl(trail.coverImage || trail.coverImageUrl || trail.photos?.[0]);
  const href = `/routes/${trail.slug || trail._id}`;

  return (
    <article className="trail-card">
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
        <span className={`badge badge-${trail.difficulty || 'moderate'}`}>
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
        <p className="trail-card-location">
          <Icon name="map-pin" size={14} />
          {[trail.region, trail.country].filter(Boolean).join(', ') || 'Nepal'}
        </p>
        <h3>
          <Link to={href}>{trail.name}</Link>
        </h3>
        {trail.summary ? <p className="trail-card-summary">{trail.summary}</p> : null}

        <div className="trail-card-meta">
          <span>
            <Icon name="route" size={15} />
            {formatDistance(trail.distanceKm)}
          </span>
          <span>
            <Icon name="elevation" size={15} />
            {formatElevation(trail.elevationGainM)} gain
          </span>
          <span>
            <Icon name="clock" size={15} />
            {formatDuration(trail.estimatedDurationMinutes)}
          </span>
        </div>

        <div className="trail-card-footer">
          {trail.ratingCount ? (
            <Stars value={trail.ratingAverage} count={trail.ratingCount} size={14} />
          ) : (
            <span className="muted-small">New trail</span>
          )}
          <Link className="card-link" to={href}>
            View route <Icon name="arrow-right" size={15} />
          </Link>
        </div>
      </div>
    </article>
  );
}
