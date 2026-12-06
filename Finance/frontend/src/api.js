import config from './config.js';

export class ApiError extends Error {
  constructor(status, code, message, body) {
    super(message);
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${config.apiBase}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach backend');
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.error?.code || 'HTTP_ERROR', body?.error?.message || res.statusText, body);
  return body;
}

export const api = {
  list: () => request(`/${config.resource}`),
  create: (payload) => request(`/${config.resource}`, { method: 'POST', body: JSON.stringify(payload) }),
};
