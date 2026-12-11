import { Link } from 'react-router-dom';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5" aria-label="AFTERHOURS home">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path d="M5 9h22v5a2 2 0 0 0 0 4v5H5v-5a2 2 0 0 0 0-4z" fill="#ff5a1f" />
        <path d="M20 9v14" stroke="#171a24" strokeWidth="1.6" strokeDasharray="1.6 1.6" />
      </svg>
      <span className="font-display text-2xl font-extrabold tracking-wide text-ivory">AFTERHOURS</span>
    </Link>
  );
}
