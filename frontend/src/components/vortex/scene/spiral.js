/*
  Where each card sits on the spiral, as pure maths (no Three.js), so it can be tested.

  `progress` is how far the viewer has travelled, in cards: 0 = first card in front,
  2.5 = halfway between the third and fourth. For a card, d = index - progress:
    d = 0      the current card, nearest the camera
    d > 0      cards ahead: each turns further round the centre, goes deeper and
               moves closer to the middle, so the spiral converges on the light
    -1 < d < 0 the card just passed, flying out past the camera and fading quickly
*/

export const SPIRAL = {
  angleStep: 0.78, // radians turned per card
  baseAngle: -0.42, // where the current card sits (slightly below right of centre)
  radius: 3.1, // distance of the current card from the centre
  shrink: 0.8, // each card ahead is this much closer to the centre
  depthStep: 2.7, // distance between cards along the tunnel
  squash: 0.62, // flattens the circle into an ellipse to fit wide screens
  visibleAhead: 7, // cards further ahead than this are hidden
};

export function cardPlacement(index, progress, spiral = SPIRAL) {
  const d = index - progress;
  const angle = spiral.baseAngle + d * spiral.angleStep;
  const r = spiral.radius * spiral.shrink ** d;
  const x = Math.cos(angle) * r;
  const y = Math.sin(angle) * r * spiral.squash;
  const z = -d * spiral.depthStep;

  let opacity = 1;
  if (d <= -1 || d >= spiral.visibleAhead) opacity = 0;
  else if (d < -0.25) opacity = Math.max(0, (0.85 + d) / 0.6); // passed cards stay solid briefly, then fade
  else if (d > spiral.visibleAhead - 1) opacity = spiral.visibleAhead - d;

  return {
    x,
    y,
    z,
    angle,
    opacity,
    rotY: -x * 0.09, // turn slightly towards the centre
    rotZ: -Math.cos(angle) * 0.06, // lean with the curve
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
 * stopping the scroll between two cards lands near one, not on two half-faded
 * cards. Lands exactly on whole numbers and never runs backwards.
 */
export function restOnCards(progress, strength = 0.85) {
  const whole = Math.floor(progress);
  const f = progress - whole;
  return whole + f - (Math.sin(2 * Math.PI * f) / (2 * Math.PI)) * strength;
}
