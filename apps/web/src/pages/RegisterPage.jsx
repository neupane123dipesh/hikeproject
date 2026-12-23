import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageTitle } from '../hooks/usePageTitle';

export default function RegisterPage() {
  usePageTitle('Create account · TrailAtlas');
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    setBusy(true);
    try {
      const user = await register(name, email, password);
      toast.success(`Welcome to TrailAtlas, ${user.name.split(' ')[0]}!`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Save trails, track your hikes, and share local knowledge — free forever."
      footer={
        <p>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      }
    >
      {error ? (
        <p className="form-error" role="alert">
          <Icon name="alert" size={16} /> {error}
        </p>
      ) : null}

      <form className="auth-form" onSubmit={submit}>
        <label className="field">
          <span>Full name</span>
          <div className="input-with-icon">
            <Icon name="user" size={17} />
            <input
              type="text"
              autoComplete="name"
              placeholder="Aakash Sharma"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              required
            />
          </div>
        </label>
        <label className="field">
          <span>Email address</span>
          <div className="input-with-icon">
            <Icon name="mail" size={17} />
            <input
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
        </label>
        <div className="field-row">
          <label className="field">
            <span>Password</span>
            <div className="input-with-icon">
              <Icon name="lock" size={17} />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
              />
            </div>
          </label>
          <label className="field">
            <span>Confirm password</span>
            <div className="input-with-icon">
              <Icon name="lock" size={17} />
              <input
                type="password"
                autoComplete="new-password"
                placeholder="Repeat password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                minLength={8}
                required
              />
            </div>
          </label>
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
          {!busy ? <Icon name="arrow-right" size={17} /> : null}
        </button>
      </form>
      <p className="fine-print">By joining you agree to explore responsibly and leave no trace.</p>
    </AuthShell>
  );
}
