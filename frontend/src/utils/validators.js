/*
  Form validation. Each function returns an object of { field: message };
  an empty object means the form is valid. These are for fast feedback only:
  the backend validates everything again.
*/

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EVENT_CODE_PATTERN = /^[A-Za-z0-9-]{3,20}$/;
const WHOLE_NUMBER = /^\d+$/;
const MONEY = /^\d+(\.\d{1,2})?$/;

function validateEmail(email) {
  if (!email?.trim()) return 'Enter your email address.';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address, like name@example.com.';
  return null;
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Enter your password.';
  return errors;
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  const errors = {};
  if (!name || name.trim().length < 2) errors.name = 'Enter your full name (at least 2 characters).';

  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;

  if (!password || password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Include at least one letter and one number.';
  }

  if (!confirmPassword) errors.confirmPassword = 'Enter your password again.';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.';

  return errors;
}

/** Combines the separate date and time inputs into one Date in local time. */
export function toEventDate(date, time) {
  return new Date(`${date}T${time}`);
}

export function validateEventForm(values, { now = new Date(), isEdit = false } = {}) {
  const errors = {};
  const code = values.eventCode?.trim() ?? '';

  if (!code) errors.eventCode = 'Enter an event code.';
  else if (!EVENT_CODE_PATTERN.test(code)) errors.eventCode = 'Use 3–20 letters, numbers or dashes.';

  if (!values.name?.trim()) errors.name = 'Enter the event name.';
  if (!values.venue?.trim()) errors.venue = 'Enter the venue.';
  if (!values.category) errors.category = 'Choose a category.';

  if (!values.date) errors.date = 'Choose a date.';
  if (!values.time) errors.time = 'Choose a start time.';
  if (values.date && values.time && toEventDate(values.date, values.time) <= now) {
    errors.date = 'The event must be in the future.';
  }

  const price = String(values.ticketPrice ?? '').trim();
  if (!price) errors.ticketPrice = 'Enter a ticket price (0 for a free event).';
  else if (!MONEY.test(price)) errors.ticketPrice = 'Enter a price of 0 or more, with up to 2 decimals.';

  // Seats are only set when creating. After that they change through Add seats,
  // which keeps total and available seats in step with existing bookings.
  if (!isEdit) {
    const seats = String(values.seatsAvailable ?? '').trim();
    if (!seats) errors.seatsAvailable = 'Enter the number of seats.';
    else if (!WHOLE_NUMBER.test(seats) || Number(seats) < 1) errors.seatsAvailable = 'A new event needs at least 1 seat.';
  }

  return errors;
}
