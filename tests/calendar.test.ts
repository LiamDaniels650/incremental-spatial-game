import { dateOf, daysInMonth, isFirstOfMonth, isLastOfMonth, isFirstOfYear, season } from '../src/core/calendar';

test('jour 0 : lundi 1er mars 2027', () => {
  expect(dateOf(0)).toEqual({ year: 2027, month: 3, dayOfMonth: 1, weekday: 0 });
});

test('mois et années', () => {
  expect(dateOf(31)).toMatchObject({ year: 2027, month: 4, dayOfMonth: 1 });
  expect(dateOf(306)).toMatchObject({ year: 2028, month: 1, dayOfMonth: 1 });
  expect(daysInMonth(2028, 2)).toBe(29);
  expect(daysInMonth(2027, 2)).toBe(28);
  expect(dateOf(365 + 365 - 1).year).toBe(2029);
  expect(dateOf(366)).toMatchObject({ year: 2028, month: 3, dayOfMonth: 1 });
});

test('repères du calendrier', () => {
  expect(isLastOfMonth(30)).toBe(true);
  expect(isFirstOfMonth(31)).toBe(true);
  expect(isFirstOfMonth(30)).toBe(false);
  expect(isFirstOfYear(306)).toBe(true);
  expect(dateOf(5).weekday).toBe(5); // samedi 6 mars
  expect(season(0)).toBe('printemps');
  expect(season(130)).toBe('ete'); // 9 juillet
  expect(season(300)).toBe('hiver'); // 26 décembre
});
