import Icon from './Icons';

export default function EmptyState({ icon = 'compass', title, text, children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={28} />
      </span>
      <h3>{title}</h3>
      {text ? <p>{text}</p> : null}
      {children}
    </div>
  );
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <span className="spinner" />
      <p>{label}</p>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="trail-card skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-media" />
      <div className="trail-card-body">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line medium" />
        <div className="skeleton skeleton-line short" />
      </div>
    </div>
  );
}
