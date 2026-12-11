import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../../context/AuthContext';
import { ToastProvider } from '../../../context/ToastContext';
import VortexHero from '../VortexHero';
import { supportsWebGL } from '../scene/supportsWebGL';

vi.mock('../scene/supportsWebGL', () => ({ supportsWebGL: vi.fn(() => false) }));
// jsdom has no WebGL: the 3D canvas is replaced by a stub; its scene is tested in a real browser.
vi.mock('../VortexCanvas', () => ({ default: () => <div data-testid="vortex-canvas" /> }));

function renderHero() {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>
          <VortexHero />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
  return { user };
}

describe('Vortex hero', () => {
  beforeEach(() => vi.mocked(supportsWebGL).mockReturnValue(false));

  it('shows the brand headline and the way in', () => {
    renderHero();
    expect(screen.getByRole('heading', { level: 1, name: 'The City Is Your Playground.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore events' })).toHaveAttribute('href', '/events');
  });

  describe('without WebGL', () => {
    it('shows every category card in a swipeable carousel instead of the 3D scene', () => {
      renderHero();
      expect(screen.queryByTestId('vortex-canvas')).not.toBeInTheDocument();
      const carousel = screen.getByRole('list', { name: 'Categories' });
      expect(within(carousel).getAllByRole('button')).toHaveLength(12);
      expect(within(carousel).getByRole('button', { name: 'Music: Big stage nights' })).toBeInTheDocument();
    });

    it('opens a preview of the category, with a link to its events', async () => {
      const { user } = renderHero();
      await user.click(screen.getByRole('button', { name: 'Music: Big stage nights' }));
      const dialog = screen.getByRole('dialog', { name: 'Music' });
      expect(within(dialog).getByText(/Concerts, gigs and live sets/)).toBeInTheDocument();
      expect(within(dialog).getByRole('link', { name: 'Browse Music events' })).toHaveAttribute(
        'href',
        '/events?category=concert',
      );
    });

    it('moves to the next and previous card from the preview, and closes with Escape', async () => {
      const { user } = renderHero();
      await user.click(screen.getByRole('button', { name: 'Music: Big stage nights' }));
      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByRole('dialog', { name: 'Conferences' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Previous' }));
      expect(screen.getByRole('dialog', { name: 'Music' })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      // The open card fades out, so it leaves the page a moment later.
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
  });

  describe('with WebGL', () => {
    beforeEach(() => vi.mocked(supportsWebGL).mockReturnValue(true));

    it('shows the 3D scene, the current card and a marker for every card', async () => {
      renderHero();
      expect(await screen.findByTestId('vortex-canvas')).toBeInTheDocument();
      const rail = screen.getByRole('navigation', { name: 'Vortex progress' });
      expect(within(rail).getAllByRole('button')).toHaveLength(12);
      expect(within(rail).getByRole('button', { name: 'Go to Music: Big stage nights' })).toHaveAttribute(
        'aria-current',
        'true',
      );
      expect(screen.getByText('01 / 12')).toBeInTheDocument();
      expect(screen.getByText('Music · Concerts, gigs, live sets')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 2, name: 'Big stage nights' })).toBeInTheDocument();
    });

    it('opens the current card from the keyboard-friendly Preview button', async () => {
      const { user } = renderHero();
      await user.click(await screen.findByRole('button', { name: 'Preview Music' }));
      expect(screen.getByRole('dialog', { name: 'Music' })).toBeInTheDocument();
    });

    it('lists every card in the index and opens the one picked', async () => {
      const { user } = renderHero();
      await user.click(await screen.findByRole('button', { name: 'Index 12' }));
      const index = screen.getByRole('dialog', { name: 'All categories' });
      await user.click(within(index).getByRole('button', { name: /Theatre: Curtain up/ }));
      expect(screen.getByRole('dialog', { name: 'Theatre' })).toBeInTheDocument();
    });
  });
});
