import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import TrailCard from '../components/TrailCard';
import Stars from '../components/Stars';
import { CardSkeleton } from '../components/EmptyState';
import { api } from '../services/api';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1600&q=80';

const FEATURES = [
  {
    icon: 'compass',
    title: 'Curated local routes',
    text: 'Detailed guides for Nepal’s best treks and day hikes, written by people who have walked them.',
  },
  {
    icon: 'layers',
    title: 'Plan with confidence',
    text: 'Compare distance, elevation, duration, permits, and best seasons at a glance before you set out.',
  },
  {
    icon: 'route',
    title: 'Keep every adventure',
    text: 'Save favourite trails, log your hikes, and watch your total distance and elevation climb.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [featured, setFeatured] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([api.featuredTrails(), api.trailMeta()])
      .then(([featuredResult, metaResult]) => {
        if (!active) return;
        setFeatured(featuredResult.items || []);
        setMeta(metaResult);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function submitSearch(event) {
    event.preventDefault();
    navigate(search.trim() ? `/routes?search=${encodeURIComponent(search.trim())}` : '/routes');
  }

  const stats = meta?.statistics;
  const topTrail = featured[0];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy-block">
            <span className="eyebrow">
              <Icon name="sparkles" size={15} /> Nepal &amp; beyond
            </span>
            <h1>
              Find your next <em>trail.</em>
            </h1>
            <p className="hero-copy">
              Discover unforgettable hikes, plan with local knowledge, and keep every summit, ridge,
              and riverside camp in one beautiful place.
            </p>

            <form className="hero-search" onSubmit={submitSearch} role="search">
              <Icon name="search" size={20} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search Everest, Annapurna, easy day hikes…"
                aria-label="Search trails"
              />
              <button className="btn btn-primary" type="submit">
                Explore
              </button>
            </form>

            <div className="hero-trust">
              <div className="avatar-stack" aria-hidden="true">
                <span>M</span>
                <span>T</span>
                <span>A</span>
              </div>
              <p>
                <strong>{stats?.trailCount || '12'}+ curated routes</strong> across Nepal, from
                valley day hikes to Himalayan classics.
              </p>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image">
              <img src={HERO_IMAGE} alt="Himalayan mountain trail" />
              <div className="hero-image-shade" />
            </div>
            {topTrail ? (
              <Link className="hero-float-card" to={`/routes/${topTrail.slug || topTrail._id}`}>
                <div className="hero-float-top">
                  <span className="pill pill-light">
                    <Icon name="star" size={13} filled /> Top rated
                  </span>
                  <Stars value={topTrail.ratingAverage} size={13} showValue={false} />
                </div>
                <strong>{topTrail.name}</strong>
                <span className="hero-float-meta">
                  {topTrail.region || topTrail.country} · {topTrail.distanceKm} km
                </span>
              </Link>
            ) : (
              <div className="hero-float-card">
                <div className="hero-float-top">
                  <span className="pill pill-light">Featured route</span>
                </div>
                <strong>Everest Base Camp Trek</strong>
                <span className="hero-float-meta">Khumbu · 130 km</span>
              </div>
            )}
          </div>
        </div>

        <div className="container hero-stats">
          <div>
            <strong>{stats?.trailCount ?? 12}</strong>
            <span>Curated trails</span>
          </div>
          <div>
            <strong>{stats?.totalDistanceKm ? `${stats.totalDistanceKm.toLocaleString()} km` : '980 km'}</strong>
            <span>Mapped distance</span>
          </div>
          <div>
            <strong>{stats?.maximumAltitudeM ? `${stats.maximumAltitudeM.toLocaleString()} m` : '5,644 m'}</strong>
            <span>Highest point</span>
          </div>
          <div>
            <strong>4.7 / 5</strong>
            <span>Community rating</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Featured routes</span>
              <h2>Trails worth the climb</h2>
              <p>Hand-picked routes with the details that actually matter on the ground.</p>
            </div>
            <Link className="btn btn-outline" to="/routes">
              View all routes <Icon name="arrow-right" size={17} />
            </Link>
          </div>

          <div className="trail-grid">
            {loading
              ? Array.from({ length: 3 }).map((_, index) => <CardSkeleton key={index} />)
              : featured.slice(0, 3).map((trail) => <TrailCard key={trail._id} trail={trail} showFavourite />)}
          </div>
        </div>
      </section>

      {meta?.regions?.length ? (
        <section className="section section-tight">
          <div className="container">
            <div className="region-panel">
              <div>
                <span className="eyebrow">Where to next?</span>
                <h2>Explore by region</h2>
              </div>
              <div className="region-chips">
                {meta.regions.map((region) => (
                  <Link key={region} to={`/routes?region=${encodeURIComponent(region)}`} className="region-chip">
                    <Icon name="map-pin" size={15} />
                    {region}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="container">
          <div className="section-heading centered">
            <div>
              <span className="eyebrow">Why TrailAtlas</span>
              <h2>Everything you need before the trailhead</h2>
            </div>
          </div>
          <div className="feature-grid">
            {FEATURES.map((feature) => (
              <article className="feature-card" key={feature.title}>
                <span className="feature-icon">
                  <Icon name={feature.icon} size={24} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="eyebrow eyebrow-light">Share local knowledge</span>
              <h2>Know a trail worth sharing?</h2>
              <p>
                Publish your own route notes — from a quiet weekend ridge to a multi-day Himalayan
                expedition — and help the next hiker plan better.
              </p>
            </div>
            <div className="cta-actions">
              <Link className="btn btn-accent" to="/create-trail">
                Publish a trail <Icon name="plus" size={17} />
              </Link>
              <Link className="btn btn-on-dark" to="/routes">
                Browse routes
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
