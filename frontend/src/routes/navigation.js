// Navigation links per role, so Navbar and the mobile menu share one source.
// Guest links to landing sections use hashes; MainLayout scrolls to them.
export const GUEST_LINKS = [
  { to: '/events', label: 'Discover' },
  { to: '/#categories', label: 'Categories', hash: true },
  { to: '/#about', label: 'About', hash: true },
];

export const CUSTOMER_LINKS = [
  { to: '/events', label: 'Discover' },
  { to: '/#categories', label: 'Categories', hash: true },
  { to: '/bookings', label: 'My bookings' },
];

export const ADMIN_LINKS = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/events', label: 'Manage events', end: true },
  { to: '/admin/events/new', label: 'Add event' },
  { to: '/admin/seats', label: 'Manage seats' },
];
