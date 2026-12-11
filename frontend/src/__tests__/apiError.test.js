import { describe, expect, it } from 'vitest';
import { getErrorCode, getErrorMessage } from '../services/apiError';

describe('getErrorMessage', () => {
  it('uses the message from the API error body', () => {
    // The API's error envelope: { success: false, code, message }
    const error = { response: { status: 409, data: { success: false, code: 'EVENT_CODE_TAKEN', message: 'Code taken.' } } };
    expect(getErrorMessage(error)).toBe('Code taken.');
    expect(getErrorCode(error)).toBe('EVENT_CODE_TAKEN');
  });

  it('explains a network failure (request sent, no response)', () => {
    expect(getErrorMessage({ request: {} })).toMatch(/can’t reach the server/i);
  });

  it('falls back to a status-based message', () => {
    expect(getErrorMessage({ response: { status: 403, data: {} } })).toMatch(/permission/i);
    expect(getErrorMessage({ response: { status: 503, data: '<html>' } })).toMatch(/server had a problem/i);
  });

  it('uses the caller’s fallback for anything else', () => {
    expect(getErrorMessage({ response: { status: 418, data: {} } }, 'Fallback.')).toBe('Fallback.');
  });
});
