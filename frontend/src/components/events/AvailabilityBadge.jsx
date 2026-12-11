import { getAvailability } from '../../utils/bookingRules';
import StatusBadge from '../ui/StatusBadge';

const TONE_ON_IVORY = { available: 'inkGo', few: 'inkAmber', soldOut: 'inkStop', closed: 'ink' };
const TONE_ON_DARK = { available: 'go', few: 'amber', soldOut: 'stop', closed: 'muted' };

/** Available / Few seats left / Sold out / Booking closed, from the shared booking rules. */
export default function AvailabilityBadge({ event, surface = 'ivory' }) {
  const { status, label } = getAvailability(event);
  const tones = surface === 'ivory' ? TONE_ON_IVORY : TONE_ON_DARK;
  return <StatusBadge tone={tones[status]}>{label}</StatusBadge>;
}
