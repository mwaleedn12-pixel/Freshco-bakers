export const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? '/api/v1'
    : typeof window !== 'undefined' && window.location.port === '8000'
      ? `${window.location.origin}/api/v1`
      : 'http://localhost:8000/api/v1');

export function money(n) {
  const num = Number(n || 0);
  return 'Rs ' + num.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export async function apiFetch(path, options = {}, token = null, onUnauthorized = null) {
  const { method = 'GET', body, auth = true, timeout = 12000 } = options;
  const headers = { 'Content-Type': 'application/json' };
  if (auth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller ? controller.signal : undefined,
    });
  } catch (e) {
    if (e && e.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection.');
    }
    throw new Error('Could not reach the server. Is the backend running on localhost:8000?');
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (res.status === 204) return null;

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (data && data.detail) {
      if (typeof data.detail === 'string') message = data.detail;
      else if (Array.isArray(data.detail) && data.detail[0]?.msg) message = data.detail[0].msg;
    }
    if (res.status === 401 && onUnauthorized) onUnauthorized();
    throw new Error(message);
  }
  return data;
}
