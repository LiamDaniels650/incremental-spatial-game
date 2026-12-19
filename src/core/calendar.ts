// Calendrier du jeu : le jour 0 est le lundi 1er mars 2027. Calculs en UTC, sans dépendre du fuseau.

export const START = { year: 2027, month: 3, day: 1 } as const;
const START_MS = Date.UTC(START.year, START.month - 1, START.day);
const DAY_MS = 86_400_000;

export interface GameDate { year: number; month: number; dayOfMonth: number; weekday: number /* 0 = lundi */ }

export function dateOf(day: number): GameDate {
  const d = new Date(START_MS + day * DAY_MS);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, dayOfMonth: d.getUTCDate(), weekday: (d.getUTCDay() + 6) % 7 };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export const isFirstOfMonth = (day: number) => dateOf(day).dayOfMonth === 1;
export function isLastOfMonth(day: number): boolean {
  const d = dateOf(day);
  return d.dayOfMonth === daysInMonth(d.year, d.month);
}
export function isFirstOfYear(day: number): boolean {
  const d = dateOf(day);
  return d.month === 1 && d.dayOfMonth === 1;
}

export type Season = 'printemps' | 'ete' | 'automne' | 'hiver';
export function season(day: number): Season {
  const m = dateOf(day).month;
  if (m >= 3 && m <= 5) return 'printemps';
  if (m >= 6 && m <= 8) return 'ete';
  if (m >= 9 && m <= 11) return 'automne';
  return 'hiver';
}

/** Jour de jeu d'une date du calendrier (pour les tests et le contenu daté). */
export function dayOf(year: number, month: number, dayOfMonth: number): number {
  return Math.round((Date.UTC(year, month - 1, dayOfMonth) - START_MS) / DAY_MS);
}
