import { Link } from 'react-router-dom';
import Icon from '../components/Icons';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page not found · TrailAtlas');
  return (
    <div className="container section">
      <div className="not-found">
        <strong className="not-found-code">404</strong>
        <h1>This trail doesn’t exist.</h1>
        <p>The page you’re looking for may have moved, or the route was never mapped.</p>
        <div className="hero-actions">
          <Link className="btn btn-primary" to="/routes">
            <Icon name="compass" size={17} /> Explore routes
          </Link>
          <Link className="btn btn-outline" to="/">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
