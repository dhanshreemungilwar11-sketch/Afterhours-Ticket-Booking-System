import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES } from '../../utils/format';
import { toEventDate, validateEventForm } from '../../utils/validators';
import FormInput from '../ui/FormInput';
import FormSelect from '../ui/FormSelect';
import Button from '../ui/Button';

const NO_ERRORS = {}; // stable default, so the effect below doesn't re-run every render

export const EMPTY_EVENT_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  date: '',
  time: '',
  ticketPrice: '',
  seatsAvailable: '',
};

/**
 * Form values -> the JSON body the API expects. Date and time become one UTC ISO string.
 * Seats are only sent when creating: the API refuses seat changes on update.
 */
export function toEventPayload(values, { isEdit = false } = {}) {
  const payload = {
    eventCode: values.eventCode.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    dateTime: toEventDate(values.date, values.time).toISOString(),
    ticketPrice: Number(values.ticketPrice),
  };
  if (!isEdit) payload.seatsAvailable = Number(values.seatsAvailable);
  return payload;
}

/**
 * Create / edit form. `serverErrors` lets the page show API errors on the
 * right field (e.g. a duplicate event code). Save stays disabled until
 * something changes, so an edit can't be submitted by accident.
 */
export default function EventForm({ initialValues = EMPTY_EVENT_FORM, isEdit = false, submitting, serverErrors = NO_ERRORS, onSubmit, onCancel }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  useEffect(() => setErrors((current) => ({ ...current, ...serverErrors })), [serverErrors]);

  const dirty = JSON.stringify(values) !== JSON.stringify(initialValues);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty || submitting) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, submitting]);

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    const found = validateEventForm(values, { isEdit });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      document.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    onSubmit(toEventPayload(values, { isEdit }));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-3xl font-extrabold">Event details</legend>
        <FormInput label="Event name" value={values.name} onChange={set('name')} error={errors.name} className="sm:col-span-2" />
        <FormInput
          label="Event code"
          value={values.eventCode}
          onChange={set('eventCode')}
          error={errors.eventCode}
          hint="Unique, 3–20 letters, numbers or dashes. Saved in capitals, e.g. NGP-JAZZ-01."
        />
        <FormSelect label="Category" value={values.category} onChange={set('category')} error={errors.category} placeholder="Choose a category" options={CATEGORIES.map((c) => ({ value: c.value, label: c.label.replace(/s$/, '') }))} />
        <FormInput label="Venue" value={values.venue} onChange={set('venue')} error={errors.venue} className="sm:col-span-2" />
      </fieldset>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-3xl font-extrabold">Date and tickets</legend>
        <FormInput label="Date" type="date" value={values.date} onChange={set('date')} error={errors.date} />
        <FormInput label="Start time" type="time" value={values.time} onChange={set('time')} error={errors.time} />
        <FormInput label="Ticket price (₹)" type="number" inputMode="decimal" min="0" step="0.01" value={values.ticketPrice} onChange={set('ticketPrice')} error={errors.ticketPrice} hint="0 for a free event." />
        {isEdit ? (
          <div className="rounded-xl border border-dashed border-dusk-line p-4 text-sm text-smoke">
            <p className="font-medium text-ivory">Seats</p>
            <p className="mt-1">
              Seats can’t be changed here, so they always match existing bookings. To add seats, use Add seats on{' '}
              <Link to="/admin/seats" className="font-semibold text-flare hover:underline">
                Manage seats
              </Link>
              .
            </p>
          </div>
        ) : (
          <FormInput
            label="Seats available"
            type="number"
            inputMode="numeric"
            min={1}
            step="1"
            value={values.seatsAvailable}
            onChange={set('seatsAvailable')}
            error={errors.seatsAvailable}
          />
        )}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 border-t border-dusk-line pt-6 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting} disabled={isEdit && !dirty}>
          {isEdit ? 'Save changes' : 'Create event'}
        </Button>
      </div>
    </form>
  );
}
