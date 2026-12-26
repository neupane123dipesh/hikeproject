import { Link } from 'react-router-dom';
import Icon from './Icons';
import Logo from './Logo';

const AUTH_IMAGE =
  'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1400&q=85';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-visual">
        <img src={AUTH_IMAGE} alt="Himalayan stupa with mountain trail" />
        <div className="auth-visual-shade" />
        <div className="auth-visual-top">
          <Logo light />
        </div>
        <div className="auth-visual-content">
          <span className="auth-visual-kicker">Field notebook · Nepal</span>
          <h2>Routes, conditions and local knowledge from people who walked them.</h2>
          <ul>
            <li><Icon name="check" size={17} /> Save routes for the season ahead</li>
            <li><Icon name="check" size={17} /> Log hikes and track distance and ascent</li>
            <li><Icon name="check" size={17} /> Share conditions and route notes</li>
          </ul>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-card">
          <h1>{title}</h1>
          {subtitle ? <p className="auth-subtitle">{subtitle}</p> : null}
          {children}
          {footer ? <div className="auth-footer">{footer}</div> : null}
          <Link className="auth-back" to="/">
            <Icon name="arrow-left" size={15} /> Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
