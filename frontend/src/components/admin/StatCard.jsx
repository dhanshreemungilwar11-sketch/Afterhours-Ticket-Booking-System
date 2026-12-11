/** One number on the admin overview, computed from real event data. */
export default function StatCard({ label, value, note }) {
  return (
    <div className="rounded-[14px] border border-dusk-line bg-dusk/50 p-5">
      <p className="text-sm text-smoke">{label}</p>
      <p className="mt-2 font-display text-5xl leading-none font-extrabold">{value}</p>
      {note && <p className="mt-2 text-xs text-smoke">{note}</p>}
    </div>
  );
}
