import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { changeServerData, renderApp, signIn } from '../test/renderApp';

const card = (ref) => screen.getByRole('article', { name: new RegExp(`Booking ${ref}`) });

describe('My bookings', () => {
  it('lists confirmed and cancelled bookings', async () => {
    await signIn();
    renderApp('/bookings');
    expect(await screen.findByText('Midnight Jazz on the Lake')).toBeInTheDocument();
    expect(within(card('AH-P9X41M')).getByText('Cancelled')).toBeInTheDocument();
    expect(within(card('AH-7F3K2Q')).getByText('Confirmed')).toBeInTheDocument();
  });

  it('offers Cancel only on bookings that can still be cancelled', async () => {
    await signIn();
    renderApp('/bookings');
    await screen.findByText('Midnight Jazz on the Lake');
    expect(within(card('AH-7F3K2Q')).getByRole('button', { name: /Cancel booking/ })).toBeInTheDocument();
    expect(within(card('AH-P9X41M')).queryByRole('button')).not.toBeInTheDocument(); // already cancelled
    expect(within(card('AH-Q2W8ZD')).queryByRole('button')).not.toBeInTheDocument(); // event started
    expect(within(card('AH-Q2W8ZD')).getByText(/can no longer be cancelled/)).toBeInTheDocument();
  });

  it('asks for confirmation, then marks the booking cancelled and keeps it in the list', async () => {
    await signIn();
    const { user } = renderApp('/bookings');
    await screen.findByText('Midnight Jazz on the Lake');
    await user.click(within(card('AH-7F3K2Q')).getByRole('button', { name: /Cancel booking/ }));

    const dialog = screen.getByRole('dialog', { name: 'Cancel this booking?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByText(/Booking AH-7F3K2Q cancelled/)).toBeInTheDocument();
    expect(within(card('AH-7F3K2Q')).getByText('Cancelled')).toBeInTheDocument();
    expect(within(card('AH-7F3K2Q')).queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps the booking when the user chooses Keep booking', async () => {
    await signIn();
    const { user } = renderApp('/bookings');
    await screen.findByText('Midnight Jazz on the Lake');
    await user.click(within(card('AH-7F3K2Q')).getByRole('button', { name: /Cancel booking/ }));
    await user.click(screen.getByRole('button', { name: 'Keep booking' }));
    expect(within(card('AH-7F3K2Q')).getByText('Confirmed')).toBeInTheDocument();
  });

  it('shows the API error if the booking was already cancelled elsewhere', async () => {
    await signIn();
    const { user } = renderApp('/bookings');
    await screen.findByText('Midnight Jazz on the Lake');
    changeServerData((db) => {
      db.bookings.find((b) => b.id === 'bk_1').status = 'cancelled';
    });
    await user.click(within(card('AH-7F3K2Q')).getByRole('button', { name: /Cancel booking/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel booking' }));
    expect(await screen.findByText('This booking is already cancelled.')).toBeInTheDocument();
  });
});
