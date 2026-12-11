import { httpClient } from './httpClient';

export async function bookTickets(eventId, tickets) {
  const { data } = await httpClient.post(`/events/${eventId}/book`, { tickets });
  return data;
}

export async function getMyBookings() {
  const { data } = await httpClient.get('/bookings/me');
  return data;
}

export async function cancelBooking(bookingId) {
  const { data } = await httpClient.post(`/bookings/${bookingId}/cancel`);
  return data;
}
