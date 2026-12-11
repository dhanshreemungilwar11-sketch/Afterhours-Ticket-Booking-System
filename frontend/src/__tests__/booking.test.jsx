import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { changeServerData, renderApp, signIn } from '../test/renderApp';

async function openBookingFor(name) {
  await signIn();
  const utils = renderApp('/events');
  const button = await screen.findByRole('button', { name: `Book tickets for ${name}` });
  await utils.user.click(button);
  return { ...utils, dialog: screen.getByRole('dialog') };
}

describe('Booking restrictions', () => {
  it('disables Book on a sold-out event and says why', async () => {
    await signIn();
    renderApp('/events');
    const button = await screen.findByRole('button', { name: /Vidarbha T20 League Final: This event is sold out/ });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Sold out');
  });

  it('closes booking on an event that has already started', async () => {
    await signIn();
    renderApp('/events/ev_past');
    expect(await screen.findByText('This event has already started, so booking is closed.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Booking closed' })).toBeDisabled();
  });
});

describe('Ticket quantity', () => {
  it.each([
    ['0', 'Book at least 1 ticket.'],
    ['', 'Choose how many tickets you want.'],
    ['13', 'Only 12 seats are left for this event.'],
  ])('rejects "%s" and blocks confirming', async (value, message) => {
    const { user, dialog } = await openBookingFor('DevCon Pune: Shipping AI Products');
    const input = within(dialog).getByLabelText('Tickets');
    await user.clear(input);
    if (value) await user.type(input, value);
    expect(within(dialog).getByRole('alert')).toHaveTextContent(message);
    expect(within(dialog).getByRole('button', { name: 'Confirm booking' })).toBeDisabled();
  });

  it('updates the total as the count changes', async () => {
    const { user, dialog } = await openBookingFor('Midnight Jazz on the Lake');
    await user.click(within(dialog).getByRole('button', { name: 'Add one ticket' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add one ticket' }));
    expect(within(dialog).getByTestId('booking-total')).toHaveTextContent('₹2,397');
  });
});

describe('Booking confirmation', () => {
  it('shows the confirmed ticket from the server response and updates the seats', async () => {
    const { user, dialog } = await openBookingFor('Midnight Jazz on the Lake');
    await user.click(within(dialog).getByRole('button', { name: 'Add one ticket' }));
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByText('Booking confirmed')).toBeInTheDocument();
    expect(within(dialog).getByText(/^AH-[A-Z0-9]{6}$/)).toBeInTheDocument();
    expect(within(dialog).getByText('₹1,598')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('138 seats left', {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it('never shows success if the server rejects the booking', async () => {
    const { user, dialog } = await openBookingFor('DevCon Pune: Shipping AI Products');
    // Someone else buys the last seats while this dialog is open.
    changeServerData((db) => {
      db.events.find((e) => e.id === 'ev_2').seatsAvailable = 0;
    });
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    expect(await within(dialog).findByText('This event is sold out.')).toBeInTheDocument();
    expect(within(dialog).queryByText('Booking confirmed')).not.toBeInTheDocument();
  });
});
