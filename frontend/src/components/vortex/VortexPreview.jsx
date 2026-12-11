import { ChevronLeft, ChevronRight } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import CategoryArt from './CategoryArt';

/** The opened card: photo, what the category offers, and the way to its events. */
export default function VortexPreview({ items, index, onChange, onClose }) {
  const item = index === null ? null : items[index];
  const step = (delta) => onChange((index + delta + items.length) % items.length);

  return (
    <Modal open={item !== null} onClose={onClose} title={item?.label ?? ''} className="sm:max-w-2xl">
      {item && (
        <>
          <CategoryArt key={item.key} item={item} eager className="-mx-6 -mt-2 aspect-[16/9] sm:mx-0 sm:rounded-[16px]" />
          <p className="mt-5 font-display text-xl font-bold text-cream">{item.line}</p>
          <p className="mt-2 text-cream/75">{item.description}</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button to={item.href}>Browse {item.label} events</Button>
            <div className="flex gap-2">
              <Button variant="secondary" size="md" onClick={() => step(-1)} aria-label="Previous" className="px-3">
                <ChevronLeft size={20} aria-hidden="true" />
              </Button>
              <Button variant="secondary" size="md" onClick={() => step(1)} aria-label="Next" className="px-3">
                <ChevronRight size={20} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}
