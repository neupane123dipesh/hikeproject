import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import TrailCard from '../components/TrailCard';
import Stars from '../components/Stars';
import { CardSkeleton } from '../components/EmptyState';
import { api, assetUrl } from '../services/api';
import { usePageTitle } from '../hooks/usePageTitle';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1600&q=85';

const FEATURES = [
  {
    title: 'Curated local routes',
    text: 'Route notes for Nepal’s best treks and day hikes, checked against the ground.',
  },
  {
    title: 'Plan with confidence',
    text: 'Distance, elevation, time, permits, weather, and recent conditions in one place.',
  },
  {
    title: 'Keep every adventure',
    text: 'Save routes, download GPX files, log hikes, and build a record of where you have been.',
  },
];

const QUEST_STEPS = [
  {
    title: 'Choose a route',
    text: 'Compare distance, ascent, season, and current conditions before you leave.',
  },
  {
    title: 'Log the hike',
    text: 'Record distance, elevation, and notes. Every outing builds your passport.',
  },
  {
    title: 'Collect XP & badges',
    text: 'Move from Trail Curious to Himalayan Legend as your logged miles grow.',
  },
];

const COLLECTIONS = [
  {
    title: 'Kathmandu Valley classics',
    text: 'Real day hikes within reach of the city.',
    params: 'region=Kathmandu%20Valley',
  },
  {
    title: 'Easy day hikes',
    text: 'Short, rewarding routes for a free morning.',
    params: 'features=kid-friendly',
  },
  {
    title: 'Viewpoint trails',
    text: 'Routes with big panoramas and ridge views.',
    params: 'features=viewpoints',
  },
  {
    title: 'Dog-friendly walks',
    text: 'Routes where your four-legged friend is welcome.',
    params: 'features=dog-friendly',
  },
  {
    title: 'Camping overnights',
    text: 'Sleep under the stars at designated camps.',
    params: 'features=camping',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  usePageTitle(
    'TrailAtlas — Field guide to Nepal’s trails',
    'Field-tested hiking routes in Nepal and beyond with maps, elevation profiles, weather, trail conditions, local guide picks, and GPX downloads.',
  );
  const [search, setSearch] = useState('');
  const [featured, setFeatured] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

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
  const heroImage = topTrail
    ? assetUrl(topTrail.coverImage || topTrail.coverImageUrl || topTrail.photos?.[0]) || HERO_IMAGE
    : HERO_IMAGE;

  return (
    <>
      <section className="hero">
        <div className="container hero-grid hero-panel">
          <div className="hero-copy-block">
            <p className="hero-pill">
              <span className="hero-pill-dot" aria-hidden="true" />
              Field guide · {stats?.trailCount || 20} routes · Nepal &amp; beyond
            </p>
            <h1>
              Find your next <em>trail.</em>
            </h1>
            <p className="hero-copy">
              Field-tested routes around Kathmandu and across the Himalaya, with maps, elevation
              profiles, current conditions, and local knowledge for the walk ahead.
            </p>

            <form className="hero-search" onSubmit={submitSearch} role="search">
              <Icon name="search" size={20} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by trail, region or feature"
                aria-label="Search trails"
              />
              <button className="btn btn-accent" type="submit">
                Find trails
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
              <span className="hero-trust-mark" aria-hidden="true">01</span>
              <p>
                <strong>{stats?.trailCount || '20'} mapped routes</strong> across Nepal, from
                Kathmandu Valley day walks to high Himalayan passes.
              </p>
            </div>
          </div>

          <div className="hero-visual">
            <figure className="hero-image">
              {heroImage && !heroImageFailed ? (
                <img
                  src={heroImage}
                  alt={topTrail ? `${topTrail.name} route landscape` : 'Himalayan mountain trail'}
                  onError={() => setHeroImageFailed(true)}
                />
              ) : (
                <span className="hero-image-fallback">
                  <Icon name="mountain" size={48} />
                  <span>Route photography</span>
                </span>
              )}
              <figcaption className="hero-plate">
                Route file / {topTrail?.region || 'Nepal'}
              </figcaption>
            </figure>
            {topTrail ? (
              <Link className="hero-float-card" to={`/routes/${topTrail.slug || topTrail._id}`}>
                <div className="hero-float-top">
                  <span className="hero-float-label">Top-rated route</span>
                  <Stars value={topTrail.ratingAverage} size={13} showValue={false} />
                </div>
                <strong>{topTrail.name}</strong>
                <span className="hero-float-meta">
                  {topTrail.region || topTrail.country} · {topTrail.distanceKm} km ·{' '}
                  {topTrail.elevationGainM || 0} m ascent
                </span>
                <span className="hero-float-link">
                  Open route file <Icon name="arrow-right" size={15} />
                </span>
              </Link>
            ) : (
              <div className="hero-float-card">
                <div className="hero-float-top">
                  <span className="hero-float-label">Featured route</span>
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
            <span>Field-tested routes</span>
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
              <span className="section-kicker">01 / Selected routes</span>
              <h2>Trails worth the climb</h2>
              <p>Hand-picked routes with the details that matter on the ground.</p>
            </div>
            <Link className="btn btn-outline" to="/routes">
              View all routes <Icon name="arrow-right" size={17} />
            </Link>
          </div>

          <div className="trail-grid trail-grid-featured">
            {loading
              ? Array.from({ length: 3 }).map((_, index) => <CardSkeleton key={index} />)
              : featured.slice(0, 3).map((trail, index) => (
                  <TrailCard
                    key={trail._id}
                    trail={trail}
                    variant={index === 0 ? 'lead' : 'compact'}
                    showFavourite
                  />
                ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="section-heading">
            <div>
              <span className="section-kicker">02 / Route finder</span>
              <h2>Find the right kind of day out</h2>
              <p>Shortlist routes by who you are hiking with, the views you want, and how you like to camp.</p>
            </div>
            <Link className="btn btn-outline" to="/routes">
              All filters <Icon name="arrow-right" size={17} />
            </Link>
          </div>
          <div className="collection-grid">
            {COLLECTIONS.map((collection, index) => (
              <Link
                key={collection.title}
                className="collection-card"
                to={`/routes?${collection.params}`}
              >
                <span className="collection-index">{String(index + 1).padStart(2, '0')}</span>
                <h3>{collection.title}</h3>
                <p>{collection.text}</p>
                <span className="collection-link">
                  View routes <Icon name="arrow-right" size={15} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="quest-strip">
            <div className="quest-strip-head">
              <span className="section-kicker section-kicker-light">How it works</span>
              <h2>Every route adds up.</h2>
              <p>Choose a trail, record the hike, and keep a running field record of the miles you have walked.</p>
            </div>
            <div className="quest-steps">
              {QUEST_STEPS.map((step, index) => (
                <div className="quest-step" key={step.title}>
                  <span className="quest-step-number">{String(index + 1).padStart(2, '0')}</span>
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
                <span className="section-kicker">03 / Regions</span>
                <h2>Explore by region</h2>
                <p>Valley day walks, mid-hill ridges, and high Himalayan crossings.</p>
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
            <span className="section-kicker">04 / Field kit</span>
            <h2>Everything you need before the trailhead.</h2>
            <p>
              Route notes, mountain weather, condition reports, offline-ready maps, and a passport
              that keeps every hike on record.
            </p>
            <Link className="btn btn-primary" to="/routes">
              Start exploring <Icon name="arrow-right" size={17} />
            </Link>
          </div>
          <div className="feature-list">
            {FEATURES.map((feature, index) => (
              <article className="feature-row" key={feature.title}>
                <span className="feature-number">{String(index + 1).padStart(2, '0')}</span>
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
              <span className="section-kicker section-kicker-light">Contribute</span>
              <h2>Know a route worth sharing?</h2>
              <p>
                Publish route notes and photos for a quiet ridge walk or a multi-day Himalayan
                crossing. Give the next hiker the details you wished you had.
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
