import { CATEGORY_PHOTOS, unsplash } from '../assets/photos';
import { hashString } from './hash';

/*
  The API's four categories, with how the redesign presents them.
  Values never change (they're what the API stores); labels and colours are UI only.
  `accent` names a colour token; `chip` / `tint` are ready-made Tailwind classes.
*/
const META = {
  concert: { label: 'Music', plural: 'Music', accent: 'pink', chip: 'bg-pink text-ink', tint: 'from-pink/80' },
  conference: { label: 'Conference', plural: 'Conferences', accent: 'violet', chip: 'bg-violet text-white', tint: 'from-violet/80' },
  sports: { label: 'Sports', plural: 'Sports', accent: 'lime', chip: 'bg-lime text-ink', tint: 'from-lime/70' },
  theatre: { label: 'Theatre', plural: 'Theatre', accent: 'orange', chip: 'bg-orange text-ink', tint: 'from-orange/80' },
};

const UNKNOWN = { plural: 'Events', accent: 'cream', chip: 'bg-cream text-ink', tint: 'from-ink/80' };

export const CATEGORIES = Object.entries(META).map(([value, meta]) => ({ value, label: meta.plural }));

export function categoryMeta(value) {
  return META[value] ?? { ...UNKNOWN, label: value };
}

export function categoryLabel(value) {
  return categoryMeta(value).label;
}

/** A stable photo from the event's category pool, chosen by event code. */
function categoryPhoto(event, width) {
  const pool = CATEGORY_PHOTOS[event.category] ?? CATEGORY_PHOTOS.concert;
  const pick = pool[hashString(String(event.eventCode ?? event.id ?? event.name)) % pool.length];
  return { src: unsplash(pick.id, width), alt: pick.alt };
}

/**
 * The photo to show for an event: its own imageUrl if it has one, otherwise a
 * photo from its category. `fallback` is used if `src` fails to load.
 */
export function eventPhoto(event, width = 1200) {
  const fromCategory = categoryPhoto(event, width);
  if (event.imageUrl) {
    return { src: event.imageUrl, alt: `Photo for ${event.name}`, fallback: fromCategory.src };
  }
  return { ...fromCategory, fallback: null };
}
