import { Link } from 'react-router-dom';
import { Armchair, Pencil, Trash2 } from 'lucide-react';
import { categoryLabel, formatDate, formatPrice, formatTime } from '../../utils/format';
import AvailabilityBadge from '../events/AvailabilityBadge';

/** Events with Edit / Add seats / Delete. A table on wide screens, stacked rows on phones. */
export default function AdminEventTable({ events, onAddSeats, onDelete }) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-dusk-line">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Events</caption>
        <thead className="hidden bg-dusk/60 text-smoke md:table-header-group">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Event</th>
            <th scope="col" className="px-4 py-3 font-medium">When</th>
            <th scope="col" className="px-4 py-3 font-medium">Price</th>
            <th scope="col" className="px-4 py-3 font-medium">Seats</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-dusk-line p-4 first:border-t-0 md:table-row md:p-0">
              <td className="col-span-2 md:px-4 md:py-3">
                <Link to={`/events/${event.id}`} className="font-semibold text-ivory hover:text-flare">
                  {event.name}
                </Link>
                <p className="text-xs text-smoke">
                  {event.eventCode}, {categoryLabel(event.category)}
                </p>
              </td>
              <td className="text-smoke md:px-4 md:py-3">
                {formatDate(event.dateTime, { weekday: undefined })}
                <br />
                {formatTime(event.dateTime)}
              </td>
              <td className="md:px-4 md:py-3">{event.ticketPrice === 0 ? 'Free' : formatPrice(event.ticketPrice)}</td>
              <td className="md:px-4 md:py-3">
                <span className="text-smoke md:hidden">Seats: </span>
                {event.seatsAvailable}
              </td>
              <td className="md:px-4 md:py-3">
                <AvailabilityBadge event={event} surface="dark" />
              </td>
              <td className="col-span-2 md:px-4 md:py-3">
                <div className="flex gap-1 md:justify-end">
                  <Link
                    to={`/admin/events/${event.id}/edit`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-smoke hover:bg-dusk hover:text-ivory"
                    aria-label={`Edit ${event.name}`}
                  >
                    <Pencil size={16} aria-hidden="true" /> <span className="md:sr-only">Edit</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => onAddSeats(event)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-smoke hover:bg-dusk hover:text-ivory"
                    aria-label={`Add seats to ${event.name}`}
                  >
                    <Armchair size={16} aria-hidden="true" /> <span className="md:sr-only">Add seats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(event)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-smoke hover:bg-stop/10 hover:text-stop"
                    aria-label={`Delete ${event.name}`}
                  >
                    <Trash2 size={16} aria-hidden="true" /> <span className="md:sr-only">Delete</span>
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
