import { Link } from 'react-router-dom';

export default function Logo({ light = false, compact = false, onClick }) {
  return (
    <Link to="/" className={`logo ${light ? 'logo-light' : ''}`} aria-label="TrailAtlas home" onClick={onClick}>
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="22" height="22" fill="none">
          <path d="M3 25 11.5 8 16 16.5 19.5 11 29 25H3Z" fill="currentColor" />
          <path d="m9.6 12 1.9 2 1.9-2" stroke="#f7f3ea" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && <span className="logo-word">TrailAtlas</span>}
    </Link>
  );
}
