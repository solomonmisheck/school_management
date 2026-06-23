// Thin fetch wrapper. Attaches the JWT from localStorage and parses JSON,
// throwing on non-2xx responses so callers can try/catch.
const TOKEN_KEY = 'lms_token';

// Backend base URL. Calls go straight to the Express API (CORS is enabled on
// the server), so no dev proxy is involved. Override with VITE_API_URL.
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data;
}
