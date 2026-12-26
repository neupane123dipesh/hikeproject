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

export const TRAIL_FEATURES = [
  { value: 'dog-friendly', label: 'Dog-friendly', group: 'accessibility' },
  { value: 'kid-friendly', label: 'Kid-friendly', group: 'accessibility' },
  { value: 'stroller-friendly', label: 'Stroller-friendly', group: 'accessibility' },
  { value: 'wheelchair-friendly', label: 'Wheelchair-friendly', group: 'accessibility' },
  { value: 'paved', label: 'Paved', group: 'accessibility' },
  { value: 'viewpoints', label: 'Viewpoints', group: 'features' },
  { value: 'waterfalls', label: 'Waterfalls', group: 'features' },
  { value: 'lakes', label: 'Lakes', group: 'features' },
  { value: 'forests', label: 'Forests', group: 'features' },
  { value: 'rivers', label: 'Rivers', group: 'features' },
  { value: 'wildlife', label: 'Wildlife', group: 'features' },
  { value: 'teahouses', label: 'Teahouses', group: 'features' },
  { value: 'historic', label: 'Historic sites', group: 'features' },
  { value: 'camping', label: 'Camping', group: 'features' },
];

export const TRAIL_FEATURE_VALUES = TRAIL_FEATURES.map((item) => item.value);
export const TRAIL_FEATURE_LABELS = Object.fromEntries(
  TRAIL_FEATURES.map((item) => [item.value, item.label]),
);

export const WAYPOINT_TYPES = [
  { value: 'viewpoint', label: 'Viewpoint' },
  { value: 'camp', label: 'Camp' },
  { value: 'water', label: 'Water source' },
  { value: 'pass', label: 'Mountain pass' },
  { value: 'summit', label: 'Summit' },
  { value: 'village', label: 'Village' },
  { value: 'teahouse', label: 'Teahouse' },
  { value: 'parking', label: 'Trailhead' },
  { value: 'landmark', label: 'Landmark' },
  { value: 'hazard', label: 'Hazard' },
];

export const WAYPOINT_TYPE_VALUES = WAYPOINT_TYPES.map((item) => item.value);
export const WAYPOINT_TYPE_LABELS = Object.fromEntries(
  WAYPOINT_TYPES.map((item) => [item.value, item.label]),
);

export const TRAIL_CONDITIONS = [
  { value: 'clear', label: 'Clear', tone: 'good' },
  { value: 'muddy', label: 'Muddy', tone: 'warn' },
  { value: 'snowy', label: 'Snowy', tone: 'info' },
  { value: 'overgrown', label: 'Overgrown', tone: 'warn' },
  { value: 'closed', label: 'Closed', tone: 'danger' },
  { value: 'hazard', label: 'Hazard', tone: 'danger' },
];

export const TRAIL_CONDITION_VALUES = TRAIL_CONDITIONS.map((item) => item.value);
export const TRAIL_CONDITION_LABELS = Object.fromEntries(
  TRAIL_CONDITIONS.map((item) => [item.value, item.label]),
);
export const TRAIL_CONDITION_TONES = Object.fromEntries(
  TRAIL_CONDITIONS.map((item) => [item.value, item.tone]),
);

export function haversineKm(lat1, lon1, lat2, lon2) {
  const values = [lat1, lon1, lat2, lon2].map(Number);
  if (values.some((value) => !Number.isFinite(value))) return null;
  const [aLat, aLon, bLat, bLon] = values;
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function relativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.round(months / 12)}y ago`;
}

const XP_BY_DIFFICULTY = {
  easy: 40,
  moderate: 80,
  hard: 130,
  expert: 180,
};

function roundXp(value) {
  return Math.max(10, Math.round(value / 5) * 5);
}

export function trailXp(trail = {}) {
  const distance = Math.max(0, Number(trail.distanceKm) || 0);
  const gain = Math.max(0, Number(trail.elevationGainM) || 0);
  const bonus = XP_BY_DIFFICULTY[trail.difficulty] ?? 60;
  return roundXp(distance * 6 + gain * 0.04 + bonus);
}

export function activityXp(activity = {}) {
  const distance = Math.max(0, Number(activity.distanceKm) || 0);
  const gain = Math.max(0, Number(activity.elevationGainM) || 0);
  const minutes = Math.max(0, Number(activity.durationSeconds) || 0) / 60;
  return roundXp(distance * 12 + gain * 0.08 + minutes * 0.4 + 25);
}

export const ADVENTURE_LEVELS = [
  { level: 1, title: 'Trail Curious', minXp: 0 },
  { level: 2, title: 'Valley Wanderer', minXp: 250 },
  { level: 3, title: 'Ridge Runner', minXp: 700 },
  { level: 4, title: 'Summit Seeker', minXp: 1400 },
  { level: 5, title: 'Himalayan Legend', minXp: 2800 },
  { level: 6, title: 'Trailblazer', minXp: 5000 },
];

export function levelForXp(totalXp = 0) {
  const xp = Math.max(0, Number(totalXp) || 0);
  let current = ADVENTURE_LEVELS[0];
  for (const level of ADVENTURE_LEVELS) {
    if (xp >= level.minXp) current = level;
  }
  const next = ADVENTURE_LEVELS.find((level) => level.level === current.level + 1) || null;
  const span = next ? next.minXp - current.minXp : 1;
  const progress = next
    ? Math.min(100, Math.round(((xp - current.minXp) / span) * 100))
    : 100;
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    xp,
    next: next ? { level: next.level, title: next.title, minXp: next.minXp } : null,
    progress,
    xpToNext: next ? Math.max(0, next.minXp - xp) : 0,
  };
}

export function computeAchievements({
  activities = [],
  favouritesCount = 0,
  trailsPublished = 0,
} = {}) {
  const count = activities.length;
  const totalDistance = activities.reduce(
    (sum, activity) => sum + (Number(activity.distanceKm) || 0),
    0,
  );
  const totalElevation = activities.reduce(
    (sum, activity) => sum + (Number(activity.elevationGainM) || 0),
    0,
  );
  const longestDistance = activities.reduce(
    (max, activity) => Math.max(max, Number(activity.distanceKm) || 0),
    0,
  );

  const list = [
    {
      id: 'first-step',
      title: 'First Step',
      description: 'Log your first hike',
      icon: 'flag',
      progress: Math.min(count, 1),
      goal: 1,
    },
    {
      id: 'weekend-warrior',
      title: 'Weekend Warrior',
      description: 'Log 5 hikes',
      icon: 'mountain',
      progress: Math.min(count, 5),
      goal: 5,
    },
    {
      id: 'century-club',
      title: 'Century Club',
      description: 'Walk 100 km in total',
      icon: 'route',
      progress: Math.min(Math.round(totalDistance), 100),
      goal: 100,
      unit: 'km',
    },
    {
      id: 'sky-high',
      title: 'Sky High',
      description: 'Climb 5,000 m in total',
      icon: 'elevation',
      progress: Math.min(Math.round(totalElevation), 5000),
      goal: 5000,
      unit: 'm',
    },
    {
      id: 'big-day',
      title: 'Big Day Out',
      description: 'Log a single hike of 15 km or more',
      icon: 'compass',
      progress: Math.min(Math.round(longestDistance), 15),
      goal: 15,
      unit: 'km',
    },
    {
      id: 'trail-collector',
      title: 'Trail Collector',
      description: 'Save 3 trails for later',
      icon: 'heart',
      progress: Math.min(favouritesCount, 3),
      goal: 3,
    },
    {
      id: 'storyteller',
      title: 'Storyteller',
      description: 'Publish a trail for the community',
      icon: 'edit',
      progress: Math.min(trailsPublished, 1),
      goal: 1,
    },
  ];

  return list.map((item) => ({
    ...item,
    unlocked: item.progress >= item.goal,
    percent: Math.min(100, Math.round((item.progress / item.goal) * 100)),
  }));
}


export const EMERGENCY_CONTACTS = [
  {
    id: 'police',
    label: 'Nepal Police',
    number: '100',
    tel: '100',
    description: 'National police emergency line',
  },
  {
    id: 'ambulance',
    label: 'Ambulance',
    number: '102',
    tel: '102',
    description: 'Medical emergency and ambulance dispatch',
  },
  {
    id: 'fire',
    label: 'Fire & rescue',
    number: '101',
    tel: '101',
    description: 'Fire and rescue services',
  },
  {
    id: 'tourist-police',
    label: 'Tourist Police hotline',
    number: '1144',
    tel: '1144',
    description: 'Toll-free tourist police assistance',
  },
  {
    id: 'tourist-police-kathmandu',
    label: 'Tourist Police Kathmandu',
    number: '+977-1-5347041',
    tel: '+97715347041',
    description: 'Bhrikutimandap headquarters',
  },
  {
    id: 'hra',
    label: 'Himalayan Rescue Association',
    number: '+977-1-4440292',
    tel: '+97714440292',
    description: 'Mountain medicine and rescue advice (Kathmandu)',
  },
];

export const GUIDE_PLACE_TYPES = [
  { value: 'stay', label: 'Stays', singular: 'Stay', icon: 'bed' },
  { value: 'food', label: 'Eat & drink', singular: 'Local bite', icon: 'utensils' },
  { value: 'activity', label: 'Things to do', singular: 'Activity', icon: 'compass' },
];

export const GUIDE_PLACE_TYPE_LABELS = Object.fromEntries(
  GUIDE_PLACE_TYPES.map((item) => [item.value, item.label]),
);

export function routeMetrics(coordinates = []) {
  const points = coordinates
    .map((point) => ({
      latitude: Number(point.latitude),
      longitude: Number(point.longitude),
      elevation: Number.isFinite(Number(point.elevation)) && point.elevation !== null && point.elevation !== ''
        ? Number(point.elevation)
        : null,
    }))
    .filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));

  const cumulative = [0];
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];
    const segment = haversineKm(
      previous.latitude,
      previous.longitude,
      current.latitude,
      current.longitude,
    );
    cumulative.push(cumulative[index - 1] + (segment ?? 0));
  }

  return { points, cumulative, totalKm: cumulative[cumulative.length - 1] || 0 };
}

export function projectOntoRoute(coordinates = [], latitude, longitude) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  const { points, cumulative, totalKm } = routeMetrics(coordinates);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !points.length) return null;

  if (points.length === 1) {
    const distance = haversineKm(lat, lng, points[0].latitude, points[0].longitude) ?? 0;
    return {
      nearestPoint: { latitude: points[0].latitude, longitude: points[0].longitude },
      nearestIndex: 0,
      segmentIndex: 0,
      alongKm: 0,
      totalKm: 0,
      remainingKm: 0,
      progressPercent: 0,
      distanceFromRouteKm: distance,
    };
  }

  const latRadians = (lat * Math.PI) / 180;
  const kmPerLon = 111.32 * Math.cos(latRadians);
  const kmPerLat = 110.574;
  let best = null;

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const ax = (start.longitude - lng) * kmPerLon;
    const ay = (start.latitude - lat) * kmPerLat;
    const bx = (end.longitude - lng) * kmPerLon;
    const by = (end.latitude - lat) * kmPerLat;
    const dx = bx - ax;
    const dy = by - ay;
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared > 0
      ? Math.min(1, Math.max(0, -(ax * dx + ay * dy) / lengthSquared))
      : 0;
    const nearestX = ax + dx * t;
    const nearestY = ay + dy * t;
    const distance = Math.hypot(nearestX, nearestY);

    if (!best || distance < best.distance) {
      best = {
        distance,
        index,
        t,
        point: {
          latitude: start.latitude + (end.latitude - start.latitude) * t,
          longitude: start.longitude + (end.longitude - start.longitude) * t,
        },
      };
    }
  }

  const segmentKm = cumulative[best.index + 1] - cumulative[best.index];
  const alongKm = cumulative[best.index] + segmentKm * best.t;
  const progressPercent = totalKm > 0 ? Math.min(100, Math.max(0, (alongKm / totalKm) * 100)) : 0;

  return {
    nearestPoint: best.point,
    nearestIndex: best.t >= 0.5 ? best.index + 1 : best.index,
    segmentIndex: best.index,
    alongKm,
    totalKm,
    remainingKm: Math.max(0, totalKm - alongKm),
    progressPercent,
    distanceFromRouteKm: best.distance,
  };
}

export function formatElapsed(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  const pad = (value) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${pad(minutes)}:${pad(rest)}`;
}

export function buildTrailChecklist(trail = {}) {
  const items = [];
  const seen = new Set();

  function add(item) {
    const label = String(item.label || '').trim();
    const key = label.toLowerCase();
    if (!label || seen.has(key)) return;
    seen.add(key);
    items.push({
      id: `${item.kind || 'item'}-${items.length}`,
      kind: item.kind || 'custom',
      label,
      done: false,
      doneAt: null,
      ...(item.waypointIndex !== undefined ? { waypointIndex: item.waypointIndex } : {}),
    });
  }

  const waypointNames = new Set();
  (trail.waypoints || []).slice(0, 8).forEach((waypoint, index) => {
    if (waypoint?.name) {
      waypointNames.add(String(waypoint.name).trim().toLowerCase());
      add({ kind: 'waypoint', waypointIndex: index, label: `Reach ${waypoint.name}` });
    }
  });
  (trail.highlights || []).slice(0, 4).forEach((highlight) => {
    if (waypointNames.has(String(highlight).trim().toLowerCase())) return;
    add({ kind: 'highlight', label: `See ${highlight}` });
  });
  add({ kind: 'prep', label: 'Pack water, snacks & warm layers' });
  add({ kind: 'prep', label: 'Share your live trek with a friend' });
  return items;
}

export function guidePlaceChecklistLabel(place = {}) {
  const name = String(place.name || '').trim();
  if (!name) return '';
  if (place.type === 'stay') return `Stay at ${name}`;
  if (place.type === 'food') return `Eat at ${name}`;
  return `Visit ${name}`;
}

export function checklistProgress(items = []) {
  const total = Array.isArray(items) ? items.length : 0;
  const done = Array.isArray(items) ? items.filter((item) => item.done).length : 0;
  return {
    total,
    done,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}
