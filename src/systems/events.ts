// §14 — Tirage et résolution des événements, plus les cartes internes (sauvegarde, augmentation, démission).
import { formatMoney } from '../core/format';
import type { GameState } from '../core/types';
import { EVENTS } from '../content/events';
import { EVENT_RULES } from '../content/stages';
import { ROLES } from '../content/staff';
import { acceptSafeguard, liquidate, overdraftLimit } from './finance';
import { answerRaise } from './staff';
import { nextRandom } from '../core/rng';

export interface BuiltinCard { title: string; text: string; choices: { label: string; detail: string; apply: (s: GameState) => GameState }[] }

export function rollEvent(s: GameState, rng: () => number): GameState {
  if (s.event || s.day - s.lastEventDay < EVENT_RULES.minGap) return s;
  if (rng() >= EVENT_RULES.chance) return s;
  const pool = EVENTS.filter(e => e.stage <= s.stage && (!e.onlyStage1 || s.stage === 1) && (!e.condition || e.condition(s)));
  if (pool.length === 0) return s;
  const e = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
  return { ...s, event: { id: e.id }, lastEventDay: s.day };
}

const employeeOf = (s: GameState) => s.staff.find(e => e.id === s.event?.data?.employee);

export function builtinCard(s: GameState): BuiltinCard | null {
  const id = s.event?.id;
  if (id === 'sauvegarde') {
    return {
      title: 'Procédure de sauvegarde',
      text: 'Votre compte est au-delà du découvert autorisé depuis 30 jours. La banque propose une procédure de sauvegarde.',
      choices: [
        { label: 'Accepter la sauvegarde', detail: 'Mensualités suspendues 6 mois puis majorées de 10 %, réputation −15, découvert remis à zéro', apply: acceptSafeguard },
        { label: 'Liquider l\u2019entreprise', detail: `Retour à l\u2019étal avec ${formatMoney(1000)}, vos compétences sont gardées`, apply: liquidate },
      ],
    };
  }
  const e = employeeOf(s);
  if (id === 'raise_request' && e) {
    const target = ROLES[e.role].salaries[e.level - 1] ?? e.salary;
    return {
      title: `${e.firstName} demande une augmentation`,
      text: `${e.firstName} ${e.lastName} a atteint le niveau ${e.level} et demande le salaire qui va avec.`,
      choices: [
        { label: 'Accepter', detail: `Salaire ${formatMoney(Math.max(target, e.salary))} par mois, moral +8`, apply: x => answerRaise(x, e.id, true) },
        { label: 'Refuser', detail: 'Moral −10', apply: x => answerRaise(x, e.id, false) },
      ],
    };
  }
  if (id === 'resignation_notice' && e) {
    return {
      title: `${e.firstName} donne sa démission`,
      text: `${e.firstName} ${e.lastName} part dans ${Math.max(0, (e.leavingDay ?? s.day) - s.day)} jours.`,
      choices: [
        { label: 'Le retenir (+10 %)', detail: `Salaire ${formatMoney(e.salary * 1.1)}, moral +10`, apply: x => ({ ...x, staff: x.staff.map(y => (y.id === e.id ? { ...y, leavingDay: null, salary: Math.round(y.salary * 110) / 100, morale: Math.min(100, y.morale + 10) } : y)) }) },
        { label: 'Le laisser partir', detail: 'Pensez à recruter', apply: x => x },
      ],
    };
  }
  return null;
}

const overdraftWarning = (s: GameState, after: GameState) => (after.cash < s.cash && after.cash < 0 ? (after.cash < -overdraftLimit(s) ? ' — au-delà du découvert autorisé' : ' — vous passerez à découvert') : '');

export function eventChoices(s: GameState): { label: string; detail: string }[] {
  const card = builtinCard(s);
  if (card) return card.choices.map(c => ({ label: c.label, detail: c.detail }));
  const def = EVENTS.find(e => e.id === s.event?.id);
  if (!def) return [];
  return def.choices.map(c => {
    const after = c.apply(s, () => 0.5);
    return { label: c.label, detail: (c.detail(s) + overdraftWarning(s, after)).replace(/^ — /, '') };
  });
}

export function eventTitle(s: GameState): { title: string; text: string } | null {
  const card = builtinCard(s);
  if (card) return { title: card.title, text: card.text };
  const def = EVENTS.find(e => e.id === s.event?.id);
  return def ? { title: def.title, text: def.text } : null;
}

export function resolveEvent(s: GameState, choice: number, rng: () => number): GameState {
  if (!s.event) return s;
  const card = builtinCard(s);
  if (card) {
    const c = card.choices[choice];
    if (!c) return s;
    const out = c.apply(s);
    return { ...out, event: out.event === s.event ? null : out.event };
  }
  const def = EVENTS.find(e => e.id === s.event!.id);
  const c = def?.choices[choice];
  if (!c) return { ...s, event: null };
  return { ...c.apply(s, rng), event: null };
}


/** Résout l'événement avec la graine stockée dans la partie (déterministe), puis l'avance. */
export function resolveEventSeeded(s: GameState, choice: number): GameState {
  let seed = s.rng;
  const rng = () => { const [v, n] = nextRandom(seed); seed = n; return v; };
  const out = resolveEvent(s, choice, rng);
  return out === s ? s : { ...out, rng: seed === s.rng ? nextRandom(seed)[1] : seed };
}
