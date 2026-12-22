import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icons';
import { api } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export default function FavouriteButton({
  trailId,
  initial = false,
  onChange,
  className = '',
  label = '',
  savedLabel = '',
}) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle(event) {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;

    if (!user) {
      toast.info('Sign in to save trails to your collection');
      navigate('/login');
      return;
    }

    const next = !saved;
    setSaved(next);
    setBusy(true);
    try {
      if (next) await api.favourite(trailId);
      else await api.unfavourite(trailId);
      onChange?.(next);
      toast.success(next ? 'Saved to your trails' : 'Removed from saved trails');
    } catch (error) {
      setSaved(!next);
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className={`favourite-button ${saved ? 'is-saved' : ''} ${label ? 'is-labeled' : ''} ${className}`}
      onClick={toggle}
      disabled={busy}
      aria-label={saved ? 'Remove from saved trails' : 'Save this trail'}
      aria-pressed={saved}
    >
      <Icon name="heart" size={18} filled={saved} />
      {label ? <span>{saved ? savedLabel || label : label}</span> : null}
    </button>
  );
}
