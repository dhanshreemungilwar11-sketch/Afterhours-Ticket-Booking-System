import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderApp, signIn } from '../test/renderApp';

async function fillEventForm(user, overrides = {}) {
  const values = {
    'Event name': 'Sunburn Nagpur',
    'Event code': 'NGP-SUNBURN-27',
    Venue: 'Reshimbagh Ground, Nagpur',
    Date: '2030-01-20',
    'Start time': '18:00',
    'Ticket price (₹)': '1299',
    'Seats available': '500',
    ...overrides,
  };
  for (const [label, value] of Object.entries(values)) {
    const field = screen.getByLabelText(label);
    await user.clear(field);
    await user.type(field, value);
  }
  await user.selectOptions(screen.getByLabelText('Category'), 'concert');
}

describe('Admin event management', () => {
  it('has no seats field when editing, and points to Add seats instead', async () => {
    await signIn('admin');
    renderApp('/admin/events/ev_1/edit');
    expect(await screen.findByLabelText('Event name')).toHaveValue('Midnight Jazz on the Lake');
    expect(screen.queryByLabelText('Seats available')).not.toBeInTheDocument();
    expect(screen.getByText(/use Add seats/i)).toBeInTheDocument();
  });

  it('saves an edit without sending seats', async () => {
    await signIn('admin');
    const { user } = renderApp('/admin/events/ev_1/edit');
    const name = await screen.findByLabelText('Event name');
    await user.clear(name);
    await user.type(name, 'Midnight Jazz, Encore');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('link', { name: 'Midnight Jazz, Encore' })).toBeInTheDocument();
  });

  it('shows a duplicate event code error on the code field (case-insensitive)', async () => {
    await signIn('admin');
    const { user } = renderApp('/admin/events/new');
    await fillEventForm(user, { 'Event code': 'ngp-jazz-01' });
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByText(/code NGP-JAZZ-01 already exists/)).toBeInTheDocument();
    expect(screen.getByLabelText('Event code')).toHaveAttribute('aria-invalid', 'true');
  });

  it('creates an event and lists it', async () => {
    await signIn('admin');
    const { user } = renderApp('/admin/events/new');
    await fillEventForm(user);
    await user.click(screen.getByRole('button', { name: 'Create event' }));
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Sunburn Nagpur' })).toBeInTheDocument();
  });

  it('refuses to delete an event that has confirmed bookings', async () => {
    await signIn('admin');
    const { user } = renderApp('/admin/events');
    await user.click(await screen.findByRole('button', { name: 'Delete Midnight Jazz on the Lake' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));
    expect(await screen.findByText(/has 1 confirmed booking/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Midnight Jazz on the Lake' })).toBeInTheDocument();
  });

  it('validates seats to add before sending', async () => {
    await signIn('admin');
    const { user } = renderApp('/admin/seats');
    const row = (await screen.findByText('Vidarbha T20 League Final')).closest('li');
    await user.click(within(row).getByRole('button', { name: 'Add seats' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Seats to add'), '0');
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Add at least 1 seat.');
  });
});
