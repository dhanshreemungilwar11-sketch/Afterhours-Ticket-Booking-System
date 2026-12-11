/*
  Shapes of the objects the API sends and receives (camelCase).
  Database rows (snake_case) are mapped to these in the repositories.
*/

export type Role = 'customer' | 'admin';
export type Category = 'concert' | 'conference' | 'sports' | 'theatre';
export type BookingStatus = 'confirmed' | 'cancelled';
export type EventSort = 'date' | 'price_asc' | 'price_desc';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Event {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
  imageUrl: string | null;
  description: string | null;
}

export interface Booking {
  id: number;
  bookingRef: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: Event;
}

/** Fields an admin sends to create or update an event (seatsAvailable on create only). */
export interface EventDetails {
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  imageUrl?: string | null;
  description?: string | null;
}

export interface NewEvent extends EventDetails {
  seatsAvailable: number;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
