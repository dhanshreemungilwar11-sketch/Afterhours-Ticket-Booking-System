import { useState } from 'react';
import { addSeats } from '../../services/eventService';
import { getErrorMessage } from '../../services/apiError';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import FormInput from '../ui/FormInput';
import Button from '../ui/Button';

export function validateSeatsToAdd(value) {
  const text = String(value ?? '').trim();
  if (!text) return 'Enter how many seats to add.';
  if (!/^\d+$/.test(text)) return 'Seats must be a whole number.';
  if (Number(text) < 1) return 'Add at least 1 seat.';
  return null;
}

/** POST /api/events/:id/add-seats with { seats }. */
export default function AddSeatsModal({ event, onClose, onAdded }) {
  const toast = useToast();
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!event) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const problem = validateSeatsToAdd(seats);
    setError(problem ?? '');
    if (problem) return;

    setSubmitting(true);
    try {
      const updated = await addSeats(event.id, Number(seats));
      toast.success(`Added ${seats} seats to ${updated.name}. ${updated.seatsAvailable} now available.`);
      onAdded?.(updated);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Seats could not be added.'));
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="Add seats" closeDisabled={submitting}>
      <p className="text-smoke">
        <span className="text-ivory">{event.name}</span> has {event.seatsAvailable} seat{event.seatsAvailable === 1 ? '' : 's'} available.
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
        <FormInput
          label="Seats to add"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={seats}
          onChange={(e) => {
            setSeats(e.target.value);
            setError('');
          }}
          error={error}
          hint={!error && /^\d+$/.test(seats) ? `${event.seatsAvailable + Number(seats)} seats will be available.` : undefined}
          autoFocus
        />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
