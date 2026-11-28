const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').trim().replace(/\/+$/, '');
const BASE = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

export async function http(path, { method = 'GET', body, auth = true, ...opts } = {}) {
  const token = localStorage.getItem('sb-token');
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    ...opts,
  });

  let data = {};
  try {
    data = await res.json();
  } catch {}

  if (!res.ok) {
    if (res.status === 401 && auth) {
      localStorage.removeItem('sb-token');
      window.dispatchEvent(new Event('sb:logout'));
    }
    const e = new Error(data.message || 'Request failed');
    e.status = res.status;
    e.data = data;
    e.retryAfter = res.headers.get('Retry-After');
    throw e;
  }
  return data;
}
