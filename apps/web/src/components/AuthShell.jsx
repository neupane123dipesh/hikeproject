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
          <h2>Every great hike starts with a good plan.</h2>
          <ul>
            <li><Icon name="check" size={17} /> Save trails and build your wish list</li>
            <li><Icon name="check" size={17} /> Log hikes and track your progress</li>
            <li><Icon name="check" size={17} /> Share route notes with other hikers</li>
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
