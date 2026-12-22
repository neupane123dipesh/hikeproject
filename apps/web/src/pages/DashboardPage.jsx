import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DIFFICULTY_LABELS,
  formatDate,
  formatElevation,
  formatSeconds,
} from '@trail-atlas/shared';
import Icon from '../components/Icons';
import TrailCard from '../components/TrailCard';
import EmptyState, { PageLoader } from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api, assetUrl } from '../services/api';

function emptyActivityForm() {
  return {
    title: '',
    trail: '',
    startedAt: new Date().toISOString().slice(0, 10),
    distanceKm: '',
    elevationGainM: '',
    durationMinutes: '',
    notes: '',
  };
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState([]);
  const [summary, setSummary] = useState(null);
  const [favourites, setFavourites] = useState([]);
  const [myTrails, setMyTrails] = useState([]);
  const [allTrails, setAllTrails] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyActivityForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function refreshActivities() {
    const result = await api.activities();
    setActivities(result.items || []);
    setSummary(result.summary || null);
  }

  useEffect(() => {
    let active = true;
    Promise.all([api.activities(), api.favourites(), api.myTrails(), api.trails({ limit: 50 })])
      .then(([activityResult, favouriteResult, myTrailResult, trailResult]) => {
        if (!active) return;
        setActivities(activityResult.items || []);
        setSummary(activityResult.summary || null);
        setFavourites(favouriteResult.items || []);
        setMyTrails(myTrailResult.items || []);
        setAllTrails(trailResult.items || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const trailOptions = useMemo(() => {
    const seen = new Map();
    for (const trail of [...allTrails, ...myTrails]) {
      if (trail?._id && !seen.has(trail._id)) seen.set(trail._id, trail);
    }
    return [...seen.values()];
  }, [allTrails, myTrails]);

  function setField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function addActivity(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createActivity({
        title: form.title,
        trail: form.trail || undefined,
        startedAt: new Date(form.startedAt).toISOString(),
        distanceKm: Number(form.distanceKm) || 0,
        elevationGainM: Number(form.elevationGainM) || 0,
        durationSeconds: Math.round((Number(form.durationMinutes) || 0) * 60),
        notes: form.notes || undefined,
      });
      await refreshActivities();
      setForm(emptyActivityForm());
      setShowForm(false);
      toast.success('Hike logged — nice work!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteActivity(id) {
    if (!window.confirm('Delete this activity?')) return;
    try {
      await api.deleteActivity(id);
      await refreshActivities();
      toast.success('Activity deleted');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function deleteTrail(trail) {
    if (!window.confirm(`Delete "${trail.name}" permanently?`)) return;
    try {
      await api.deleteTrail(trail._id);
      setMyTrails((current) => current.filter((item) => item._id !== trail._id));
      toast.success('Trail deleted');
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (loading) return <PageLoader label="Loading your dashboard…" />;

  const firstName = user?.name?.split(' ')[0] || 'hiker';
  const activityCount = summary?.count ?? activities.length;
  const totalDistance = summary?.distanceKm ?? 0;
  const totalElevation = summary?.elevationGainM ?? 0;

  return (
    <div className="container dashboard-page">
      <div className="dashboard-head">
        <div>
          <span className="eyebrow">Your base camp</span>
          <h1>Welcome back, {firstName}.</h1>
          <p>Track your adventures, revisit saved trails, and share new routes with the community.</p>
        </div>
        <div className="dashboard-head-actions">
          <button type="button" className="btn btn-primary" onClick={() => setShowForm((open) => !open)}>
            <Icon name={showForm ? 'close' : 'plus'} size={17} /> {showForm ? 'Cancel' : 'Log a hike'}
          </button>
          <Link className="btn btn-outline" to="/create-trail">
            Publish a trail
          </Link>
        </div>
      </div>

      {error ? <p className="form-error">{error}</p> : null}

      <div className="stat-cards">
        <article className="stat-card">
          <span className="stat-card-icon forest"><Icon name="route" size={21} /></span>
          <div>
            <strong>{Number(totalDistance).toFixed(1)} km</strong>
            <span>Total distance</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card-icon clay"><Icon name="flag" size={21} /></span>
          <div>
            <strong>{activityCount}</strong>
            <span>Hikes logged</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card-icon moss"><Icon name="elevation" size={21} /></span>
          <div>
            <strong>{formatElevation(totalElevation)}</strong>
            <span>Elevation climbed</span>
          </div>
        </article>
        <article className="stat-card">
          <span className="stat-card-icon sun"><Icon name="heart" size={21} /></span>
          <div>
            <strong>{favourites.length}</strong>
            <span>Saved trails</span>
          </div>
        </article>
      </div>

      {showForm ? (
        <section className="panel activity-form-panel">
          <div className="panel-heading">
            <h2>Log a hike</h2>
            <span className="muted-small">Add a past or planned adventure</span>
          </div>
          <form className="form-grid-3" onSubmit={addActivity}>
            <label className="field span-2">
              <span>Activity title *</span>
              <input
                name="title"
                type="text"
                placeholder="Sunday ridge walk"
                value={form.title}
                onChange={setField}
                required
              />
            </label>
            <label className="field">
              <span>Trail (optional)</span>
              <select name="trail" value={form.trail} onChange={setField}>
                <option value="">Not linked to a trail</option>
                {trailOptions.map((trail) => (
                  <option key={trail._id} value={trail._id}>
                    {trail.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Date *</span>
              <input name="startedAt" type="date" value={form.startedAt} onChange={setField} required />
            </label>
            <label className="field">
              <span>Distance (km)</span>
              <input name="distanceKm" type="number" min="0" step="0.1" placeholder="8.5" value={form.distanceKm} onChange={setField} />
            </label>
            <label className="field">
              <span>Elevation gain (m)</span>
              <input name="elevationGainM" type="number" min="0" placeholder="450" value={form.elevationGainM} onChange={setField} />
            </label>
            <label className="field">
              <span>Duration (minutes)</span>
              <input name="durationMinutes" type="number" min="0" placeholder="180" value={form.durationMinutes} onChange={setField} />
            </label>
            <label className="field span-3">
              <span>Notes</span>
              <textarea name="notes" rows={2} placeholder="How did it go?" value={form.notes} onChange={setField} />
            </label>
            <div className="form-actions span-3">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save activity'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading">
            <h2>Your hikes</h2>
            <span className="muted-small">{activityCount} total</span>
          </div>
          {activities.length ? (
            <div className="activity-list">
              {activities.map((activity) => (
                <article key={activity._id} className="activity-row">
                  <span className="activity-icon"><Icon name="mountain" size={20} /></span>
                  <div className="activity-main">
                    <strong>{activity.title}</strong>
                    <small>
                      {formatDate(activity.startedAt)}
                      {activity.trail?.name ? ` · ${activity.trail.name}` : ''}
                    </small>
                    {activity.notes ? <p>{activity.notes}</p> : null}
                  </div>
                  <div className="activity-stats">
                    <span>{activity.distanceKm ? `${activity.distanceKm} km` : '—'}</span>
                    <span>{activity.elevationGainM ? `${activity.elevationGainM} m` : '—'}</span>
                    <span>{formatSeconds(activity.durationSeconds)}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => deleteActivity(activity._id)}
                    aria-label="Delete activity"
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="route"
              title="No hikes logged yet"
              text="Log your first adventure and start building your trail history."
            >
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
                <Icon name="plus" size={16} /> Log a hike
              </button>
            </EmptyState>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Your published trails</h2>
            <Link className="link-button" to="/create-trail">
              New trail
            </Link>
          </div>
          {myTrails.length ? (
            <div className="my-trail-list">
              {myTrails.map((trail) => {
                const image = assetUrl(trail.coverImage || trail.coverImageUrl || trail.photos?.[0]);
                return (
                  <article key={trail._id} className="my-trail-row">
                    <Link className="my-trail-thumb" to={`/routes/${trail.slug || trail._id}`}>
                      {image ? <img src={image} alt="" /> : <Icon name="mountain" size={20} />}
                    </Link>
                    <div className="my-trail-info">
                      <Link to={`/routes/${trail.slug || trail._id}`}>
                        <strong>{trail.name}</strong>
                      </Link>
                      <small>
                        {DIFFICULTY_LABELS[trail.difficulty] || trail.difficulty} · {trail.distanceKm} km ·{' '}
                        {trail.published ? 'Published' : 'Draft'}
                      </small>
                    </div>
                    <div className="row-actions">
                      <Link className="icon-button" to={`/routes/${trail.slug || trail._id}/edit`} aria-label="Edit trail">
                        <Icon name="edit" size={16} />
                      </Link>
                      <button
                        type="button"
                        className="icon-button danger"
                        onClick={() => deleteTrail(trail)}
                        aria-label="Delete trail"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon="flag"
              title="No trails published yet"
              text="Share your local knowledge and publish your first route."
            >
              <Link className="btn btn-primary btn-sm" to="/create-trail">
                <Icon name="plus" size={16} /> Publish a trail
              </Link>
            </EmptyState>
          )}
        </section>
      </div>

      <section className="dashboard-saved">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Wish list</span>
            <h2>Saved trails</h2>
          </div>
          <Link className="btn btn-outline btn-sm" to="/routes">
            Find more trails <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        {favourites.length ? (
          <div className="trail-grid">
            {favourites.map((favourite) => (
              <TrailCard
                key={favourite._id}
                trail={favourite.trail}
                showFavourite
                isFavourite
                onFavouriteChange={(saved) => {
                  if (!saved) setFavourites((current) => current.filter((item) => item._id !== favourite._id));
                }}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="heart"
            title="Nothing saved yet"
            text="Tap the heart on any trail to keep it here for later."
          >
            <Link className="btn btn-primary btn-sm" to="/routes">
              Explore routes
            </Link>
          </EmptyState>
        )}
      </section>
    </div>
  );
}
