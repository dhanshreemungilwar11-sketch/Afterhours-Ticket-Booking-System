import { describe, expect, it } from 'vitest';
import { activeIndexFor, progressForIndex, restOnCards, ringPlacement, RING } from '../ring';

const N = 12;

describe('ring placement', () => {
  it('puts the current card on the left of the ring, nearest the camera, largest and fully visible', () => {
    const current = ringPlacement(3, 3, N);
    expect(current.x).toBeLessThan(0);
    expect(Math.abs(current.y)).toBeLessThan(0.01);
    expect(current.opacity).toBe(1);
    for (let i = 0; i < N; i += 1) {
      if (i === 3) continue;
      const other = ringPlacement(i, 3, N);
      expect(current.z).toBeGreaterThan(other.z);
      expect(current.scale).toBeGreaterThan(other.scale);
    }
  });

  it('spaces the cards evenly round a full circle', () => {
    const step = (2 * Math.PI) / N;
    for (let i = 0; i < N - 1; i += 1) {
      const a = ringPlacement(i, 0, N).angle;
      const b = ringPlacement(i + 1, 0, N).angle;
      const gap = (((b - a) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); // angles wrap round the circle
      expect(gap).toBeCloseTo(step);
    }
  });

  it('puts the card opposite the current one furthest back', () => {
    const far = ringPlacement(6, 0, N);
    for (let i = 0; i < N; i += 1) expect(far.z).toBeLessThanOrEqual(ringPlacement(i, 0, N).z + 1e-9);
    expect(far.x).toBeGreaterThan(0);
  });

  it('keeps every card solid (no see-through cards), darkening those at the back instead', () => {
    for (let i = 0; i < N; i += 1) expect(ringPlacement(i, 0, N).opacity).toBe(1);
    for (let i = 0; i < N; i += 1) expect(ringPlacement(i, 0, N).brightness).toBeGreaterThan(0.5);
    expect(ringPlacement(6, 0, N).brightness).toBeLessThan(ringPlacement(1, 0, N).brightness);
    expect(ringPlacement(0, 0, N).brightness).toBe(1);
  });

  it('turns each card so its outer edge comes towards the viewer', () => {
    expect(ringPlacement(0, 0, N).rotY).toBeGreaterThan(0); // left side of the ring
    expect(ringPlacement(6, 0, N).rotY).toBeLessThan(0); // right side
  });

  it('loops: moving past the last card wraps smoothly back to the first', () => {
    const before = ringPlacement(0, 11.49, N);
    const after = ringPlacement(0, 11.51, N);
    expect(Math.abs(before.x - after.x)).toBeLessThan(0.1);
    expect(Math.abs(before.y - after.y)).toBeLessThan(0.1);
  });

  it('moves smoothly: a small change in progress moves a card only a little', () => {
    const a = ringPlacement(4, 2, N);
    const b = ringPlacement(4, 2.01, N);
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(0.1);
  });

  it('exposes its shape settings', () => {
    expect(RING.radius).toBeGreaterThan(0);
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
