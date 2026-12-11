import { expect, it } from 'vitest';
import { label } from './label';
const H = 3600, mk = (hrs: [number, number][]) => hrs.map(([h, v]) => ({ t: h * H, o: 1, h: 1, l: 1, c: 1, v }));
it('dead when no volume after 24h', () => expect(label(0, mk([[0, 100], [3, 50]]))).toBe('dead'));
it('collapsed when 6h close < half the 1h close', () => {
  const c = mk([[1, 10], [6, 10], [30, 10]]); c[0].c = 1; c[1].c = 0.4;
  expect(label(0, c)).toBe('collapsed');
});
it('faded when day 3 volume < 10% of day 1', () => expect(label(0, mk([[2, 1000], [30, 500], [60, 10]]))).toBe('faded'));
it('alive otherwise', () => expect(label(0, mk([[2, 1000], [30, 500], [60, 400]]))).toBe('alive'));
