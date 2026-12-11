import { hashString } from '../../utils/hash';

/*
  Generated poster art for an event.

  The assessment's Event model has no image field, so instead of hot-linking
  random stock photos (which would be fake data), each event gets a poster drawn
  from its category and event code. The same event always looks the same.
  If the backend later adds an imageUrl, swap this for an <img>.
*/

const PALETTES = [
  { bg: '#2a1d3a', glow: '#ff5a1f', line: '#ffb08a' },
  { bg: '#12283a', glow: '#46c08a', line: '#a8ecc9' },
  { bg: '#341b22', glow: '#f2ac3a', line: '#ffd894' },
  { bg: '#1a2547', glow: '#7aa2ff', line: '#c6d6ff' },
  { bg: '#2c211d', glow: '#ff7a45', line: '#ffc2a3' },
];

function ConcertMotif({ p, seed }) {
  const cx = 120 + (seed % 160);
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${cx - 30 + i * 30} -10 L${cx - 140 + i * 140} 250 L${cx - 60 + i * 80} 250 Z`}
          fill={p.glow}
          opacity={0.13 + i * 0.04}
        />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={cx} cy={260} r={40 + i * 34} fill="none" stroke={p.line} strokeWidth="1.5" opacity={0.5 - i * 0.08} />
      ))}
      <circle cx={cx} cy={-6} r={18} fill={p.glow} />
    </g>
  );
}

function ConferenceMotif({ p, seed }) {
  const cx = 250 + (seed % 90);
  return (
    <g>
      {Array.from({ length: 9 }, (_, row) =>
        Array.from({ length: 15 }, (_, col) => (
          <circle key={`${row}-${col}`} cx={14 + col * 28} cy={14 + row * 28} r={1.6} fill={p.line} opacity={0.35} />
        )),
      )}
      <circle cx={cx} cy={110} r={74} fill="none" stroke={p.glow} strokeWidth="10" />
      <circle cx={cx} cy={110} r={40} fill={p.glow} opacity={0.85} />
      <rect x={28} y={186} width={150} height={8} rx={4} fill={p.line} opacity={0.8} />
      <rect x={28} y={204} width={96} height={8} rx={4} fill={p.line} opacity={0.45} />
    </g>
  );
}

function SportsMotif({ p, seed }) {
  const tilt = -18 - (seed % 10);
  return (
    <g>
      <g transform={`rotate(${tilt} 200 120)`}>
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={-100} y={20 + i * 34} width={600} height={2} fill={p.line} opacity={0.4} />
        ))}
        <rect x={-100} y={122} width={600} height={34} fill={p.glow} opacity={0.22} />
      </g>
      <circle cx={300 - (seed % 120)} cy={118} r={46} fill={p.glow} />
      <path
        d={`M${300 - (seed % 120) - 46} 118 Q${300 - (seed % 120)} 80 ${300 - (seed % 120) + 46} 118`}
        fill="none"
        stroke={p.bg}
        strokeWidth="3"
      />
    </g>
  );
}

function TheatreMotif({ p }) {
  const swags = Array.from({ length: 8 }, (_, i) => i * 54);
  return (
    <g>
      <ellipse cx={200} cy={250} rx={210} ry={70} fill={p.glow} opacity={0.25} />
      <ellipse cx={200} cy={256} rx={120} ry={34} fill={p.glow} opacity={0.5} />
      <path d={`M0 0 H400 V30 ${swags.map((x) => `Q${x + 27} 62 ${x + 54} 30`).join(' ')} V0 Z`} fill={p.glow} />
      <path d="M0 0 C40 80 30 170 0 240 Z" fill={p.line} opacity={0.55} />
      <path d="M400 0 C360 80 370 170 400 240 Z" fill={p.line} opacity={0.55} />
    </g>
  );
}

const MOTIFS = {
  concert: ConcertMotif,
  conference: ConferenceMotif,
  sports: SportsMotif,
  theatre: TheatreMotif,
};

export default function EventArt({ event, className }) {
  const seed = hashString(event.eventCode || event.id || event.name);
  const palette = PALETTES[seed % PALETTES.length];
  const Motif = MOTIFS[event.category] || ConferenceMotif;

  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true" role="presentation">
      <rect width="400" height="240" fill={palette.bg} />
      <Motif p={palette} seed={seed} />
    </svg>
  );
}
