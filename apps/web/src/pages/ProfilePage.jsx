import { useEffect, useState } from 'react';
import { formatDate, initials } from '@trail-atlas/shared';
import Icon from '../components/Icons';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { api } from '../services/api';
import { usePageTitle } from '../hooks/usePageTitle';

export default function ProfilePage() {
  usePageTitle('Profile · TrailAtlas');
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    name: user?.name || '',
    location: user?.location || '',
    bio: user?.bio || '',
    avatarUrl: user?.avatarUrl || '',
    emergencyContactName: user?.emergencyContactName || '',
    emergencyContactPhone: user?.emergencyContactPhone || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');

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

  function setPasswordField(event) {
    setPasswordForm((current) => ({ ...current, [event.target.name]: event.target.value }));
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
        emergencyContactName: form.emergencyContactName.trim(),
        emergencyContactPhone: form.emergencyContactPhone.trim(),
      });
      toast.success('Profile updated');
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function submitPassword(event) {
    event.preventDefault();
    setPasswordError('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setPasswordBusy(true);
    try {
      await api.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated');
    } catch (err) {
      setPasswordError(err.message);
      toast.error(err.message);
    } finally {
      setPasswordBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="container profile-page">
      <div className="page-hero page-hero-left">
        <div className="editor-heading">
          <div>
            <h1>Profile &amp; settings</h1>
            <p>Keep your hiker details and emergency contact current.</p>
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

        <div className="profile-panels">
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
              <div className="field-row">
                <label className="field">
                  <span>Emergency contact name</span>
                  <input
                    name="emergencyContactName"
                    type="text"
                    maxLength={80}
                    value={form.emergencyContactName}
                    onChange={setField}
                    placeholder="Who should we call in an emergency?"
                  />
                </label>
                <label className="field">
                  <span>Emergency contact phone</span>
                  <input
                    name="emergencyContactPhone"
                    type="tel"
                    maxLength={40}
                    value={form.emergencyContactPhone}
                    onChange={setField}
                    placeholder="+977 98…"
                  />
                  <small className="field-hint">Used by SOS shortcuts in Trek Mode.</small>
                </label>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={saving}>
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel">
            <div className="panel-heading">
              <h2>Change password</h2>
              <span className="muted-small">Use at least 8 characters</span>
            </div>
            {passwordError ? (
              <p className="form-error" role="alert">
                <Icon name="alert" size={16} /> {passwordError}
              </p>
            ) : null}
            <form className="auth-form" onSubmit={submitPassword}>
              <label className="field">
                <span>Current password</span>
                <div className="input-with-icon">
                  <Icon name="lock" size={17} />
                  <input
                    name="currentPassword"
                    type="password"
                    autoComplete="current-password"
                    value={passwordForm.currentPassword}
                    onChange={setPasswordField}
                    required
                  />
                </div>
              </label>
              <div className="field-row">
                <label className="field">
                  <span>New password</span>
                  <div className="input-with-icon">
                    <Icon name="lock" size={17} />
                    <input
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={passwordForm.newPassword}
                      onChange={setPasswordField}
                      required
                    />
                  </div>
                </label>
                <label className="field">
                  <span>Confirm new password</span>
                  <div className="input-with-icon">
                    <Icon name="lock" size={17} />
                    <input
                      name="confirmPassword"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={passwordForm.confirmPassword}
                      onChange={setPasswordField}
                      required
                    />
                  </div>
                </label>
              </div>
              <div className="form-actions">
                <button className="btn btn-outline" type="submit" disabled={passwordBusy}>
                  {passwordBusy ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
