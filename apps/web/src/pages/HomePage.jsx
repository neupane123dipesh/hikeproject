import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import TrailCard from '../components/TrailCard';
import Stars from '../components/Stars';
import { CardSkeleton } from '../components/EmptyState';
import { api } from '../services/api';
import { usePageTitle } from '../hooks/usePageTitle';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1600&q=85';

const FEATURES = [
  {
    icon: 'compass',
    title: 'Curated local routes',
    text: 'Detailed guides for Nepal’s best treks and day hikes, written by people who have walked them.',
  },
  {
    icon: 'layers',
    title: 'Plan with confidence',
    text: 'Compare distance, elevation, duration, permits, weather, and recent trail conditions at a glance.',
  },
  {
    icon: 'route',
    title: 'Keep every adventure',
    text: 'Save favourite trails, download GPX files, log your hikes, earn XP, and unlock badges as your totals climb.',
  },
];

const QUEST_STEPS = [
  {
    icon: 'compass',
    title: 'Pick a trail',
    text: 'Real local routes with maps, elevation profiles, weather, and live trail conditions.',
  },
  {
    icon: 'flag',
    title: 'Log the hike',
    text: 'Save the distance and elevation in seconds — every outing counts toward your rank.',
  },
  {
    icon: 'sparkles',
    title: 'Collect XP & badges',
    text: 'Level up from Trail Curious to Himalayan Legend. Bragging rights included.',
  },
];

const COLLECTIONS = [
  {
    icon: 'mountain',
    title: 'Kathmandu Valley classics',
    text: 'Real day hikes within reach of the city.',
    params: 'region=Kathmandu%20Valley',
  },
  {
    icon: 'compass',
    title: 'Easy day hikes',
    text: 'Short, rewarding routes for a free morning.',
    params: 'features=kid-friendly',
  },
  {
    icon: 'elevation',
    title: 'Viewpoint trails',
    text: 'Routes with big panoramas and ridge views.',
    params: 'features=viewpoints',
  },
  {
    icon: 'heart',
    title: 'Dog-friendly walks',
    text: 'Routes where your four-legged friend is welcome.',
    params: 'features=dog-friendly',
  },
  {
    icon: 'flag',
    title: 'Camping overnights',
    text: 'Sleep under the stars at designated camps.',
    params: 'features=camping',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  usePageTitle(
    'TrailAtlas — Find your next trail',
    'Discover hiking trails in Nepal and beyond with elevation profiles, weather, trail conditions, waypoints, and GPX downloads.',
  );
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
        <div className="container hero-grid hero-panel">
          <div className="hero-copy-block">
            <span className="hero-pill">
              <span className="hero-pill-dot" aria-hidden="true" />
              {stats?.trailCount || 20} curated trails · Nepal &amp; beyond
            </span>
            <h1>
              Find your next <em>trail.</em>
            </h1>
            <p className="hero-copy">
              Good views, great stories, zero doom-scrolling. Discover real hikes around Kathmandu
              and the Himalaya, earn XP as you go, and turn every weekend into a mini adventure.
            </p>

            <form className="hero-search" onSubmit={submitSearch} role="search">
              <Icon name="search" size={20} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search trails, regions, vibes…"
                aria-label="Search trails"
              />
              <button className="btn btn-accent" type="submit">
                Explore
              </button>
            </form>

            <div className="hero-quick-links" aria-label="Popular trail searches">
              <span>Popular</span>
              <Link to="/routes?region=Kathmandu%20Valley">Kathmandu Valley</Link>
              <Link to="/routes?features=kid-friendly">Easy day hikes</Link>
              <Link to="/routes?features=viewpoints">Viewpoints</Link>
              <Link to="/routes?features=camping">Camping</Link>
            </div>

            <div className="hero-trust">
              <div className="avatar-stack" aria-hidden="true">
                <span>M</span>
                <span>T</span>
                <span>A</span>
              </div>
              <p>
                <strong>{stats?.trailCount || '20'}+ curated routes</strong> across Nepal, from
                Kathmandu Valley day hikes to Himalayan classics.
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
            <strong>{stats?.trailCount ?? 20}</strong>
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

      <section className="section section-tight">
        <div className="container">
          <div className="section-heading">
            <div>
              <h2>Find the right kind of day out</h2>
              <p>Jump straight to routes that fit who you are hiking with and how you like to camp.</p>
            </div>
            <Link className="btn btn-outline" to="/routes">
              All filters <Icon name="arrow-right" size={17} />
            </Link>
          </div>
          <div className="collection-grid">
            {COLLECTIONS.map((collection) => (
              <Link
                key={collection.title}
                className="collection-card"
                to={`/routes?${collection.params}`}
              >
                <span className="feature-icon">
                  <Icon name={collection.icon} size={22} />
                </span>
                <div>
                  <h3>{collection.title}</h3>
                  <p>{collection.text}</p>
                </div>
                <Icon name="arrow-right" size={18} />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="quest-strip">
            <div className="quest-strip-head">
              <h2>Every hike earns its keep.</h2>
              <p>Pick a trail, log the adventure, and watch your adventure passport level up.</p>
            </div>
            <div className="quest-steps">
              {QUEST_STEPS.map((step, index) => (
                <div className="quest-step" key={step.title}>
                  <span className="quest-step-number">{index + 1}</span>
                  <span className="quest-step-icon">
                    <Icon name={step.icon} size={22} />
                  </span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {meta?.regions?.length ? (
        <section className="section section-tight">
          <div className="container">
            <div className="region-panel">
              <div>
                <h2>Explore by region</h2>
                <p>From valley day hikes to high Himalayan classics.</p>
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
        <div className="container feature-split">
          <div className="feature-intro">
            <h2>Everything you need before the trailhead.</h2>
            <p>
              Real route notes, live mountain weather, condition reports, offline-ready maps, and a
              passport that remembers every adventure.
            </p>
            <Link className="btn btn-primary" to="/routes">
              Start exploring <Icon name="arrow-right" size={17} />
            </Link>
          </div>
          <div className="feature-list">
            {FEATURES.map((feature) => (
              <article className="feature-row" key={feature.title}>
                <span className="feature-icon">
                  <Icon name={feature.icon} size={23} />
                </span>
                <div>
                  <h3>{feature.title}</h3>
                  <p>{feature.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="cta-band">
            <div>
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
