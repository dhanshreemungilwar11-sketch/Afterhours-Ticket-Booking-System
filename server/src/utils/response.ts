import type { Response } from 'express';

/*
  Every successful response has the same shape:
    { success: true, message, data, meta? }
  `data` is the resource itself (an event, a booking, a list...).
*/
export function sendSuccess(
  res: Response,
  { status = 200, message = 'OK', data = null, meta }: { status?: number; message?: string; data?: unknown; meta?: object } = {},
): void {
  const body: { success: true; message: string; data: unknown; meta?: object } = { success: true, message, data };
  if (meta) body.meta = meta;
  res.status(status).json(body);
}
