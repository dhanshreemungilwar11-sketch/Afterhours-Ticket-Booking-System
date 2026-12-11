import { useCallback } from 'react';
import { cancelBooking, getMyBookings } from '../services/bookingService';
import { useApi } from './useApi';

/** The logged-in user's bookings, plus a cancel action that updates the list from the server's reply. */
export function useBookings() {
  const { data, error, loading, reload, setData } = useApi(() => getMyBookings(), []);

  const cancel = useCallback(
    async (bookingId) => {
      const updated = await cancelBooking(bookingId); // throws on failure; caller shows the error
      setData((current) => (current ?? []).map((b) => (b.id === updated.id ? updated : b)));
      return updated;
    },
    [setData],
  );

  return { bookings: data ?? [], error, loading, reload, cancel };
}
