import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderApp, signIn } from '../test/renderApp';
import { saveSession } from '../services/tokenStorage';

describe('Protected routes', () => {
  it('sends a guest who opens My bookings to the login page', async () => {
    renderApp('/bookings');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('treats an expired token as logged out', async () => {
    const expired = `x.${btoa(JSON.stringify({ sub: 'u_asha', exp: 1 }))}.y`;
    saveSession({ token: expired, user: { id: 'u_asha', name: 'Asha Rao', role: 'customer' } });
    renderApp('/bookings');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('sends a logged-in user away from the login page', async () => {
    await signIn('customer');
    renderApp('/login');
    expect(await screen.findByRole('heading', { name: 'Discover events' })).toBeInTheDocument();
  });
});

describe('Admin routes', () => {
  it('shows "Admins only" to a customer', async () => {
    await signIn('customer');
    renderApp('/admin/events/new');
    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create event' })).not.toBeInTheDocument();
  });

  it('lets an admin in', async () => {
    await signIn('admin');
    renderApp('/admin');
    expect(await screen.findByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(await screen.findByText('Total events')).toBeInTheDocument();
  });

  it('shows admin links, not customer links, to an admin', async () => {
    await signIn('admin');
    renderApp('/admin');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('Manage seats');
    expect(nav).not.toHaveTextContent('My bookings');
  });
});
