export const API_DEFAULTS = {
  port: 4000,
};

export const DIFFICULTIES = [
  { value: 'easy', label: 'Easy', description: 'Gentle gradients, suitable for most walkers' },
  { value: 'moderate', label: 'Moderate', description: 'Some climbing and uneven terrain' },
  { value: 'hard', label: 'Hard', description: 'Long days and significant elevation gain' },
  { value: 'expert', label: 'Expert', description: 'High altitude or technical mountain terrain' },
];

export const DIFFICULTY_LABELS = Object.fromEntries(
  DIFFICULTIES.map((item) => [item.value, item.label]),
);

export const ROUTE_TYPES = [
  { value: 'loop', label: 'Loop' },
  { value: 'out-and-back', label: 'Out and back' },
  { value: 'point-to-point', label: 'Point to point' },
];

export const ROUTE_TYPE_LABELS = Object.fromEntries(
  ROUTE_TYPES.map((item) => [item.value, item.label]),
);

export function formatDistance(kilometres) {
  if (!Number.isFinite(kilometres)) return '—';
  return kilometres >= 100
    ? `${Math.round(kilometres)} km`
    : `${Number(kilometres.toFixed(1))} km`;
}

export function formatDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—';
  const total = Math.round(minutes);
  if (total < 60) return `${total} min`;

  const hours = Math.floor(total / 60);
  if (hours < 24) {
    const rest = total % 60;
    return rest ? `${hours}h ${rest}m` : `${hours}h`;
  }

  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `${days}d ${restHours}h` : `${days}d`;
}

export function formatSeconds(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  return formatDuration(Math.round(seconds / 60));
}

export function formatElevation(metres) {
  if (!Number.isFinite(metres)) return '—';
  return `${Math.round(metres).toLocaleString('en-US')} m`;
}

export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', options);
}

export function initials(name = '') {
  return String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'TA';
}

export function statusLabel(status) {
  return String(status || '')
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
