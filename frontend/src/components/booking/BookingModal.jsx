import { useState } from 'react';
import { formatDateTime } from '../../utils/format';
import Modal from '../ui/Modal';
import BookingPanel from './BookingPanel';

/** "Book" on an event card opens this: the booking panel printed on an ivory ticket. */
export default function BookingModal({ event, onClose, onBooked, onStale }) {
  const [confirmed, setConfirmed] = useState(false);
  if (!event) return null;

  return (
    <Modal open onClose={onClose} title={confirmed ? 'You’re going' : 'Book tickets'} className="sm:max-w-md">
      {!confirmed && (
        <div className="mb-5">
          <p className="font-display text-2xl leading-tight font-extrabold">{event.name}</p>
          <p className="mt-1 text-sm text-smoke">{formatDateTime(event.dateTime)}</p>
          <p className="text-sm text-smoke">{event.venue}</p>
        </div>
      )}
      <div className={confirmed ? '' : 'rounded-[14px] bg-ivory p-5 text-ink'}>
        <BookingPanel
          event={event}
          onBooked={(booking) => {
            setConfirmed(true);
            onBooked?.(booking);
          }}
          onStale={onStale}
        />
      </div>
    </Modal>
  );
}
