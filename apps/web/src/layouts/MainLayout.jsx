import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { initials } from '@trail-atlas/shared';
import { useAuth } from '../hooks/useAuth';
import Logo from '../components/Logo';
import Icon from '../components/Icons';

export default function MainLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <span onClick={() => setMenuOpen(false)}>
            <Logo />
          </span>

          <nav className="desktop-nav" aria-label="Main navigation">
            <NavLink to="/routes" end onClick={() => setMenuOpen(false)}>
              Explore routes
            </NavLink>
            {user ? (
              <>
                <NavLink to="/dashboard">Dashboard</NavLink>
                <NavLink to="/create-trail">Publish a trail</NavLink>
              </>
            ) : null}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <Link className="user-chip" to="/profile" title="Your profile">
                  <span className="avatar">{initials(user.name)}</span>
                  <span className="user-chip-name">{user.name.split(' ')[0]}</span>
                </Link>
                <button className="btn btn-ghost btn-sm" type="button" onClick={logout}>
                  <Icon name="logout" size={17} />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-ghost btn-sm" to="/login">
                  Sign in
                </Link>
                <Link className="btn btn-primary btn-sm" to="/register">
                  Join free
                </Link>
              </>
            )}
          </div>

          <button
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
          </button>
        </div>

        {menuOpen ? (
          <nav className="mobile-nav container" aria-label="Mobile navigation">
            <NavLink to="/routes" end onClick={() => setMenuOpen(false)}>
              Explore routes
            </NavLink>
            {user ? (
              <>
                <NavLink to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
                <NavLink to="/create-trail" onClick={() => setMenuOpen(false)}>Publish a trail</NavLink>
                <NavLink to="/profile" onClick={() => setMenuOpen(false)}>Profile</NavLink>
                <button
                  type="button"
                  className="mobile-signout"
                  onClick={() => {
                    logout();
                    setMenuOpen(false);
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={() => setMenuOpen(false)}>Sign in</NavLink>
                <NavLink to="/register" onClick={() => setMenuOpen(false)}>Join free</NavLink>
              </>
            )}
          </nav>
        ) : null}
      </header>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Logo light />
            <p>
              The modern trail guide for Nepal and beyond. Discover routes, plan smarter, and keep
              every adventure in one place.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/routes">All trails</Link>
            <Link to="/routes?difficulty=easy">Easy hikes</Link>
            <Link to="/routes?difficulty=hard">Challenging treks</Link>
            <Link to="/routes?sort=rating">Top rated</Link>
          </div>
          <div>
            <h4>Contribute</h4>
            <Link to="/create-trail">Publish a trail</Link>
            <Link to="/register">Create an account</Link>
            <Link to="/dashboard">Track your hikes</Link>
          </div>
          <div>
            <h4>TrailAtlas</h4>
            <span className="footer-muted">Made for hikers, by hikers.</span>
            <span className="footer-muted">Kathmandu · Nepal</span>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} TrailAtlas. All rights reserved.</span>
          <span>Explore responsibly. Leave no trace.</span>
        </div>
      </footer>
    </div>
  );
}
