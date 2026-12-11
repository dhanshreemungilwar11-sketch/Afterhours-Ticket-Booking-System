import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderApp, signIn } from '../test/renderApp';

const cardTitles = () => screen.getAllByRole('article').map((card) => within(card).getByRole('heading').textContent);

describe('Event discovery', () => {
  it('lists upcoming events only (past events are hidden)', async () => {
    await signIn();
    renderApp('/events');
    expect(await screen.findByText('Midnight Jazz on the Lake')).toBeInTheDocument();
    expect(screen.queryByText('Nagpur Quiz Night')).not.toBeInTheDocument();
  });

  it('groups upcoming events under month headings, soonest first', async () => {
    await signIn();
    renderApp('/events');
    await screen.findByText('Midnight Jazz on the Lake');
    const months = screen.getAllByRole('region', {
      name: /^(January|February|March|April|May|June|July|August|September|October|November|December)\b/,
    });
    expect(months.length).toBeGreaterThanOrEqual(1);
    const inMonths = months.flatMap((month) => within(month).getAllByRole('article'));
    expect(inMonths).toHaveLength(15);
    expect(within(inMonths[0]).getByRole('heading').textContent).toBe('Midnight Jazz on the Lake');
  });

  it("shows each event's own photo on its card", async () => {
    await signIn();
    renderApp('/events');
    await screen.findByText('Midnight Jazz on the Lake');
    const card = screen.getByRole('article', { name: /Midnight Jazz on the Lake/ });
    const photo = card.querySelector('img');
    expect(photo).not.toBeNull();
    expect(photo.getAttribute('src')).toMatch(/^https:\/\/images\.unsplash\.com\//);
  });

  it('searches by name through the search endpoint', async () => {
    await signIn();
    const { user } = renderApp('/events');
    await screen.findByText('Midnight Jazz on the Lake');
    await user.type(screen.getByRole('searchbox', { name: 'Search events' }), 'hamlet');
    expect(await screen.findByText('1 event matches your filters', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Hamlet, Retold in Bombay']);
  });

  it('filters by category', async () => {
    await signIn();
    const { user } = renderApp('/events');
    await screen.findByText('Midnight Jazz on the Lake');
    await user.click(screen.getByRole('button', { name: 'Theatre' }));
    expect(await screen.findByText('3 events match your filters', {}, { timeout: 2000 })).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Hamlet, Retold in Bombay', 'Tughlaq, at the Experimental', 'Ek Sham Natak Ke Naam']);
  });

  it('reads filters from the URL, so searches can be shared', async () => {
    await signIn();
    renderApp('/events?maxPrice=500');
    expect(await screen.findByText(/match your filters/, {}, { timeout: 2000 })).toBeInTheDocument();
    const underFiveHundred = [
      "Founders' Breakfast, Pune",
      'Nagpur City Derby',
      'Vidarbha T20 League Final',
      'Sunday Morning Ragas',
      'Mumbai Design Week Talks',
      'Women in Tech, Nagpur',
      'Ek Sham Natak Ke Naam',
      'Kushti Dangal at the Akhada',
    ];
    expect([...cardTitles()].sort()).toEqual([...underFiveHundred].sort());
  });

  it('shows an inline error for a min price above the max price', async () => {
    await signIn();
    renderApp('/events?minPrice=900&maxPrice=100');
    expect(await screen.findByText('Max price must be at least the min price.')).toBeInTheDocument();
  });

  it('shows an empty state with a way out when nothing matches', async () => {
    await signIn();
    const { user } = renderApp('/events?q=no-such-event');
    expect(await screen.findByText('No events match your filters', {}, { timeout: 2000 })).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    expect(await screen.findByText('Midnight Jazz on the Lake', {}, { timeout: 2000 })).toBeInTheDocument();
  });
});
