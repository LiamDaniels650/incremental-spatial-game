# Empire — jalon 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the space-station game with « Empire », a business-creation incremental game covering eras 1–3 (Garage, Boutique, PME), three sectors and the first resale prestige.

**Architecture:** Pure immutable engine (`src/core`, `src/systems`) over typed content data (`src/content`), a Svelte 5 store and components (`src/ui`), and a simulation bot (`src/sim`) that tunes pacing. Every action returns a new state, or the same object when impossible. Rates are computed from state and cached per state object.

**Tech Stack:** Vite, Svelte 5 (runes), TypeScript strict, Vitest, break_eternity.js, tsx, @fontsource packages.

**Spec:** `docs/superpowers/specs/2026-12-19-entreprise-design.md` and its content file `docs/superpowers/specs/2026-12-19-entreprise-contenu-jalon-1.md` (all values come from there; section numbers below are its « § »).

## Global Constraints

- All player-facing text in French. Number formatting through `formatNumber` / `formatMoney` / `formatDuration`.
- Cash, ideas, earnings, sales are `Decimal`; reputation, levels, counts, multipliers are `number`.
- Cash never goes below 0. The founder always produces 0,4 u/s on the first unlocked line and 0,02 idée/s, for free.
- Offline: cap 8 h, +4 h per `patience` level, 24 h base with research `gerant`; no events offline; 24 h offline simulates in under 1 s.
- Saves: key `empire-save`, backup key `empire-save-backup`, `CURRENT_VERSION = 1`, Decimals serialized as `"D:<string>"`, base64 export/import.
- Content is data: adding a product, research, event, objective or achievement needs no engine change.
- No native `alert` / `confirm` / `prompt` (blocked when hosted): use the in-game `ConfirmDialog`.
- The old space game is deleted (it stays in git history). Keep and reuse: `src/core/decimal.ts`, `format.ts`, `rng.ts` with their tests, `tests/helpers/storage.ts`, the `safeStorage` + `ask()` pattern of `src/ui/game.svelte.ts`, `ConfirmDialog.svelte`.
- Pacing targets (design « Laissé au constructeur »): first purchase < 30 s, first research < 5 min, era 2 in 45 min–2 h, era 3 in 3–8 h, first resale 8–48 h, never > 30 min without a mission before era 3.

## Review Focus

1. Cash at 0 while salaries exceed margin: cash stays ≥ 0, staff run at the payable ratio, founder keeps selling, cash recovers — no soft-lock (Task 3).
2. Extreme prices and empty lines: price 25 % or 400 %, a line with 0 capacity, a sector with all rivals bought — rates stay finite (no NaN / Infinity) (Task 3).
3. Automations at the edge: auto-price on a line with capacity 0, auto-hire with full premises, auto-buy with cash 0 — never negative cash, never NaN price (Task 7).
4. Resale when diluted: ownership after three rounds (0,612) and a gain that rounds to 0 renown — resale refused, state unchanged (Task 11).
5. Corrupt, truncated, or future-version save, and a clock that goes backwards: backup kept, new game started, no crash (Task 10).

---

### Task 1: Clean slate, core types and new game

**Files:**
- Delete: `src/content/*`, `src/systems/*`, `src/sim/bot.ts`, `scripts/*`, `src/ui/components/*` except `ConfirmDialog.svelte`, `src/ui/labels.ts`, all `tests/*.test.ts` except `format.test.ts` and `rng.test.ts`, `tests/helpers/state.ts`, old docs `docs/superpowers/specs/2026-12-19-base-spatiale-design.md`, `docs/superpowers/specs/2026-12-19-contenu-jalon-1.md`, `docs/superpowers/plans/2026-12-19-jalon-1.md`.
- Rewrite: `src/core/types.ts`, `src/core/state.ts`; stub `src/ui/App.svelte` (title only) so the build passes; `index.html` title « Empire » and its `claude:search` meta; `README.md` (French, new game).
- Modify: `src/core/format.ts` (add `formatMoney`).
- Test: `tests/state.test.ts`, `tests/format.test.ts`, `tests/helpers/state.ts` (new fixture).

**Interfaces:**
- Produces in `src/core/types.ts`:
  - `type SectorId = 'boulangerie' | 'applis' | 'mode'`; `ProductId` (the 18 ids of §3); `RoleId = 'artisan' | 'chercheur' | 'commercial' | 'manager'`; `PremisesId` (6 ids of §5); `AutomationId = 'auto_prix' | 'auto_equipement' | 'auto_recrutement' | 'auto_recherche' | 'auto_mises_a_jour'`; `LoanId`, `RoundId`, `TalentId` (ids of §10, §11, §13); `Era = 1 | 2 | 3`.
  - `interface Line { artisans: number; equipment: number; quality: number; priceMult: number; freshness: number }`
  - `interface Company { sector: SectorId; era: Era; premises: PremisesId; lines: Partial<Record<ProductId, Line>>; staff: Record<'chercheur' | 'commercial' | 'manager', number>; hired: Record<RoleId, number>; research: string[]; campaign: number; automations: AutomationId[]; loans: LoanId[]; loansTaken: LoanId[]; rounds: RoundId[]; ownership: number; rivalsBought: string[]; foundedAt: number }`
  - `interface Effect { target: 'appeal' | 'production' | 'salaries' | 'unitCost'; factor: number; endsAt: number }`
  - `interface ActiveEvent { id: string; expiresAt: number }`
  - `interface Stats { earned: Decimal; earnedRun: Decimal; sales: Decimal; salesRun: Decimal; activeTime: number; offlineTime: number; longestOffline: number; eventsResolved: number; resales: number; priceAdjusted: boolean; era3Fastest: number | null; trendSalesThisSeason: number }`
  - `interface GameState { version: number; seed: number; clock: number; lastTick: number; cash: Decimal; ideas: Decimal; reputation: number; company: Company; renown: Decimal; renownEver: Decimal; talents: Partial<Record<TalentId, number>>; sectorsFounded: SectorId[]; effects: Effect[]; event: ActiveEvent | null; nextEventAt: number; objectiveIndex: number; achievements: string[]; stats: Stats; settings: { buyAmount: 1 | 10 | 'max' } }`
- Produces in `src/core/state.ts`: `CURRENT_VERSION = 1`; `newLine(): Line` (`priceMult 1`, `freshness 1`, rest 0); `newCompany(sector: SectorId, clock: number, firstProduct: ProductId): Company` (premises `garage`, era 1, ownership 1, one line for `firstProduct`); `newGame(now: number, seed: number): GameState` (cash 20, ideas 0, reputation 20, sector `boulangerie` with `cookies`, `nextEventAt` 300).
- Produces in `src/core/format.ts`: `formatMoney(x: Decimal | number): string` → `formatNumber(x) + ' €'`.
- Produces in `tests/helpers/state.ts`: `game(opts?: { cash?: number; ideas?: number; reputation?: number; sector?: SectorId; era?: Era; premises?: PremisesId; lines?: Partial<Record<ProductId, Partial<Line>>>; staff?: Partial<Company['staff']>; research?: string[]; objectiveIndex?: number }): GameState` — objectives disabled by default (`objectiveIndex: 999`).

- [ ] **Step 1: Delete the old game files listed above**, keep the listed survivors. Run `npm test` → only format and rng tests run.
- [ ] **Step 2: Write `tests/state.test.ts`**: `newGame` → `cash` equals 20, `reputation` 20, `company.sector` `'boulangerie'`, `Object.keys(company.lines)` equals `['cookies']`, `company.lines.cookies.priceMult` 1, `company.ownership` 1, `version` 1; `newCompany('applis', 50, 'appli').foundedAt` 50. In `format.test.ts`: `formatMoney(1500)` is `'1.50K €'`.
- [ ] **Step 3: Run** `npx vitest run tests/state.test.ts tests/format.test.ts` → FAIL (module not found).
- [ ] **Step 4: Implement** types, state, `formatMoney`, fixture, stub App, title, README.
- [ ] **Step 5: Run** `npm test && npm run check` → PASS, 0 errors.
- [ ] **Step 6: Commit** « Replace the space game with the Empire core state ».

### Task 2: Content data

**Files:**
- Create: `src/content/types.ts`, `sectors.ts` (sectors, products, rivals, §3), `roles.ts` (§4 roles and automations), `premises.ts` (§5), `eras.ts` (§2 zones, §6 era steps, §7 campaign caps, §8 quality caps), `research.ts` (§9), `finance.ts` (§10 loans, §11 rounds), `talents.ts` (§13), `events.ts` (§14), `objectives.ts` (§15), `achievements.ts` (§16), `index.ts`.
- Test: `tests/content.test.ts`

**Interfaces:**
- Produces (in `src/content/types.ts`):
  - `ProductDef { id; sector; name; unitCost; refPrice; market; elasticity; rate; equipBase; unlock: { era?: Era; research?: string } }`
  - `SectorDef { id; name; brand; products: ProductId[]; rivals: { id: string; name: string; strength: number }[]; unlockRenown: number }`
  - `RoleDef { id; name; salary: number; hireFee: number; era: Era }` — salary scales `× 3^(era−1)` (manager `× 3^(era−2)`) in systems, not here.
  - `PremisesDef { id; name; seats; rent; price; era: Era; research?: string }`
  - `ResearchEffect = { kind: 'artisanRate' | 'unitCost' | 'rent' | 'appeal' | 'ideas' | 'market' | 'managerFee'; factor: number; sector?: SectorId; product?: ProductId } | { kind: 'reputationTarget'; add: number } | { kind: 'campaignStep'; value: number } | { kind: 'offlineHours'; hours: number } | { kind: 'freshnessDecay'; factor: number } | { kind: 'trend'; factor: number; preview: true } | { kind: 'unlock' }`
  - `ResearchDef { id; name; cost: number; sector?: SectorId; requires: string[]; era?: Era; effects: ResearchEffect[] }`
  - `EventChoice { label: string; effects: EventEffect[]; chance?: { p: number; fail: EventEffect[] } }`, `EventEffect = { kind: 'cash'; m: number } | { kind: 'ideas'; m: number } | { kind: 'reputation'; add: number } | { kind: 'effect'; target: Effect['target']; factor: number; minutes: number } | { kind: 'prices'; factor: number } | { kind: 'freshness'; factor: number } | { kind: 'ownership'; add: number }`, `EventDef { id; title; text; sector?: SectorId; minEra: Era; choices: EventChoice[] }` (cash/ideas `m` are multiples of M / I from §14).
  - `ObjectiveDef { text; check(s: GameState): boolean; reward: { cash?: number; ideas?: number; renown?: number }; progress?(s): [number, number] }`
  - `AchievementDef { id; name; description; check(s: GameState, ctx: { offlineSeconds: number }): boolean }`
  - `TalentDef { id; name; description; base: number; max?: number }`, `LoanDef { id; name; amount: number; rate: number; era: Era }`, `RoundDef { id; name; share: number; minValuation: number; requires?: RoundId }`.
- Objective and achievement checks that need system helpers (profit/s, valuation) import them from `src/systems` lazily via functions defined in Task 3/6; until those exist, those checks return `false` and are covered in Task 9.

- [ ] **Step 1: Write `tests/content.test.ts`**: counts — 3 sectors, 18 products (6 per sector), 4 roles, 6 premises, 35 research, 5 loans, 3 rounds, 10 talents, 21 events, 40 objectives, 32 achievements; every `requires` id exists; every product with `unlock.research` names an existing research of the same sector; every event has 1–3 choices; ids unique per collection; key values: `PRODUCTS.cookies` `{ unitCost: 0.3, refPrice: 1.5, market: 2, elasticity: 1.6, rate: 0.5, equipBase: 10 }`, `PREMISES.usine.price` 2e7, `RESEARCH.structuration.cost` 25000, `SECTORS.mode.unlockRenown` 50, `ROUNDS.serie_b.share` 0.2.
- [ ] **Step 2: Run** `npx vitest run tests/content.test.ts` → FAIL.
- [ ] **Step 3: Transcribe** §2–§16 into the content files.
- [ ] **Step 4: Run** → PASS; `npm run check` → 0 errors.
- [ ] **Step 5: Commit** « Add Empire milestone 1 content ».

### Task 3: Modifiers and economy

**Files:**
- Create: `src/systems/modifiers.ts`, `src/systems/economy.ts`, `src/systems/unlocks.ts`
- Test: `tests/economy.test.ts`, `tests/modifiers.test.ts`

**Interfaces:**
- `unlocks.ts`: `hasResearch(s, id): boolean`; `isProductUnlocked(s, id): boolean` (sector match, era ≥ unlock.era, research owned); `unlockedProducts(s): ProductId[]` (content order); `zone(s): { name: string; market: number; rivals: number }`.
- `modifiers.ts`: `mult(s, kind, opts?: { sector?: SectorId; product?: ProductId }): number` — product of research effects of that kind (filtered by sector/product), talents (§13), active `Effect`s of the matching target, and for `'revenue'` the renown and achievement bonuses (`(1 + 0.02 × renownEver) × (1 + 0.01 × achievements)`). `reputationTarget(s, servedRatio, avgQuality): number` (§ design formula + research adds, clamp 0–100). `trendOf(s): { trend: ProductId | null; out: ProductId | null; next: ProductId | null }` (mode sector only; season index `floor(clock / 900)`, seeded by `seed + index`). `salary(s, role): number`.
- `economy.ts`:
  - `interface LineRates { product: ProductId; capacity: number; demand: number; sales: number; price: number; revenue: Decimal; cogs: Decimal; appeal: number; share: number }`
  - `interface Rates { lines: LineRates[]; revenue: Decimal; cogs: Decimal; salaries: Decimal; rent: Decimal; interest: Decimal; profit: Decimal; ideas: Decimal; staffEff: number; staffCount: number; seats: number; servedRatio: number; reputationTarget: number }`
  - `computeRates(s: GameState): Rates` — formulas of the design « Formules »; cached in a `WeakMap<GameState, Rates>`. When `s.cash` is 0 and profit at full staff is negative, `staffEff = clamp((revenue − cogs − rent − interest) / salaries, 0, 1)` computed from a second pass where artisans run at that ratio (founder output unaffected). All numbers finite.
  - `applyEconomy(s: GameState, dt: number, rates?: Rates): GameState` — cash += profit × dt floored at 0; ideas += ideas × dt; reputation moves toward target with time constant 600 s; applis lines lose freshness `dt / 1800` (× research factor, min 0.2); stats earned/earnedRun += revenue × dt, sales/salesRun += Σ sales × dt.

- [ ] **Step 1: Write failing tests** (`tests/economy.test.ts`), each with the value it pins:
  - `fondateur seul` : `game()` → `lines[0].capacity` 0.4, `ideas` 0.02, `salaries` 0.
  - `part de marché` : cookies, reputation 50, no staff → appeal `1 × 1 × 1 × (0.5 + 0.5)` = 1; share `1 / (1 + 0.6 + 1 + 1.5)` ≈ 0.2439; demand `2 × 1 × 1 × 0.2439` ≈ 0.4878.
  - `élasticité` : priceMult 2 → demand × `(1/2)^1.6`; price 3 €.
  - `ventes = min(capacité, demande)` and `revenue` = sales × price, `cogs` = sales × 0.3.
  - `équipement` : equipment 10 → capacity × `(1 + 5) × 2`.
  - `trésorerie jamais négative` (Review Focus 1): cash 0, 4 chercheurs, only the founder selling → `staffEff` < 1, founder line sales > 0, and after `applyEconomy(s, 3600)` cash ≥ 0 and finite.
  - `valeurs extrêmes finies` (Review Focus 2): priceMult 0.25 and 4, a line with 0 artisans on a non-founder product, every rival bought → every number in `Rates` is finite.
  - `réputation tend vers la cible` : after 600 s, reputation moved ~63 % of the way.
  - `fraîcheur des applis` : sector applis, after 1800 s freshness 0, clamped 0.2 → assert `0.2`; boulangerie lines keep 1.
  - `tendance de mode` : sector mode with 2 lines → `trendOf` returns two different products; same clock + seed → same result.
- [ ] **Step 2: Run** `npx vitest run tests/economy.test.ts tests/modifiers.test.ts` → FAIL.
- [ ] **Step 3: Implement** the three files.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add the Empire economy model ».

### Task 4: Player actions

**Files:**
- Create: `src/systems/actions.ts`
- Test: `tests/actions.test.ts`

**Interfaces:**
- `type Amount = 1 | 10 | 'max'`
- `hireFee(s, role, n = 1): Decimal` (geometric sum of `fee × 1.07^(hired[role] + k)`, recruteur talent, management research for managers); `hire(s, role, amount: Amount, product?: ProductId): GameState` (needs seats: `staffCount + n ≤ seats`; artisans need `product`); `fire(s, role, product?): GameState` (−1, no refund).
- `equipmentCost(s, product, amount): Decimal` (`equipBase × 1.15^level`, era factor none); `buyEquipment(s, product, amount): GameState`.
- `qualityCost(s, product): Decimal` (§8); `improveQuality(s, product): GameState` (cap by era).
- `setPrice(s, product, mult: number): GameState` (clamp 0.25–4, round to 0.05; sets `stats.priceAdjusted`).
- `campaignCost(s): Decimal` (§7); `launchCampaign(s): GameState` (cap by era).
- `canMoveTo(s, premises): boolean`; `moveTo(s, premises): GameState` (only to a bigger one; pays price).
- `unlockLine(s, product): GameState` — lines are created automatically for unlocked products by `syncLines(s): GameState` (called after research/era change), so this is `syncLines`.
- `canAdvanceEra(s): boolean`; `advanceEra(s): GameState` (§6, era + 1, `syncLines`; reaching era 3 records `stats.era3Fastest = min(previous, clock − company.foundedAt)`).
- `updateCost(s, product): Decimal` (§3 applis formula); `releaseUpdate(s, product): GameState` (freshness 1).
- Impossible action → same object.

- [ ] **Step 1: Write failing tests**: hire artisan on cookies costs 15 then 16.05 (×1.07); hiring past 4 seats in the garage → same object; `buyEquipment(…, 10)` cost equals Σ_{k<10} 10 × 1.15^k; `'max'` buys the most affordable count; `improveQuality` above 5 in era 1 → same object; `setPrice(s,'cookies',5)` → 4, `0.123` → 0.1 then clamped 0.25; `launchCampaign` costs 150 at level 0 (50 × 3), refused at level 3 in era 1; `moveTo('atelier')` needs `bail_commercial` and 1 500 €; `advanceEra` to 2 needs atelier + `gestion` + 10 000 € and then `pain` line exists; `releaseUpdate` on applis line rank 0 costs 5 ideas in era 1 and resets freshness to 1.
- [ ] **Step 2: Run** `npx vitest run tests/actions.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add player actions ».

### Task 5: Research

**Files:**
- Create: `src/systems/research.ts`
- Test: `tests/research.test.ts`

**Interfaces:**
- `researchStatus(s, id): 'owned' | 'available' | 'locked' | 'hidden'` (hidden = other sector); `canResearch(s, id): boolean`; `buyResearch(s, id): GameState` (pays ideas, then `syncLines`); `availableResearch(s): ResearchDef[]`; `offlineCapHours(s): number` (8, 24 with `gerant`, + 4 × patience).

- [ ] **Step 1: Write failing tests**: `organisation` costs 5 ideas, makes artisan rate ×1.25 in `computeRates`; `viennoiserie` creates the `croissants` line; `logistique` locked in era 1; applis research hidden in boulangerie; `offlineCapHours` 8 → 24 with gerant → 32 with patience 2; buying twice → same object.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add research ».

### Task 6: Finance

**Files:**
- Create: `src/systems/finance.ts`
- Test: `tests/finance.test.ts`

**Interfaces:**
- `debt(s): Decimal`; `valuation(s): Decimal` (design formula, era multiple 1 / 1.5 / 2 for eras 1 / 2 / 3, era 1 multiple 1); `takeLoan(s, id): GameState`; `repayLoan(s, id): GameState`; `canRaise(s, id): boolean`; `raise(s, id): GameState` (cash += valuation × share × 1.2; ownership × (1 − share)); `buyoutCost(s, rivalId): Decimal` (§12); `buyout(s, rivalId): GameState` (era 3; reputation +5).
- Interest stays computed in `computeRates` (Task 3) from `LOANS` data: Σ active loans `amount × rate`; `debt` here sums the same amounts.

- [ ] **Step 1: Write failing tests**: loan unavailable in era 1; `pret_10k` adds 10 000 cash, interest 0.2 €/s in rates, taken only once; repay removes it and costs 10 000; valuation with cash 1e6, profit 100/s, era 3 → `1e6 + 1800 × 100 × 2`; `amorcage` needs valuation ≥ 1e6, gives `V × 0.1 × 1.2`, ownership 0.9; three rounds → ownership 0.612; buyout of rival strength 1 costs 2e6, then 4e6 for the next; bought rival no longer counted in share.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add loans, fundraising and buyouts ».

### Task 7: Managers and automations

**Files:**
- Create: `src/systems/automation.ts`
- Test: `tests/automation.test.ts`

**Interfaces:**
- `toggleAutomation(s, id): GameState` (on only if `automations.length < staff.manager`; `auto_mises_a_jour` only in applis); `runAutomations(s): GameState` (§4 rules, once per call; the tick calls it once per elapsed second, offline included).
- `clearingPrice(s, product): number` — price multiplier where demand = capacity: `m = (demandAt1 / capacity)^(1/ε)`, clamped 0.25–4, rounded to 0.05; capacity 0 → keep current price.

- [ ] **Step 1: Write failing tests**: 0 managers → toggle refused; `auto_prix` with demand 4× capacity and ε 2 → price ×2; capacity 0 → price unchanged and finite (Review Focus 3); `auto_recrutement` with full seats → no hire; `auto_equipement` with cash 0 → unchanged; cash never negative after 1 000 calls with all automations on.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add manager automations ».

### Task 8: Events

**Files:**
- Create: `src/systems/events.ts`
- Test: `tests/events.test.ts`

**Interfaces:**
- `EVENT_LIFETIME = 120`; `eligibleEvents(s): EventDef[]` (era ≥ minEra, sector match); `tickEvents(s): GameState` (spawn at `nextEventAt` with seeded choice; expire; next = clock + 240 + rng × 240 after resolve or expiry); `amountM(s): Decimal`, `amountI(s): Decimal` (§14); `choiceAvailable(s, i): boolean` (cash/ideas costs affordable); `resolveEvent(s, i): GameState` (seeded chance; effects; `eventsResolved + 1`); `describeChoice(s, i): string` (French, amounts formatted).

- [ ] **Step 1: Write failing tests**: none in era 1; era 2 spawns deterministically by seed; expiry without effect schedules the next in [240, 480]; `commande` adds M = max(10, revenue × 300); unaffordable cost → choice unavailable and `resolveEvent` returns the same object; expired event → same object; effect `attrait ×1,5 pendant 10 min` changes appeal then expires; `prix_casses` « Suivre » multiplies every line price by 0.9 within clamps.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add events ».

### Task 9: Journal and achievements

**Files:**
- Create: `src/systems/progress.ts`; finish the checks left `false` in Task 2.
- Test: `tests/progress.test.ts`

**Interfaces:**
- `currentObjective(s): ObjectiveDef | null`; `checkProgress(s, ctx?: { offlineSeconds: number }): GameState` (at most one objective per call, every newly met achievement; rewards applied; renown rewards add to `renown` and `renownEver`); `newlyEarned(prev, next): string[]` (French toasts).

- [ ] **Step 1: Write failing tests**: objective 1 met after 10 sales → index 1 and cash +10; objective 11 uses profit/s ≥ 1; objective 32 uses valuation ≥ 1e7; achievement `prix_max` (≥ 1 u/s at ≥ 300 %), `rachat_3`, `fraicheur`, `absence_8h` via ctx; end of journal returns null and stays put.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add journal and achievements ».

### Task 10: Tick, offline and saves

**Files:**
- Create/rewrite: `src/core/tick.ts`, `src/core/offline.ts`, `src/core/save.ts`
- Test: `tests/tick.test.ts`, `tests/save.test.ts`

**Interfaces:**
- `tick(s, dt, { online: boolean; progress?: boolean }): GameState` — order: `applyEconomy`, clock += dt, drop expired effects, `runAutomations` once per whole second crossed, `tickEvents` if online, `checkProgress` unless `progress === false`. `dt ≤ 0` → same object.
- `offlineCapSeconds(s)`, `simulateOffline(s, seconds)` (steps of `max(10, total / 2000)`, progress checked once at the end, `longestOffline` updated).
- `serialize`, `deserialize` (validates the new shape), `saveGame`, `exportSave`, `importSave`, `loadGame(storage, now, seed): { state; offlineSeconds; previous? }` with keys `empire-save` / `empire-save-backup`.

- [ ] **Step 1: Write failing tests**: `dt 0` same object; tick advances clock and cash; automations run once per second; no event offline; 24 h offline in < 1 s (wall clock) and capped at 8 h by default; round-trip of `1e400` cash; corrupt text, truncated JSON and `version: 2` → new game + backup stored (Review Focus 5); clock backwards (`lastTick` in the future) → offline 0, no crash.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add tick, offline progress and saves ».

### Task 11: Resale, talents and sectors

**Files:**
- Create: `src/systems/resale.ts`
- Test: `tests/resale.test.ts`

**Interfaces:**
- `renownGain(s): Decimal` (§13 formula with ownership); `canResell(s): boolean` (era 3, valuation ≥ 1e7, gain ≥ 1); `availableSectors(s): SectorId[]` (by `renownEver`); `resell(s, sector: SectorId, now: number): GameState` — new company in that sector (first product of the sector), cash `20 × 10^capital`, reputation `20 + 10 × notoriete`, keeps the first `visionnaire` research ids in purchase order when they exist in the new sector or are common, resets effects/event, `resales + 1`, adds the sector to `sectorsFounded`.
- `talentCost(s, id): number` (`base × 2^level`); `canBuyTalent`, `buyTalent`.

- [ ] **Step 1: Write failing tests**: valuation 1e7 with ownership 1 → 10 renown; same valuation with ownership 0.612 → floor(10 × 0.612^0.4) = 8; valuation below 1e7, or a gain of 0 → `resell` returns the same object (Review Focus 4); resale into `applis` refused below 10 renownEver; after resale era 1, garage, line `appli`, renown kept, talents kept; `capital` 2 → starting cash 2 000; `visionnaire` 1 keeps the first research bought; talent cost doubles.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add resale, talents and sector unlocks ».

### Task 12: UI shell, street scene and product lines

Use superpowers:frontend-design for the visual pass (direction in the design « Rendu »).

**Files:**
- Rewrite: `src/ui/game.svelte.ts` (store: `state`, `rates`, `tab`, `toasts`, `offlineSeconds`, `offlineGains`, `question`, `dispatch`, `replace`, `ask`, `start`, `persist`, `dismissOffline`), `src/ui/App.svelte`, `src/ui/style.css`, `src/ui/labels.ts`.
- Create: `src/ui/components/TopBar.svelte` (cash, profit/s, ideas, reputation, era and zone), `StreetScene.svelte` (SVG: sky by local hour, the player's building by premises, three rival shopfronts that disappear when bought, passers-by count from demand, lit windows at night; `prefers-reduced-motion` stops animation), `ProductCard.svelte` (capacity vs demand bar, price slider 25–400 % step 5 with live margin, artisans ±, equipment ×1/×10/Max, recipe quality, freshness / trend badge), `LinesTab.svelte`, `Toasts.svelte`, `OfflineBanner.svelte`, keep `ConfirmDialog.svelte`.

- [ ] **Step 1: Implement** the store and components; tabs Entreprise · Équipe · Recherche · Finances · Journal · Revente (from era 3 or after a resale) · Options.
- [ ] **Step 2: Run** `npm run check && npm run build` → 0 errors.
- [ ] **Step 3: Browser check** (Playwright on `vite preview`, 1280×800 and 390×844): page loads with no console error, cash grows over 3 s, price slider changes the shown demand, no horizontal overflow on mobile; look at screenshots in light and dark.
- [ ] **Step 4: Commit** « Add the Empire interface: street scene and product lines ».

### Task 13: UI tabs

**Files:**
- Create: `src/ui/components/TeamTab.svelte` (roles, hire/fire, seats, premises move, automations toggles), `ResearchTab.svelte` (grouped by era, status badges), `FinanceTab.svelte` (valuation, loans, rounds, rival buyouts, era advance card), `EventCard.svelte`, `Journal.svelte` (current mission with progress, achievements), `ResaleTab.svelte` (gain preview, sector choice, talents), `OptionsTab.svelte` (save, export with Copy button, import, double-confirm reset through `game.ask`).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run** `npm run check && npm run build` → 0 errors.
- [ ] **Step 3: Browser check** with a generated era-3 save injected by `addInitScript`: every tab renders, an event can be resolved, a resale completes and returns to era 1 in the chosen sector, export text round-trips through import; no console error.
- [ ] **Step 4: Commit** « Add team, research, finance, journal, resale and options tabs ».

### Task 14: Pacing bot and tuning

**Files:**
- Create: `src/sim/bot.ts` (`runBot(hours, { resell?: boolean; step?: number }): { milestones: Record<string, number>; final: GameState }`), `scripts/pacing.ts` (`npm run pacing -- <hours>`), `scripts/make-test-save.ts`, `tests/pacing.test.ts`.
- Modify: content values as needed, and the content doc to match.

**Interfaces:**
- Bot each step: resolve the first available event choice; buy research greedily when affordable; follow the current mission when it names an action; set prices with `clearingPrice`; then best gain/cost among hire, equipment, quality, campaign, premises, era advance; take loans when the payback is under 30 min; resell when renown gain ≥ max(5, renownEver); buy cheapest talents.

- [ ] **Step 1: Run** the bot for 48 h, note milestones; tune content until the Global Constraints pacing targets hold.
- [ ] **Step 2: Write `tests/pacing.test.ts`** (bot 12 h, 30 s steps, ×1.5 tolerance): first purchase < 30 s, first research < 5 min, era 2 in [45 min, 2 h], era 3 in [3 h, 8 h], no gap over 30 min between missions before era 3, and either a resale in the run or a valuation trend that reaches 1e7 before 48 h (checked with `npm run pacing -- 48` by hand, recorded in the ledger).
- [ ] **Step 3: Run** `npm test && npm run build` → all pass.
- [ ] **Step 4: Commit** « Tune Empire pacing with a simulation bot ».
