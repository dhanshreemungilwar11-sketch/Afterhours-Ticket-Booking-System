import type { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess } from '../utils/response';

// Controllers only translate HTTP <-> service calls. Only the fields we expect
// are passed on, so extra body fields (like "role") can never reach the database.

export async function register(req: Request, res: Response): Promise<void> {
  const { name, email, password } = req.body as { name: string; email: string; password: string };
  const result = await authService.register({ name, email, password });
  sendSuccess(res, { status: 201, message: 'Account created', data: result });
}

export async function login(req: Request, res: Response): Promise<void> {
  const { email, password } = req.body as { email: string; password: string };
  const result = await authService.login({ email, password });
  sendSuccess(res, { message: 'Logged in', data: result });
}
