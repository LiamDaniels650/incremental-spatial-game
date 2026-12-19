import { formatNumber, formatDuration } from '../src/core/format';

test.each([
  [0, '0'], [5.25, '5.3'], [42.7, '42'], [1500, '1.50K'], [2.34e6, '2.34M'], [1e9, '1.00B'], [1.5e12, '1.50T'],
  [1e15, '1.00Qa'], [1e18, '1.00Qi'], [1e33, '1.00e33'], ['1e500', '1.00e500'],
] as [number | string, string][])('formatNumber(%s) = %s', (x, s) => expect(formatNumber(x)).toBe(s));

test('NaN affiche 0', () => expect(formatNumber(NaN)).toBe('0'));
test('négatifs', () => expect(formatNumber(-1500)).toBe('-1.50K'));
test('durées', () => {
  expect(formatDuration(45)).toBe('45 s');
  expect(formatDuration(18720)).toBe('5 h 12 min');
  expect(formatDuration(183600)).toBe('2 j 3 h');
  expect(formatDuration(150)).toBe('2 min 30 s');
});
