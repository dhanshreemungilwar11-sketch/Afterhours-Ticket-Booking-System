import { NavLink } from 'react-router-dom';
import { CalendarPlus, LayoutDashboard, ListOrdered, Armchair, Eye } from 'lucide-react';
import { cn } from '../../utils/format';

const ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/events', label: 'Manage events', icon: ListOrdered, end: true },
  { to: '/admin/events/new', label: 'Add event', icon: CalendarPlus },
  { to: '/admin/seats', label: 'Manage seats', icon: Armchair },
];

/** Admin navigation on large screens. Smaller screens use the top navbar menu. */
export default function Sidebar() {
  return (
    <nav aria-label="Admin" className="sticky top-24 hidden w-56 shrink-0 self-start lg:block">
      <p className="px-3 pb-3 text-sm text-smoke">Admin</p>
      <ul className="space-y-1">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-dusk text-ivory' : 'text-smoke hover:text-ivory',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} className={isActive ? 'text-flare' : ''} aria-hidden="true" />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <NavLink to="/events" className="mt-6 flex items-center gap-3 border-t border-dusk-line px-3 pt-5 text-sm text-smoke hover:text-ivory">
        <Eye size={18} aria-hidden="true" /> See the customer view
      </NavLink>
    </nav>
  );
}
