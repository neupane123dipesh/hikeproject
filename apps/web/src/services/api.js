import { createApiClient } from '@trail-atlas/api-client';

const baseUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const client = createApiClient(baseUrl);

export const TOKEN_KEY = 'trailatlas_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function request(path, options = {}) {
  const token = getToken();
  return client.request(path, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
}

export function assetUrl(url) {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  return `${baseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function queryString(params = {}) {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== '',
  );
  return entries.length ? `?${new URLSearchParams(entries).toString()}` : '';
}

export const api = {
  baseUrl,
  health: () => client.getHealth(),

  trails: (params) => request(`/api/trails${queryString(params)}`),
  featuredTrails: () => request('/api/trails/featured'),
  trailMeta: () => request('/api/trails/meta'),
  trail: (idOrSlug) => request(`/api/trails/${encodeURIComponent(idOrSlug)}`),
  createTrail: (body) => request('/api/trails', { method: 'POST', body: JSON.stringify(body) }),
  updateTrail: (idOrSlug, body) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteTrail: (idOrSlug) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}`, { method: 'DELETE' }),
  uploadTrailPhoto: (idOrSlug, file) => {
    const form = new FormData();
    form.append('photo', file);
    return request(`/api/trails/${encodeURIComponent(idOrSlug)}/photos`, { method: 'POST', body: form });
  },
  removeTrailPhoto: (idOrSlug, photoUrl) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}/photos`, {
      method: 'DELETE',
      body: JSON.stringify({ photoUrl }),
    }),

  trailReports: (idOrSlug) => request(`/api/trails/${encodeURIComponent(idOrSlug)}/reports`),
  createTrailReport: (idOrSlug, body) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}/reports`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteTrailReport: (idOrSlug, reportId) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}/reports/${reportId}`, {
      method: 'DELETE',
    }),
  trailWeather: (idOrSlug) => request(`/api/trails/${encodeURIComponent(idOrSlug)}/weather`),
  trailGuide: (idOrSlug) => request(`/api/trails/${encodeURIComponent(idOrSlug)}/guide`),
  trailGpxUrl: (idOrSlug) => `${baseUrl}/api/trails/${encodeURIComponent(idOrSlug)}/gpx`,

  trailReviews: (idOrSlug) => request(`/api/trails/${encodeURIComponent(idOrSlug)}/reviews`),
  upsertReview: (idOrSlug, body) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteReview: (idOrSlug, reviewId) =>
    request(`/api/trails/${encodeURIComponent(idOrSlug)}/reviews/${reviewId}`, { method: 'DELETE' }),

  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/api/auth/me'),
  updateMe: (body) => request('/api/auth/me', { method: 'PATCH', body: JSON.stringify(body) }),
  changePassword: (body) =>
    request('/api/auth/password', { method: 'PATCH', body: JSON.stringify(body) }),

  favourites: () => request('/api/favourites'),
  favourite: (trailId) => request(`/api/favourites/${trailId}`, { method: 'PUT' }),
  unfavourite: (trailId) => request(`/api/favourites/${trailId}`, { method: 'DELETE' }),

  activeTrek: (trail) => request(`/api/treks/active${queryString({ trail })}`),
  startTrek: (body) => request('/api/treks', { method: 'POST', body: JSON.stringify(body) }),
  updateTrek: (id, body) =>
    request(`/api/treks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  completeTrek: (id, body) =>
    request(`/api/treks/${id}/complete`, { method: 'POST', body: JSON.stringify(body) }),
  sendTrekSos: (id, body) =>
    request(`/api/treks/${id}/sos`, { method: 'POST', body: JSON.stringify(body) }),

  activities: () => request('/api/activities'),
  createActivity: (body) =>
    request('/api/activities', { method: 'POST', body: JSON.stringify(body) }),
  updateActivity: (id, body) =>
    request(`/api/activities/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteActivity: (id) => request(`/api/activities/${id}`, { method: 'DELETE' }),

  userProfile: (id) => request(`/api/users/${id}`),
  myTrails: () => request('/api/users/me/trails'),
};
