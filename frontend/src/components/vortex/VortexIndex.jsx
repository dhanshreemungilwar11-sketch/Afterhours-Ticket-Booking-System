import Modal from '../ui/Modal';
import CategoryArt from './CategoryArt';

/** Every card in one list, for jumping straight to one. */
export default function VortexIndex({ open, items, onPick, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="All categories" className="sm:max-w-xl">
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={item.key}>
            <button
              type="button"
              onClick={() => onPick(i)}
              className="flex w-full items-center gap-3 rounded-[14px] p-2 text-left hover:bg-ink focus-visible:bg-ink"
            >
              <CategoryArt item={item} className="size-14 shrink-0 rounded-[10px]" />
              <span className="min-w-0">
                <span className="block font-semibold text-cream">{item.label}: {item.line}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
