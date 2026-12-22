import Icon from './Icons';

export default function Stars({ value = 0, count, size = 16, showValue = true }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="stars" aria-label={`Rated ${Number(value || 0).toFixed(1)} out of 5`}>
      <span className="stars-row">
        {[1, 2, 3, 4, 5].map((star) => (
          <Icon
            key={star}
            name="star"
            size={size}
            filled={star <= rounded}
            className={star <= rounded ? 'star-filled' : 'star-empty'}
          />
        ))}
      </span>
      {showValue && value ? <span className="stars-value">{Number(value).toFixed(1)}</span> : null}
      {typeof count === 'number' ? <span className="stars-count">({count})</span> : null}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          className={`star-button ${star <= value ? 'is-active' : ''}`}
          onClick={() => onChange(star)}
        >
          <Icon name="star" size={26} filled={star <= value} />
        </button>
      ))}
    </div>
  );
}
