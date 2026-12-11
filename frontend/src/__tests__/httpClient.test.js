import { describe, expect, it } from 'vitest';
import { unwrapEnvelope } from '../services/httpClient';

describe('unwrapEnvelope', () => {
  it('replaces the { success, message, data } body with data, keeping meta', () => {
    const response = { data: { success: true, message: 'Events loaded', data: [{ id: 1 }], meta: { page: 1, total: 1 } } };
    const result = unwrapEnvelope(response);
    expect(result.data).toEqual([{ id: 1 }]);
    expect(result.meta).toEqual({ page: 1, total: 1 });
    expect(result.message).toBe('Events loaded');
  });

  it('leaves a response without the envelope alone', () => {
    const response = { data: 'plain' };
    expect(unwrapEnvelope(response).data).toBe('plain');
  });
});
