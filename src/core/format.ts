import { Decimal, type DecimalSource } from './decimal';

const SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];

export function formatNumber(x: DecimalSource): string {
  const d = new Decimal(x);
  if (Number.isNaN(d.sign) || Number.isNaN(d.mag) || Number.isNaN(d.layer)) return '0';
  if (d.sign < 0) return '-' + formatNumber(d.neg());
  if (!Number.isFinite(d.mag)) return '∞';
  if (d.lt(10)) {
    const n = d.toNumber();
    if (n === 0) return '0';
    return (Math.round(n * 10) / 10).toFixed(1);
  }
  if (d.lt(1000)) return String(Math.floor(d.toNumber()));
  if (d.lt(1e33)) {
    const n = d.toNumber();
    let tier = Math.floor(Math.log10(n) / 3);
    let m = n / Math.pow(10, tier * 3);
    if (Number(m.toFixed(2)) >= 1000) { tier += 1; m /= 1000; }
    if (tier < SUFFIXES.length) return m.toFixed(2) + SUFFIXES[tier];
  }
  // notation scientifique
  if (d.layer <= 1) {
    let e = Math.floor(d.log10().toNumber());
    let m = d.div(Decimal.pow(10, e)).toNumber();
    if (Number(m.toFixed(2)) >= 10) { m /= 10; e += 1; }
    return m.toFixed(2) + 'e' + e;
  }
  return 'e' + formatNumber(d.log10());
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return h > 0 ? `${d} j ${h} h` : `${d} j`;
  if (h > 0) return m > 0 ? `${h} h ${m} min` : `${h} h`;
  if (m > 0) return sec > 0 ? `${m} min ${sec} s` : `${m} min`;
  return `${sec} s`;
}
