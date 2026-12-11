// Navigation links per role, so Navbar and the mobile menu share one source.
export const CUSTOMER_LINKS = [
  { to: '/events', label: 'Discover events' },
  { to: '/bookings', label: 'My bookings' },
];

export const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/events', label: 'Manage events', end: true },
  { to: '/admin/events/new', label: 'Add event' },
  { to: '/admin/seats', label: 'Manage seats' },
];

export const GUEST_LINKS = [{ to: '/#how-it-works', label: 'How it works' }];
