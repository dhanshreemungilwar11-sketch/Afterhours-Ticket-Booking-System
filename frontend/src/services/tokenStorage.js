/*
  Keeps the session (JWT + user) in localStorage so a refresh doesn't log the
  user out.

  Trade-off, worth knowing for the interview: localStorage is readable by any
  script on the page, so an XSS bug could steal the token. An httpOnly cookie
  avoids that but needs CSRF protection and same-site backend setup. For this
  assessment we keep tokens short-lived, never render raw HTML, and log out as
  soon as the token expires.
*/

const TOKEN_KEY = 'afterhours.token';
const USER_KEY = 'afterhours.user';

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // storage can be blocked (private mode, sandboxed iframes)
  }
}

/** Reads the payload of a JWT without verifying it. Verification is the backend's job. */
export function decodeToken(token) {
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isTokenExpired(token, now = Date.now()) {
  const payload = decodeToken(token);
  if (!payload?.exp) return true;
  return payload.exp * 1000 <= now;
}

export function saveSession({ token, user }) {
  const storage = safeStorage();
  storage?.setItem(TOKEN_KEY, token);
  storage?.setItem(USER_KEY, JSON.stringify(user));
}

export function loadSession() {
  const storage = safeStorage();
  const token = storage?.getItem(TOKEN_KEY);
  const rawUser = storage?.getItem(USER_KEY);
  if (!token || !rawUser || isTokenExpired(token)) {
    clearSession();
    return null;
  }
  try {
    return { token, user: JSON.parse(rawUser) };
  } catch {
    clearSession();
    return null;
  }
}

export function getToken() {
  return safeStorage()?.getItem(TOKEN_KEY) ?? null;
}

export function clearSession() {
  const storage = safeStorage();
  storage?.removeItem(TOKEN_KEY);
  storage?.removeItem(USER_KEY);
}
