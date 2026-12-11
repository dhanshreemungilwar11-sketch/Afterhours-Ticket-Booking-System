import axios from 'axios';
import { API_BASE_URL, IS_MOCK } from './config';
import { getToken } from './tokenStorage';
import { mockAdapter } from './mock/mockAdapter';

/** Fired when the backend says the token is no longer valid. AuthContext listens and logs out. */
export const SESSION_EXPIRED_EVENT = 'afterhours:session-expired';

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
  (response) => response,
  (error) => {
    const isAuthRequest = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthRequest) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);
