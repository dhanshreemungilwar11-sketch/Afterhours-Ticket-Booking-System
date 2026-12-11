import type { Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import { sendSuccess } from '../utils/response';
import { parseId } from '../utils/ids';
import { requireUser } from './requireUser';

// The user always comes from the verified token (req.user), never from the body.

export async function book(req: Request, res: Response): Promise<void> {
  const eventId = parseId(req.params.id, 'This event doesn’t exist or was removed.');
  const { tickets } = req.body as { tickets: number }; // already validated as a whole number >= 1
  const booking = await bookingService.bookTickets({ userId: requireUser(req).id, eventId, tickets });
  sendSuccess(res, { status: 201, message: 'Booking confirmed', data: booking });
}

export async function listMine(req: Request, res: Response): Promise<void> {
  const bookings = await bookingService.listMyBookings(requireUser(req).id);
  sendSuccess(res, { message: 'Bookings loaded', data: bookings });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const bookingId = parseId(req.params.id, 'This booking doesn’t exist.');
  const booking = await bookingService.cancelBooking({ userId: requireUser(req).id, bookingId });
  sendSuccess(res, { message: 'Booking cancelled', data: booking });
}
