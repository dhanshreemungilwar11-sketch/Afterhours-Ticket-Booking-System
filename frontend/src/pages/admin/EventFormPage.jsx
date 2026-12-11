import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { createEvent, getEvent, updateEvent } from '../../services/eventService';
import { getErrorCode, getErrorMessage } from '../../services/apiError';
import { toDateInputs } from '../../utils/format';
import EventForm, { EMPTY_EVENT_FORM } from '../../components/admin/EventForm';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton } from '../../components/ui/SkeletonLoader';

function toFormValues(event) {
  const { date, time } = toDateInputs(event.dateTime);
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    date,
    time,
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/** /admin/events/new and /admin/events/:id/edit */
export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [formError, setFormError] = useState('');

  const { data: event, error, loading, reload } = useApi(() => (isEdit ? getEvent(id) : Promise.resolve(null)), [id]);
  const initialValues = useMemo(() => (event ? toFormValues(event) : EMPTY_EVENT_FORM), [event]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setFormError('');
    setServerErrors({});
    try {
      const saved = isEdit ? await updateEvent(id, payload) : await createEvent(payload);
      toast.success(isEdit ? `${saved.name} was updated.` : `${saved.name} was created.`);
      navigate('/admin/events');
    } catch (err) {
      const message = getErrorMessage(err, 'The event could not be saved.');
      if (getErrorCode(err) === 'EVENT_CODE_TAKEN') setServerErrors({ eventCode: message });
      else setFormError(message);
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-3xl">
      <Link to="/admin/events" className="inline-flex items-center gap-2 text-sm text-smoke hover:text-ivory">
        <ArrowLeft size={16} aria-hidden="true" /> Manage events
      </Link>
      <h1 className="mt-3 text-6xl">{isEdit ? 'Edit event' : 'Add event'}</h1>
      {isEdit && event && <p className="mt-2 text-smoke">Changes apply to new bookings. Existing bookings keep the price they were booked at.</p>}

      <div className="mt-10">
        {isEdit && loading && !event ? (
          <ListSkeleton rows={3} />
        ) : error ? (
          <ErrorState title="This event could not load" message={error} onRetry={reload} />
        ) : (
          <>
            {formError && (
              <p role="alert" className="mb-6 rounded-xl border border-stop/40 bg-stop/10 px-4 py-3 text-sm">
                {formError}
              </p>
            )}
            <EventForm
              key={event?.id ?? 'new'}
              initialValues={initialValues}
              isEdit={isEdit}
              submitting={submitting}
              serverErrors={serverErrors}
              onSubmit={handleSubmit}
              onCancel={() => navigate('/admin/events')}
            />
          </>
        )}
      </div>
    </section>
  );
}
