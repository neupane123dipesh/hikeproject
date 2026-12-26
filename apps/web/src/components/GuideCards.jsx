import { useMemo, useState } from 'react';
import {
  GUIDE_PLACE_TYPES,
  guidePlaceChecklistLabel,
} from '@trail-atlas/shared';
import Icon from './Icons';
import Stars from './Stars';

function PlaceCard({ place, onAdd, added, compact }) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const mapQuery = place.mapQuery || `${place.name}, ${place.region || 'Nepal'}`;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const phoneHref = place.contactPhone ? `tel:${place.contactPhone.replace(/[^+\d]/g, '')}` : '';
  const tags = (place.tags || []).slice(0, compact ? 2 : 3);
  const typeMeta = GUIDE_PLACE_TYPES.find((item) => item.value === place.type);

  return (
    <article className={`guide-card ${compact ? 'is-compact' : ''}`}>
      <div className="guide-card-media">
        <span className="guide-card-placeholder">
          <Icon name={typeMeta?.icon || 'map-pin'} size={26} />
        </span>
        {place.imageUrl && !imageFailed ? (
          <img
            className={imageLoaded ? 'is-loaded' : ''}
            src={place.imageUrl}
            alt={place.name}
            loading="lazy"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageFailed(true)}
          />
        ) : null}
        <span className="guide-type-pill">
          <Icon name={typeMeta?.icon || 'map-pin'} size={13} /> {typeMeta?.singular || 'Pick'}
        </span>
      </div>
      <div className="guide-card-body">
        <div className="guide-card-title-row">
          <h3>{place.name}</h3>
          {place.priceRange ? <span className="guide-price">{place.priceRange}</span> : null}
        </div>
        <div className="guide-card-rating">
          <Stars value={place.rating} showValue={false} size={14} />
          <strong>{Number(place.rating || 0).toFixed(1)}</strong>
          <span>
            {place.reviewCount ? `${place.reviewCount} reviews` : 'New pick'}
          </span>
          {place.distanceFromTrailheadKm !== undefined && place.distanceFromTrailheadKm !== null ? (
            <span className="guide-distance">
              <Icon name="map-pin" size={12} /> {Number(place.distanceFromTrailheadKm).toFixed(1)} km
            </span>
          ) : null}
        </div>
        <p className="guide-card-summary">{compact ? place.summary : place.description || place.summary}</p>
        {tags.length ? (
          <div className="guide-tags">
            {tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        ) : null}
        <div className="guide-card-actions">
          {onAdd ? (
            <button
              type="button"
              className={`btn btn-sm ${added ? 'btn-outline is-added' : 'btn-primary'}`}
              onClick={() => onAdd(place)}
              disabled={added}
            >
              <Icon name={added ? 'check' : 'plus'} size={15} />
              {added ? 'On your list' : 'Add to bucket list'}
            </button>
          ) : null}
          <a className="btn btn-outline btn-sm" href={mapUrl} target="_blank" rel="noreferrer">
            <Icon name="map" size={15} /> Map
          </a>
          {phoneHref ? (
            <a className="btn btn-ghost btn-sm" href={phoneHref}>
              <Icon name="phone" size={15} /> Call
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default function GuideCards({
  guide,
  onAdd,
  checklistLabels = [],
  compact = false,
  initialTab = 'stay',
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const addedLabels = useMemo(
    () => new Set(checklistLabels.map((label) => String(label).toLowerCase())),
    [checklistLabels],
  );

  if (!guide) return null;

  const groups = {
    stay: guide.stays || [],
    food: guide.food || [],
    activity: guide.activities || [],
  };
  const activePlaces = groups[activeTab] || [];
  const visiblePlaces = compact ? activePlaces.slice(0, 3) : activePlaces;

  return (
    <div className="guide-browser">
      <div className="guide-tabs" role="tablist" aria-label="Local guide categories">
        {GUIDE_PLACE_TYPES.map((type) => {
          const count = (groups[type.value] || []).length;
          const selected = activeTab === type.value;
          return (
            <button
              key={type.value}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`guide-tab ${selected ? 'is-active' : ''}`}
              onClick={() => setActiveTab(type.value)}
            >
              <Icon name={type.icon} size={16} />
              {type.label}
              <span>{count}</span>
            </button>
          );
        })}
      </div>

      {visiblePlaces.length ? (
        <div className="guide-grid">
          {visiblePlaces.map((place) => {
            const label = guidePlaceChecklistLabel(place);
            return (
              <PlaceCard
                key={place._id || place.slug || place.name}
                place={place}
                onAdd={onAdd}
                added={addedLabels.has(label.toLowerCase())}
                compact={compact}
              />
            );
          })}
        </div>
      ) : (
        <p className="guide-empty">
          No curated {activeTab === 'stay' ? 'stays' : activeTab === 'food' ? 'food stops' : 'activities'} in this region yet. Ask locally and add your own pick to the bucket list.
        </p>
      )}

      {compact && activePlaces.length > visiblePlaces.length ? (
        <p className="guide-more">
          +{activePlaces.length - visiblePlaces.length} more best-reviewed picks inside Trek Mode
        </p>
      ) : null}
    </div>
  );
}
