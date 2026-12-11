import { CATEGORY_PHOTOS, unsplash } from '../../assets/photos';
import { CATEGORIES, categoryMeta } from '../../utils/categories';

/*
  The landing-page vortex shows the four categories, three photos each.
  Categories never change, so the vortex needs no upkeep and works for guests
  (the events API needs a login). Each card links to Discover filtered to its
  category; guests are asked to log in first and land there afterwards.
*/

const COPY = {
  concert: {
    kinds: 'Concerts, gigs, live sets',
    lines: ['Big stage nights', 'Crowds that sing along', 'Jazz after dark'],
    description: 'Concerts, gigs and live sets across the city. Pick a night, choose your seats and keep every ticket in My bookings.',
  },
  conference: {
    kinds: 'Talks, meetups, summits',
    lines: ['Talks worth the trip', 'Ideas on the mic', 'Learn from the stage'],
    description: 'Talks, meetups and summits where you learn something new and meet the people building it.',
  },
  sports: {
    kinds: 'Finals, league nights, races',
    lines: ['Floodlit finals', 'Match day', 'Race day'],
    description: 'Finals, league nights and races, with seats close to the action.',
  },
  theatre: {
    kinds: 'Plays, dance, stage shows',
    lines: ['Curtain up', 'Live on stage', 'Sets, lights, drama'],
    description: 'Plays, dance and stage shows, from the classics to new local writing.',
  },
};

// Poster styles, after the reference: frame colours and three layouts, cycled so
// neighbouring cards always differ.
const FRAMES = ['red', 'cream', 'ember', 'sand'];
const LAYOUTS = ['band', 'side', 'caption'];

/** Wide screens get 12 cards; tablets and phones 8, to save memory and keep it smooth. */
export function cardCountForWidth(width) {
  return width >= 1024 ? 12 : 8;
}

/** `count` cards, alternating categories so neighbouring cards never share a colour. */
export function buildVortexItems(count = 12, photoWidth = 900) {
  const perCategory = Math.ceil(count / CATEGORIES.length);
  const items = [];
  for (let round = 0; round < perCategory; round += 1) {
    for (const { value } of CATEGORIES) {
      const photo = CATEGORY_PHOTOS[value][round % CATEGORY_PHOTOS[value].length];
      const meta = categoryMeta(value);
      items.push({
        key: `${value}-${round}`,
        category: value,
        label: meta.plural,
        accent: meta.accent,
        line: COPY[value].lines[round % COPY[value].lines.length],
        description: COPY[value].description,
        kinds: COPY[value].kinds,
        photo: unsplash(photo.id, photoWidth),
        alt: photo.alt,
        href: `/events?category=${value}`,
        frame: FRAMES[items.length % FRAMES.length],
        layout: LAYOUTS[items.length % LAYOUTS.length],
      });
    }
  }
  return items.slice(0, count);
}
