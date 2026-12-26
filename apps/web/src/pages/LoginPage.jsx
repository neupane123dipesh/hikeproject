import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Icon from '../components/Icons';
import AuthShell from '../components/AuthShell';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { usePageTitle } from '../hooks/usePageTitle';

export default function LoginPage() {
  usePageTitle('Sign in · TrailAtlas');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function fillDemo() {
    setEmail('demo@trailatlas.app');
    setPassword('demo12345');
    setError('');
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Sign in to save routes, log hikes, and pick up where you left off."
      footer={
        <p>
          New to TrailAtlas? <Link to="/register">Create a free account</Link>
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
        <label className="field">
          <span>Password</span>
          <div className="input-with-icon">
            <Icon name="lock" size={17} />
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
        </label>
        <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
          {!busy ? <Icon name="arrow-right" size={17} /> : null}
        </button>
      </form>

      <div className="demo-box">
        <div>
          <strong>Just exploring?</strong>
          <span>Use the demo account to try everything.</span>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={fillDemo}>
          Fill demo login
        </button>
      </div>
    </AuthShell>
  );
}
