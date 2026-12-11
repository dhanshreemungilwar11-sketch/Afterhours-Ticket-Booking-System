/** Shown when a list has nothing in it. Always offers the next useful action. */
export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[14px] border border-dashed border-dusk-line px-6 py-12 sm:items-center sm:text-center">
      {Icon && <Icon size={32} className="text-smoke" aria-hidden="true" />}
      <div>
        <h3 className="text-3xl">{title}</h3>
        {message && <p className="mt-2 max-w-md text-smoke">{message}</p>}
      </div>
      {action}
    </div>
  );
}
