import { dateOf } from './calendar';

const money = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const finite = (x: number) => (Number.isFinite(x) ? x : 0);

export function roundCents(x: number): number {
  return Math.round(finite(x) * 100 + Number.EPSILON * 100) / 100;
}

export function formatMoney(x: number): string {
  return money.format(roundCents(x)).replace(/^−/, '-');
}

export function formatNumber(x: number, digits = 0): string {
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(finite(x));
}

export function formatPercent(x: number): string {
  return `${formatNumber(finite(x) * 100)} %`;
}

export function formatDate(day: number): string {
  const d = dateOf(day);
  return `${WEEKDAYS[d.weekday]} ${d.dayOfMonth} ${MONTHS[d.month - 1]} ${d.year}`;
}

export const weekdayName = (weekday: number) => WEEKDAYS[weekday];
export const monthName = (month: number) => MONTHS[month - 1];
