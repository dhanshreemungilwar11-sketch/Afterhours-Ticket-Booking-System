import { AxiosError } from 'axios';
import { MockHttpError, routes } from './mockHandlers';

/*
  An axios adapter that answers requests from the in-browser mock instead of
  the network. Swapping it out (VITE_API_MODE=live) is the only change needed
  to use the real backend.
*/

const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 350;

function matchRoute(method, path) {
  for (const [routeMethod, pattern, handler] of routes) {
    if (routeMethod !== method) continue;
    const routeParts = pattern.split('/');
    const pathParts = path.split('/');
    if (routeParts.length !== pathParts.length) continue;
    const params = {};
    const matches = routeParts.every((part, i) => {
      if (part.startsWith(':')) {
        params[part.slice(1)] = decodeURIComponent(pathParts[i]);
        return true;
      }
      return part === pathParts[i];
    });
    if (matches) return { handler, params };
  }
  return null;
}

export async function mockAdapter(config) {
  await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));

  const method = (config.method || 'get').toLowerCase();
  const path = (config.url || '').split('?')[0].replace(/\/$/, '');
  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : config.data;
  const headers = typeof config.headers?.toJSON === 'function' ? config.headers.toJSON() : config.headers;

  const respond = (status, data) => ({ data, status, statusText: String(status), headers: {}, config, request: {} });

  let result;
  try {
    const match = matchRoute(method, path);
    if (!match) throw new MockHttpError(404, 'NOT_FOUND', `No mock route for ${method.toUpperCase()} ${path}`);
    result = match.handler({ headers, params: config.params, body, ...match.params });
  } catch (error) {
    if (!(error instanceof MockHttpError)) throw error;
    // Same error envelope as the real API.
    const response = respond(error.status, { success: false, code: error.code, message: error.message });
    throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config, {}, response);
  }
  // Same success envelope as the real API.
  const envelope = { success: true, message: 'OK', data: result.data };
  if (result.meta) envelope.meta = result.meta;
  return respond(result.status, envelope);
}
