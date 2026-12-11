import { describe, expect, it } from 'vitest';
import { cardPlacement, activeIndexFor, progressForIndex, restOnCards, SPIRAL } from '../spiral';

const radius = ({ x, y }) => Math.hypot(x, y / SPIRAL.squash);

describe('spiral placement', () => {
  it('puts the current card nearest the camera and fully visible', () => {
    const current = cardPlacement(3, 3);
    const next = cardPlacement(4, 3);
    expect(current.opacity).toBe(1);
    expect(current.z).toBeGreaterThan(next.z);
  });

  it('draws later cards deeper and closer to the centre, so they converge on the light', () => {
    let previous = cardPlacement(0, 0);
    for (let i = 1; i < 10; i += 1) {
      const card = cardPlacement(i, 0);
      expect(card.z).toBeLessThan(previous.z);
      expect(radius(card)).toBeLessThan(radius(previous));
      previous = card;
    }
  });

  it('turns each card around the centre, forming a spiral', () => {
    const angles = [0, 1, 2].map((i) => cardPlacement(i, 0).angle);
    expect(angles[1] - angles[0]).toBeCloseTo(SPIRAL.angleStep);
    expect(angles[2] - angles[1]).toBeCloseTo(SPIRAL.angleStep);
  });

  it('hides cards the viewer has already travelled past', () => {
    expect(cardPlacement(0, 1).opacity).toBe(0);
    expect(cardPlacement(0, 0.5).opacity).toBeGreaterThan(0);
    expect(cardPlacement(0, 0.5).opacity).toBeLessThan(1);
  });

  it('moves smoothly: a small change in progress moves a card only a little', () => {
    const a = cardPlacement(5, 2);
    const b = cardPlacement(5, 2.01);
    expect(Math.abs(a.z - b.z)).toBeLessThan(0.1);
    expect(Math.abs(a.x - b.x)).toBeLessThan(0.1);
  });

  it('fades cards out in the far distance instead of popping in', () => {
    expect(cardPlacement(SPIRAL.visibleAhead + 1, 0).opacity).toBe(0);
    expect(cardPlacement(SPIRAL.visibleAhead - 0.5, 0).opacity).toBeGreaterThan(0);
  });
});

describe('progress and the current card', () => {
  it('rounds progress to the nearest card and stays within the list', () => {
    expect(activeIndexFor(0, 12)).toBe(0);
    expect(activeIndexFor(2.4, 12)).toBe(2);
    expect(activeIndexFor(2.6, 12)).toBe(3);
    expect(activeIndexFor(-1, 12)).toBe(0);
    expect(activeIndexFor(40, 12)).toBe(11);
  });

  it('maps scroll through the section (0 to 1) onto the cards, first to last', () => {
    expect(progressForIndex(0, 12)).toBe(0);
    expect(progressForIndex(11, 12)).toBe(1);
    expect(progressForIndex(3, 12)).toBeCloseTo(3 / 11);
  });
});

describe('resting on cards', () => {
  it('lands exactly on each card', () => {
    for (const p of [0, 1, 2, 7]) expect(restOnCards(p)).toBeCloseTo(p);
  });

  it('lingers near each card and moves faster between them, so a stop between two lands near one', () => {
    expect(restOnCards(3.3)).toBeLessThan(3.2);
    expect(restOnCards(3.7)).toBeGreaterThan(3.8);
    expect(restOnCards(3.5)).toBeCloseTo(3.5);
  });

  it('never goes backwards as you scroll forwards', () => {
    let previous = -Infinity;
    for (let p = 0; p <= 4; p += 0.05) {
      const value = restOnCards(p);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });
});
