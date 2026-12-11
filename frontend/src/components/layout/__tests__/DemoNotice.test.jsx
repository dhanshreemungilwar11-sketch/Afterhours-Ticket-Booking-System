import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DemoNotice from '../DemoNotice';

describe('Demo notice', () => {
  beforeEach(() => sessionStorage.clear());

  it('says plainly, in demo mode, that the site runs on sample data', () => {
    render(<DemoNotice mode="mock" />);
    expect(screen.getByRole('status')).toHaveTextContent('Demo: sample data, not connected to the live backend');
  });

  it('can be hidden, and stays hidden for the rest of the visit', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<DemoNotice mode="mock" />);
    await user.click(screen.getByRole('button', { name: 'Hide demo notice' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    unmount();
    render(<DemoNotice mode="mock" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows nothing when connected to the real backend', () => {
    render(<DemoNotice mode="live" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
