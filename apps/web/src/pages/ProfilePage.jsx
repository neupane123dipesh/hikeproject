import { useEffect, useState } from 'react';
import { formatDate, initials } from '@trail-atlas/shared';
import Icon from '../components/Icons';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    location: user?.location || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.activities(), api.favourites(), api.myTrails()])
      .then(([activityResult, favouriteResult, trailResult]) => {
        if (!active) return;
        setStats({
          hikes: activityResult.summary?.count ?? 0,
          distanceKm: activityResult.summary?.distanceKm ?? 0,
          saved: favouriteResult.items?.length ?? 0,
          published: trailResult.items?.length ?? 0,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function setField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        location: form.location.trim(),
        bio: form.bio.trim(),
        avatarUrl: form.avatarUrl.trim(),
      });
      toast.success('Profile updated');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <div className="container profile-page">
      <div className="page-hero page-hero-left">
        <div className="editor-heading">
          <div>
            <span className="eyebrow">Your account</span>
            <h1>Profile &amp; settings</h1>
            <p>Tell the TrailAtlas community a little about yourself.</p>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <aside className="panel profile-summary">
          <span className="profile-avatar">{initials(user.name)}</span>
          <h2>{user.name}</h2>
          <p className="muted">{user.email}</p>
          {user.location ? (
            <p className="profile-location">
              <Icon name="map-pin" size={15} /> {user.location}
            </p>
          ) : null}
          {user.bio ? <p className="profile-bio">{user.bio}</p> : null}
          <p className="muted-small">Member since {formatDate(user.createdAt)}</p>

          <div className="profile-stats">
            <div>
              <strong>{stats?.published ?? '—'}</strong>
              <span>Trails</span>
            </div>
            <div>
              <strong>{stats?.hikes ?? '—'}</strong>
              <span>Hikes</span>
            </div>
            <div>
              <strong>{stats?.distanceKm ?? '—'} km</strong>
              <span>Distance</span>
            </div>
            <div>
              <strong>{stats?.saved ?? '—'}</strong>
              <span>Saved</span>
            </div>
          </div>
        </aside>

        <section className="panel">
          <div className="panel-heading">
            <h2>Edit profile</h2>
          </div>
          {error ? (
            <p className="form-error" role="alert">
              <Icon name="alert" size={16} /> {error}
            </p>
          ) : null}
          <form className="auth-form" onSubmit={submit}>
            <div className="field-row">
              <label className="field">
                <span>Full name</span>
                <input name="name" type="text" value={form.name} onChange={setField} minLength={2} required />
              </label>
              <label className="field">
                <span>Location</span>
                <input name="location" type="text" value={form.location} onChange={setField} placeholder="Kathmandu, Nepal" />
              </label>
            </div>
            <label className="field">
              <span>Email</span>
              <input type="email" value={user.email} disabled />
              <small className="field-hint">Email changes are not available yet.</small>
            </label>
            <label className="field">
              <span>Avatar image URL</span>
              <input name="avatarUrl" type="url" value={form.avatarUrl} onChange={setField} placeholder="https://…" />
            </label>
            <label className="field">
              <span>Bio</span>
              <textarea name="bio" rows={4} maxLength={500} value={form.bio} onChange={setField} placeholder="Share your hiking style and favourite regions." />
            </label>
            <div className="form-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save profile'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
