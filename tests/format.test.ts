import { formatDate, formatMoney, formatNumber, formatPercent, roundCents } from '../src/core/format';

const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

test('argent en euros', () => {
  expect(plain(formatMoney(1234.5))).toBe('1 234,50 €');
  expect(plain(formatMoney(-12))).toBe('-12,00 €');
  expect(plain(formatMoney(Number.NaN))).toBe('0,00 €');
});

test('nombres, pourcentages, centimes', () => {
  expect(plain(formatNumber(12345))).toBe('12 345');
  expect(plain(formatNumber(3.14159, 1))).toBe('3,1');
  expect(plain(formatPercent(0.256))).toBe('26 %');
  expect(roundCents(1.005 + 0.004)).toBe(1.01);
  expect(roundCents(2.333)).toBe(2.33);
});

test('date en toutes lettres', () => {
  expect(formatDate(0)).toBe('lundi 1 mars 2027');
  expect(formatDate(5)).toBe('samedi 6 mars 2027');
});
