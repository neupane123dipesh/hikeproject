import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DIFFICULTIES, ROUTE_TYPES } from '@trail-atlas/shared';
import Icon from '../components/Icons';
import TrailCard from '../components/TrailCard';
import TrailMap from '../components/TrailMap';
import EmptyState, { CardSkeleton } from '../components/EmptyState';
import { api } from '../services/api';

const DEFAULT_FILTERS = {
  search: '',
  difficulty: '',
  region: '',
  routeType: '',
  maxDuration: '',
  sort: 'newest',
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'popular', label: 'Most popular' },
  { value: 'distance-asc', label: 'Shortest distance' },
  { value: 'distance-desc', label: 'Longest distance' },
  { value: 'elevation-asc', label: 'Least elevation' },
  { value: 'elevation-desc', label: 'Most elevation' },
];

const DURATION_OPTIONS = [
  { value: '', label: 'Any duration' },
  { value: '180', label: 'Up to 3 hours' },
  { value: '480', label: 'Up to half a day' },
  { value: '720', label: 'Up to a full day' },
  { value: '1440', label: 'Up to 1 day' },
  { value: '4320', label: 'Up to 3 days' },
  { value: '10080', label: 'Up to 7 days' },
];

export default function RoutesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => {
    const initial = { ...DEFAULT_FILTERS };
    for (const key of Object.keys(DEFAULT_FILTERS)) {
      const value = searchParams.get(key);
      if (value) initial[key] = value;
    }
    return initial;
  });
  const [page, setPage] = useState(1);
  const [trails, setTrails] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .trailMeta()
      .then((data) => {
        if (active) setMeta(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params = {};
    for (const [key, value] of Object.entries(filters)) {
      if (value && !(key === 'sort' && value === 'newest')) params[key] = value;
    }
    setSearchParams(params, { replace: true });
  }, [filters, setSearchParams]);

  useEffect(() => {
    let active = true;

    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      api
        .trails({ ...filters, page, limit: 9 })
        .then((data) => {
          if (!active) return;
          setTrails(data.items || []);
          setPagination(data.pagination || null);
        })
        .catch((err) => {
          if (active) {
            setError(err.message);
            setTrails([]);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [filters, page, reloadKey]);

  const activeFilterCount = useMemo(
    () =>
      Object.entries(filters).filter(([key, value]) => value && key !== 'sort').length,
    [filters],
  );

  function setFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-inner">
          <div>
            <span className="eyebrow">Trail discovery</span>
            <h1>Explore routes</h1>
            <p>
              {pagination?.total ?? '—'} trails across Nepal and beyond. Filter by difficulty,
              region, duration, or search for your next adventure.
            </p>
          </div>
          <Link className="btn btn-primary" to="/create-trail">
            <Icon name="plus" size={17} /> Publish a trail
          </Link>
        </div>
      </section>

      <section className="section section-flush">
        <div className="container explore-layout">
          <aside className={`filter-panel ${showFilters ? 'is-open' : ''}`}>
            <div className="filter-head">
              <h2>
                <Icon name="filter" size={18} /> Filters
                {activeFilterCount ? <span className="filter-count">{activeFilterCount}</span> : null}
              </h2>
              {activeFilterCount ? (
                <button type="button" className="link-button" onClick={clearFilters}>
                  Clear all
                </button>
              ) : null}
            </div>

            <label className="field">
              <span>Search</span>
              <div className="input-with-icon">
                <Icon name="search" size={17} />
                <input
                  type="search"
                  placeholder="Trail, region, keyword"
                  value={filters.search}
                  onChange={(event) => setFilter('search', event.target.value)}
                />
              </div>
            </label>

            <div className="field">
              <span>Difficulty</span>
              <div className="chip-options">
                <button
                  type="button"
                  className={`chip ${filters.difficulty === '' ? 'is-active' : ''}`}
                  onClick={() => setFilter('difficulty', '')}
                >
                  All
                </button>
                {DIFFICULTIES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`chip ${filters.difficulty === item.value ? 'is-active' : ''}`}
                    onClick={() => setFilter('difficulty', item.value)}
                    title={item.description}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Region</span>
              <select value={filters.region} onChange={(event) => setFilter('region', event.target.value)}>
                <option value="">All regions</option>
                {(meta?.regions || []).map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Route type</span>
              <select value={filters.routeType} onChange={(event) => setFilter('routeType', event.target.value)}>
                <option value="">Any route type</option>
                {ROUTE_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Duration</span>
              <select value={filters.maxDuration} onChange={(event) => setFilter('maxDuration', event.target.value)}>
                {DURATION_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="filter-tip">
              <Icon name="shield" size={17} />
              <p>Always check local permits, weather, and trail conditions before heading out.</p>
            </div>
          </aside>

          <div className="explore-results">
            <div className="results-toolbar">
              <button
                type="button"
                className="btn btn-outline btn-sm filter-toggle"
                onClick={() => setShowFilters((open) => !open)}
              >
                <Icon name="filter" size={16} /> Filters {activeFilterCount ? `(${activeFilterCount})` : ''}
              </button>
              <span className="results-count">
                {loading ? 'Searching…' : `${pagination?.total ?? trails.length} routes found`}
              </span>
              <div className="toolbar-actions">
                <label className="sr-only" htmlFor="sort-select">
                  Sort trails
                </label>
                <select
                  id="sort-select"
                  className="sort-select"
                  value={filters.sort}
                  onChange={(event) => setFilter('sort', event.target.value)}
                >
                  {SORT_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
                <div className="view-toggle" role="group" aria-label="Change results view">
                  <button
                    type="button"
                    className={view === 'grid' ? 'is-active' : ''}
                    onClick={() => setView('grid')}
                    aria-label="Grid view"
                  >
                    <Icon name="layers" size={17} />
                  </button>
                  <button
                    type="button"
                    className={view === 'map' ? 'is-active' : ''}
                    onClick={() => setView('map')}
                    aria-label="Map view"
                  >
                    <Icon name="map" size={17} />
                  </button>
                </div>
              </div>
            </div>

            {error ? (
              <EmptyState icon="alert" title="Could not load trails" text={error}>
                <button type="button" className="btn btn-outline" onClick={() => setReloadKey((value) => value + 1)}>
                  Try again
                </button>
              </EmptyState>
            ) : loading ? (
              <div className="trail-grid">
                {Array.from({ length: 6 }).map((_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            ) : trails.length === 0 ? (
              <EmptyState
                icon="compass"
                title="No trails match those filters"
                text="Try widening your search or clearing a few filters."
              >
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              </EmptyState>
            ) : view === 'map' ? (
              <div className="explore-map-view">
                <TrailMap trails={trails} height={560} />
                <div className="map-list">
                  {trails.map((trail) => (
                    <Link key={trail._id} to={`/routes/${trail.slug || trail._id}`} className="map-list-item">
                      <span>
                        <strong>{trail.name}</strong>
                        <small>
                          {trail.region || trail.country} · {trail.distanceKm} km
                        </small>
                      </span>
                      <Icon name="chevron-right" size={18} />
                    </Link>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="trail-grid">
                  {trails.map((trail) => (
                    <TrailCard key={trail._id} trail={trail} showFavourite />
                  ))}
                </div>
                {pagination && pagination.totalPages > 1 ? (
                  <div className="pagination">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={page <= 1}
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                    >
                      <Icon name="arrow-left" size={16} /> Previous
                    </button>
                    <span>
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={!pagination.hasNext}
                      onClick={() => setPage((value) => value + 1)}
                    >
                      Next <Icon name="arrow-right" size={16} />
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
