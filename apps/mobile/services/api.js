import * as SecureStore from 'expo-secure-store';

const baseUrl = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

async function request(path, options = {}) {
  const token = await SecureStore.getItemAsync('trailatlas_token');
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.message || `Request failed with status ${response.status}`);
  return payload;
}

export const mobileApi = {
  baseUrl,
  trails: (params = {}) => request(`/api/trails${params.search || params.difficulty ? `?${new URLSearchParams(params)}` : ''}`),
  trail: (id) => request(`/api/trails/${id}`),
  createTrail: (body) => request('/api/trails', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/api/auth/me'),
  favourite: (trailId) => request(`/api/favourites/${trailId}`, { method: 'PUT' }),
  unfavourite: (trailId) => request(`/api/favourites/${trailId}`, { method: 'DELETE' }),
  activities: () => request('/api/activities'),
  createActivity: (body) => request('/api/activities', { method: 'POST', body: JSON.stringify(body) }),
};

export async function saveToken(token) { await SecureStore.setItemAsync('trailatlas_token', token); }
export async function clearToken() { await SecureStore.deleteItemAsync('trailatlas_token'); }
