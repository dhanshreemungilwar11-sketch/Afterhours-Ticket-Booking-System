/*
  Where each card sits on the ring, as pure maths (no Three.js), so it can be tested.

  The cards are spaced evenly round a full circle around the light. `progress` is how
  far the viewer has travelled, in cards; the ring turns so the current card sits on the
  left, nearest the camera and largest. For a card, d = its distance from the current
  card round the ring (shortest way, so the ring loops):
    d = 0       the current card
    |d| = n/2   the card opposite, furthest back and darkest
*/

export const RING = {
  radius: 2.45, // distance of the cards from the light
  squash: 0.86, // flattens the circle a little, as if seen slightly from above
  depth: 1.2, // how far the near side of the ring comes forward (and the far side goes back)
  baseAngle: Math.PI, // the current card sits on the left
  activeScale: 1.85, // the current card is this much larger
  turn: 0.55, // how much each card turns its outer edge towards the viewer
  lift: 0.9, // the current card comes this much further forward, clear of its neighbours
};

/** Shortest signed distance from `progress` to `index` round a ring of `total` cards. */
function ringDistance(index, progress, total) {
  let d = (((index - progress) % total) + total) % total;
  if (d > total / 2) d -= total;
  return d;
}

export function ringPlacement(index, progress, total, ring = RING) {
  const d = ringDistance(index, progress, total);
  const angle = ring.baseAngle + d * ((2 * Math.PI) / total);
  const facing = (1 + Math.cos(angle - ring.baseAngle)) / 2; // 1 at the current card, 0 opposite
  const emphasis = Math.max(0, 1 - Math.abs(d)); // 1 for the current card, 0 from its neighbours on

  return {
    d,
    angle,
    facing,
    emphasis,
    x: Math.cos(angle) * ring.radius,
    y: Math.sin(angle) * ring.radius * ring.squash,
    z: (facing - 0.5) * 2 * ring.depth + emphasis * ring.lift,
    scale: 1 + emphasis * (ring.activeScale - 1),
    opacity: 1, // cards are always solid
    brightness: 0.55 + 0.45 * facing, // cards at the back are darker, not see-through
    rotX: Math.sin(angle) * 0.28, // cards above and below tip towards the light
    rotY: -Math.cos(angle) * ring.turn * (1 - 0.6 * emphasis), // outer edge comes forward; the current card faces you
    rotZ: -Math.sin(angle) * 0.12, // a slight lean with the curve
  };
}

/** The card closest to the current progress. */
export function activeIndexFor(progress, total) {
  return Math.min(total - 1, Math.max(0, Math.round(progress)));
}

/** Scroll position (0 to 1 through the section) at which a card is in front. */
export function progressForIndex(index, total) {
  return total <= 1 ? 0 : index / (total - 1);
}

/**
 * Eases travel so it lingers on each card and moves quickly between them:
 * stopping the scroll between two cards lands near one. Lands exactly on whole
 * numbers and never runs backwards.
 */
export function restOnCards(progress, strength = 0.85) {
  const whole = Math.floor(progress);
  const f = progress - whole;
  return whole + f - (Math.sin(2 * Math.PI * f) / (2 * Math.PI)) * strength;
}
