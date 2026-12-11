/*
  Turns any failed request into one readable message.
  The backend sends { error: { code, message } } (see docs/API_CONTRACT.md).
*/

export function getErrorCode(error) {
  return error?.response?.data?.error?.code ?? null;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;

  // No response at all: the server is down or the network dropped.
  if (error.request && !error.response) {
    return 'Can’t reach the server. Check your connection and try again.';
  }

  const status = error.response?.status;
  const apiMessage = error.response?.data?.error?.message;
  if (apiMessage) return apiMessage;
  if (status === 401) return 'Your session has ended. Please log in again.';
  if (status === 403) return 'You don’t have permission to do that.';
  if (status === 404) return 'We couldn’t find what you were looking for.';
  if (status >= 500) return 'The server had a problem. Please try again in a moment.';
  return fallback;
}
