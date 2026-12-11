import axios from 'axios';
import { API_BASE_URL, IS_MOCK } from './config';
import { getToken } from './tokenStorage';
import { mockAdapter } from './mock/mockAdapter';

/** Fired when the backend says the token is no longer valid. AuthContext listens and logs out. */
export const SESSION_EXPIRED_EVENT = 'afterhours:session-expired';

/**
 * The API wraps every success as { success, message, data, meta? }.
 * This puts `data` where axios callers expect it (response.data), and keeps
 * meta (pagination) and message alongside, so services stay one-liners.
 */
export function unwrapEnvelope(response) {
  const body = response.data;
  if (body && typeof body === 'object' && body.success === true && 'data' in body) {
    response.meta = body.meta;
    response.message = body.message;
    response.data = body.data;
  }
  return response;
}

/*
  The single HTTP client for the app. In mock mode the requests go to the
  in-browser mock through an axios adapter, so every service and component
  runs exactly the same code in both modes.
*/
export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
  ...(IS_MOCK ? { adapter: mockAdapter } : {}),
});

httpClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

httpClient.interceptors.response.use(
  unwrapEnvelope,
  (error) => {
    const isAuthRequest = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthRequest) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);
