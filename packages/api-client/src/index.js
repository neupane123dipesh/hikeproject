export class ApiError extends Error {
  constructor(message, { status = 0, details = null, payload = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.payload = payload;
  }
}

function buildUrl(baseUrl, path) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${String(baseUrl).replace(/\/$/, '')}${path}`;
}

export function createApiClient(baseUrl) {
  async function request(path, options = {}) {
    const { body, headers = {}, ...rest } = options;
    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

    let response;
    try {
      response = await fetch(buildUrl(baseUrl, path), {
        ...rest,
        body,
        headers: {
          ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
        },
      });
    } catch {
      throw new ApiError('Could not reach the server. Check your connection and try again.', { status: 0 });
    }

    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = { message: text };
      }
    }

    if (!response.ok) {
      throw new ApiError(payload?.message || `Request failed with status ${response.status}`, {
        status: response.status,
        details: payload?.details || null,
        payload,
      });
    }

    return payload;
  }

  return {
    baseUrl,
    request,
    getHealth: () => request('/api/health'),
  };
}
