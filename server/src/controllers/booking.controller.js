const bookingService = require('../services/booking.service');
const { sendSuccess } = require('../utils/response');
const { parseId } = require('../utils/ids');

// The user always comes from the verified token (req.user), never from the body.

async function book(req, res) {
  const eventId = parseId(req.params.id, 'This event doesn’t exist or was removed.');
  const booking = await bookingService.bookTickets({ userId: req.user.id, eventId, tickets: req.body.tickets });
  return sendSuccess(res, { status: 201, message: 'Booking confirmed', data: booking });
}

async function listMine(req, res) {
  const bookings = await bookingService.listMyBookings(req.user.id);
  return sendSuccess(res, { message: 'Bookings loaded', data: bookings });
}

async function cancel(req, res) {
  const bookingId = parseId(req.params.id, 'This booking doesn’t exist.');
  const booking = await bookingService.cancelBooking({ userId: req.user.id, bookingId });
  return sendSuccess(res, { message: 'Booking cancelled', data: booking });
}

module.exports = { book, listMine, cancel };
