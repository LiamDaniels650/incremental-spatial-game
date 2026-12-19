# Empire — jalon 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the space-station game with « Empire », a turn-based business management game (one turn = one day) covering a bakery from a market stall to a three-shop company.

**Architecture:** A pure, deterministic engine: `resolveDay(state) → { state, report }`, all randomness drawn from an RNG state stored in the game. Each subsystem (production, customers, staff, founder, inventory, finance, rivals, events, contracts, progress) is a pure function file in `src/systems`, called in a fixed order by `src/systems/day.ts`. Content is typed data in `src/content`. Svelte 5 UI in `src/ui`. A bot in `src/sim` checks pacing and that careful play does not go bankrupt.

**Tech Stack:** Vite, Svelte 5 (runes), TypeScript strict, Vitest, tsx, @fontsource packages. `break_eternity.js` is removed.

**Spec:** `docs/superpowers/specs/2026-12-19-entreprise-design.md` and its content file `docs/superpowers/specs/2026-12-19-entreprise-contenu-jalon-1.md` (« § » below = section of the content file; every value comes from there).

## Global Constraints

- All player-facing text in French. Money shown with `formatMoney` (fr-FR, `1 234,50 €`), dates with `formatDate` (« lundi 1 mars 2027 »).
- Money is a JS `number` in euros, rounded to the cent when stored (`roundCents`).
- Deterministic: same state → same `resolveDay` result. Never call `Math.random` or `Date.now` in `src/core`, `src/content`, `src/systems`.
- Time only advances through `resolveDay` / `advanceUntil`. No real-time tick, no offline progress.
- One day resolves in under 50 ms with 3 shops, 20 employees and a lab.
- Saves: key `empire-save`, backup key `empire-save-backup`, `CURRENT_VERSION = 1`, base64 export/import, corrupt or future-version saves are backed up and a new game starts.
- No native `alert` / `confirm` / `prompt`: use `game.ask()` and `ConfirmDialog`.
- Content is data: a new product, segment, district, rival, trait, equipment, event, objective or achievement needs no engine change.
- Keep from the old project: `src/core/rng.ts` and its test, `tests/helpers/storage.ts`, `ConfirmDialog.svelte`, the `safeStorage` / `ask` parts of `src/ui/game.svelte.ts`. Delete everything else of the space game (it stays in git history).
- Pacing targets (design « Laissé au constructeur »): first profitable day within the first game week; shop (stage 2) between 1 and 3 game months; stage 3 between 1 and 2 game years; the bot playing carefully never goes bankrupt; a reckless bot (prices 50 %, overstaffed) does.

## Review Focus

1. Cash below the overdraft limit for 30 days in a row: safeguard offered once, then liquidation restarts at stage 1 with 1 000 € and the founder's skills — never a stuck state where no day can be resolved (Task 7).
2. Empty or impossible days: no ingredients, oven 0, every slot closed, no seller present, all products sold out at 6 h — the day resolves, numbers stay finite, the report explains why (Tasks 4, 5, 9).
3. The founder at 0 energy (burn-out) as the only worker at stage 1: the stall closes for 7 days, costs still run, the game continues (Task 6).
4. `advanceUntil` with something that needs a decision on the first day (pending event, resignation, overdraft): it stops immediately and never skips an event (Task 9).
5. Corrupt, truncated or future-version save, and an import of garbage text: backup kept, new game or error message, no crash (Task 10).

---

### Task 1: Clean slate, calendar, core state

**Files:**
- Delete: `src/content/*`, `src/systems/*`, `src/sim/*`, `scripts/*`, `src/ui/components/*` except `ConfirmDialog.svelte`, `src/ui/labels.ts`, `src/core/decimal.ts`, `src/core/offline.ts`, `src/core/tick.ts`, all tests except `tests/rng.test.ts` and `tests/helpers/storage.ts`; old docs `docs/superpowers/specs/2026-12-19-base-spatiale-design.md`, `docs/superpowers/specs/2026-12-19-contenu-jalon-1.md`, `docs/superpowers/plans/2026-12-19-jalon-1.md`; remove `break_eternity.js` from `package.json`.
- Create/rewrite: `src/core/calendar.ts`, `src/core/format.ts`, `src/core/types.ts`, `src/core/state.ts`; stub `src/ui/App.svelte` (title only); `index.html` (title « Empire », `claude:search` meta in French describing the bakery management game); `README.md` (French).
- Test: `tests/calendar.test.ts`, `tests/format.test.ts`, `tests/state.test.ts`, `tests/helpers/state.ts`.

**Interfaces:**
- `calendar.ts`: `START = { year: 2027, month: 3, day: 1 }`; `dateOf(day: number): { year: number; month: number; dayOfMonth: number; weekday: number /* 0 = lundi */ }`; `isFirstOfMonth(day)`, `isLastOfMonth(day)`, `isFirstOfYear(day)`, `daysInMonth(year, month)`; `season(day): 'printemps' | 'ete' | 'automne' | 'hiver'`. Pure arithmetic on UTC.
- `format.ts`: `roundCents(x: number): number`; `formatMoney(x: number): string`; `formatNumber(x: number, digits = 0): string`; `formatDate(day: number): string`; `formatPercent(x: number): string`.
- `types.ts` (ids are string unions generated from content in Task 2; declare them here): `IngredientId`, `SupplierId`, `ProductId`, `TrainingId`, `SegmentId`, `DistrictId`, `RivalId`, `RoleId`, `TraitId`, `EquipmentId`, `EquipmentCategory`, `MarketingId`, `LoanId`, `EventId`, `Stage = 1 | 2 | 3`, `Slot = 0 | 1 | 2 | 3`.
  - `Lot { qty: number; expires: number | null }` (day index)
  - `ProductLot { qty: number; made: number }`
  - `Shop { id: string; district: DistrictId; slots: [boolean, boolean, boolean, boolean]; openDays: boolean[] /* 7 */; equipment: Partial<Record<EquipmentCategory, EquipmentId>>; stock: Partial<Record<ProductId, ProductLot[]>>; plan: Partial<Record<ProductId, number>>; reputation: number; loyalty: number; managerId: string | null; deposit: number; serviceBoost: number }`
  - `Founder { energy: number; skills: Record<'pain' | 'patisserie' | 'vente' | 'gestion', { level: number; xp: number }>; hours: { production: number; sales: number; admin: number } | 'auto'; shopId: string; consecutiveDays: number; burnoutUntil: number | null }`
  - `Employee { id: string; firstName: string; lastName: string; role: RoleId; level: number; xp: number; speed: number; traits: TraitId[]; salary: number; morale: number; shopId: string; restDays: [number, number]; hiredDay: number; sickUntil: number | null; leavingDay: number | null; raiseRequested: boolean; lastRaiseDay: number }`
  - `Candidate = Omit<Employee, 'shopId' | 'hiredDay' | 'morale' | 'sickUntil' | 'leavingDay' | 'raiseRequested' | 'lastRaiseDay' | 'xp'> & { expires: number }`
  - `Order { supplier: SupplierId; items: Partial<Record<IngredientId, number>>; arrives: number; cost: number }`
  - `StandingOrder { ingredient: IngredientId; supplier: SupplierId; min: number; target: number }`
  - `Loan { id: LoanId; principal: number; remaining: number; rate: number; months: number; monthly: number; suspendedUntil: number | null }`
  - `RivalState { id: RivalId; district: DistrictId; priceIndex: number; promoUntil: number | null; reputation: number; shareHistory: number[]; closedSince: number | null }`
  - `TimedEffect { kind: string; value: number; until: number; district?: DistrictId; segment?: SegmentId; product?: ProductId }`
  - `Contract { id: string; client: string; product: ProductId; perDay: number; price: number; until: number; penalty: number }`
  - `PendingEvent { id: EventId; data?: Record<string, number> }`
  - `DayReport` (see Task 9), `MonthReport { year: number; month: number; revenue: number; ingredients: number; wages: number; rent: number; other: number; result: number; cashEnd: number; share: Partial<Record<DistrictId, number>> }`
  - `GameState { version: number; seed: number; rng: number; day: number; stage: Stage; cash: number; founder: Founder; shops: Shop[]; lab: { equipment: Shop['equipment']; plan: Shop['plan'] } | null; ingredients: Partial<Record<IngredientId, Lot[]>>; orders: Order[]; standingOrders: StandingOrder[]; recipes: ProductId[]; trainings: TrainingId[]; prices: Partial<Record<ProductId, number>>; staff: Employee[]; candidates: Candidate[]; loans: Loan[]; loansTaken: LoanId[]; overdraftDays: number; safeguards: number; liquidations: number; rivals: RivalState[]; effects: TimedEffect[]; marketing: { panneau: string[]; reseaux: boolean; fidelite: boolean }; event: PendingEvent | null; lastEventDay: number; contracts: Contract[]; contractOffers: Contract[]; customerOrders: CustomerOrder[]; orderOffers: CustomerOrder[]; challenge: Challenge | null; ownership: number; investors: string[]; adminBacklog: number; history: DayReport[] /* last 60 */; months: MonthReport[] /* last 36 */; monthDraft: MonthReport; yearResult: number; stats: Stats; objectiveIndex: number; achievements: string[]; flags: Record<string, number>; settings: { autoPlan: boolean } }`
  - `Stats { sold: number; revenue: number; marketDays: number; thrown: number; burnouts: number; firstDay: number }`
- `state.ts`: `CURRENT_VERSION = 1`; `newGame(seed: number): GameState` — day 0, stage 1, cash 3 000, founder energy 100 with §1 skills, one shop `{ id: 'marche', district: 'marche', slots: [true, true, false, false], openDays` = Wed and Sat `}`, equipment `{ four: 'four_domestique' }`, recipes `baguette, campagne, croissant, cookie`, prices at reference, empty plan, rivals of the `marche` district at their § 8 values, reputation 50.
- `tests/helpers/state.ts`: `game(patch?: DeepPartial<GameState>): GameState` built on `newGame(1)` with `objectiveIndex: 999`.

- [ ] **Step 1: Delete the old game** as listed; `npm install` after removing `break_eternity.js`.
- [ ] **Step 2: Write tests**: `dateOf(0)` = 2027-03-01 lundi (weekday 0); `dateOf(31)` = 1 avril; `dateOf(306)` = 1 janvier 2028; `dateOf(365 + 365 - 1)` lands in 2029 with 2028 leap (`daysInMonth(2028, 2)` = 29); `isLastOfMonth(30)` true; `formatMoney(1234.5)` = `'1 234,50 €'` (narrow no-break spaces accepted via regex); `formatDate(0)` = `'lundi 1 mars 2027'`; `newGame(1)`: cash 3000, stage 1, shop `marche` open Wed+Sat, recipes length 4, `prices.baguette` 1.2.
- [ ] **Step 3: Run** `npx vitest run` → FAIL (modules missing).
- [ ] **Step 4: Implement** calendar, format, types, state, fixture, stub App, README, index.
- [ ] **Step 5: Run** `npm test && npm run check` → PASS, 0 errors.
- [ ] **Step 6: Commit** « Replace the space game with the Empire core state ».

### Task 2: Content data

**Files:**
- Create in `src/content/`: `types.ts`, `ingredients.ts` (§3 ingredients and suppliers), `products.ts` (§4), `trainings.ts` (§5), `segments.ts` (§6), `districts.ts` (§7), `rivals.ts` (§8), `staff.ts` (§9 roles, salaries, traits; §17 names), `equipment.ts` (§10), `marketing.ts` (§11), `stages.ts` (§12, contract templates), `finance.ts` (§13), `events.ts` (§14), `objectives.ts` (§15), `achievements.ts` (§16), `index.ts`.
- Modify: `src/core/types.ts` (derive the id unions from the content `as const` arrays, or keep explicit unions checked by a test).
- Test: `tests/content.test.ts`

**Interfaces:**
- Content shapes mirror the tables: `ProductDef { id; name; recipe: Partial<Record<IngredientId, number>>; minutes; oven; shelfLife; refPrice; craft: 'pain' | 'patisserie'; unlock: { training?: TrainingId; stage?: Stage }; onlyMonth?: number; contractOnly?: boolean }`; `SegmentDef { id; name; slots: [n,n,n,n]; days: number[7]; alpha; beta; patience: 1 | 1.2 | 1.5; basket: { product: ProductId; p: number; qty: number }[]; seasonal: Partial<Record<number /* month */, number>> }`; `DistrictDef { id; name; visitors: Partial<Record<SegmentId, number>>; rent: number; keyMoney: number; rivals: RivalId[]; market?: true }`; `RivalDef { id; name; style; quality; priceIndex; reputation; crafts; openDays: number[] }`; `RoleDef { id; name; salaries: number[]; stage: Stage }`; `TraitDef { id; name; description }`; `EquipmentDef { id; name; category; price; stage: Stage; ovenCapacity?; timeFactor?: { craft?: 'pain' | 'patisserie'; products?: ProductId[]; factor: number }[]; qualityFactor?: number; perceived?: number; shelfBonus?: { craft?: 'patisserie'; days: number }; service?: number; suggestions?: true }`; `SupplierDef { id; name; tier: 'standard' | 'bio' | 'premium'; priceFactor?: number; prices?: Partial<Record<IngredientId, number>>; leadDays; minimum; ingredients: IngredientId[]; stage: Stage; costsFounderHour?: true }`; `LoanDef`; `EventDef { id; title; text; stage: Stage; condition?(s): boolean; choices: { label: string; detail(s): string; apply(s: GameState, rng: () => number): GameState }[] }` (events are code-as-data: each choice is a pure function); `ObjectiveDef { text; check(s): boolean; reward?: { cash: number }; progress?(s): [number, number] }`; `AchievementDef { id; name; description; check(s, report?: DayReport): boolean }`.
- Event, objective and achievement checks may call system helpers defined in later tasks; until a helper exists, write the check against `GameState` fields directly or leave it returning `false` with a `// Task N` marker that Task 11 removes.

- [ ] **Step 1: Write `tests/content.test.ts`**: counts 11 ingredients, 5 suppliers, 12 products, 6 trainings, 5 segments, 6 districts, 7 rivals, 6 roles, 11 traits, 12 equipment, 6 marketing actions, 4 loans, 25 events, 32 objectives, 26 achievements, 8 monthly challenge templates, 40 + 40 names; ids unique; every recipe ingredient, basket product, district rival, training product exists; each segment's slot shares sum to 1 (±0.001); key values: `PRODUCTS.croissant.recipe.beurre` 0.025, `PRODUCTS.macarons.shelfLife` 5, `SEGMENTS.gourmets.alpha` 2.2, `DISTRICTS.centre.rent` 3200, `ROLES.gerant.salaries[4]` 5000, `EQUIPMENT.four_sole.ovenCapacity` 1800, `LOANS.pret_honneur.amount` 8000.
- [ ] **Step 2: Run** `npx vitest run tests/content.test.ts` → FAIL.
- [ ] **Step 3: Transcribe** §1–§17.
- [ ] **Step 4: Run** → PASS; `npm run check` → 0 errors.
- [ ] **Step 5: Commit** « Add Empire bakery content ».

### Task 3: Inventory and suppliers

**Files:** Create `src/systems/inventory.ts`. Test `tests/inventory.test.ts`.

**Interfaces:**
- `ingredientQty(s, id): number`; `unitPrice(s, supplier, ingredient): number` (§3 incl. timed effects like `flambee_farine`); `orderCost(s, supplier, items): number`; `canOrder(s, supplier, items): boolean` (stage, minimum, ingredients sold); `placeOrder(s, supplier, items): GameState` (pays now; `supermarche` arrives today and books 1 founder hour via `flags.supermarketHours`); `receiveDeliveries(s): GameState` (orders with `arrives ≤ day`, perishables get `expires = day + 7` or 14 with `chambre_froide`); `consume(s, needs: Partial<Record<IngredientId, number>>): GameState` (oldest lots first; throws if short — callers check `ingredientQty` first); `expireIngredients(s): { state; thrown: Partial<Record<IngredientId, number>> }`; `runStandingOrders(s): GameState` (for each rule below `min`, order up to `target` if affordable within overdraft).
- Product stock: `addProduct(shop, product, qty, day): Shop`; `productQty(shop, product): number`; `takeProduct(shop, product, qty): { shop; ages: number[] }` (oldest first); `ageProducts(shop, day, shelf: (p) => number): { shop; thrown: number }`.

- [ ] **Step 1: Write failing tests**: grossiste order of 50 kg farine costs 45 €, refused under the 100 € minimum, arrives on day + 2; supermarché farine 1,125 €/kg and arrives today; crème expires after 7 days (14 with chambre froide); `consume` takes the oldest lot; standing order farine min 20 target 100 orders 100 − current when below 20; croissants made on day 3 are thrown at the end of day 3 (shelf 1), cookies kept until day 6; `takeProduct` returns ages oldest first.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add ingredient stock, suppliers and product shelf life ».

### Task 4: Production and quality

**Files:** Create `src/systems/production.ts`, `src/systems/quality.ts`. Test `tests/production.test.ts`.

**Interfaces:**
- `quality.ts`: `tierOf(s, product): 'standard' | 'bio' | 'premium'` (cost-weighted from the lots the next unit would use, §3); `makerLevel(s, shopId, craft, workers: Worker[]): number` (§4 rule, perfectionniste, polyvalent); `productQuality(s, shop, product, makerLevel, ageDays): number` (§4 formula incl. equipment qualityFactor and perceived vitrine); `displayQuality(q): number` (`min(10, q × 6)` rounded to 0.1).
- `production.ts`: `Worker { id: string; craft: 'pain' | 'patisserie' | 'any'; level: number; minutes: number; speed: number }`; `laborMinutes(s, product, level, shop): number` (§4 with equipment time factors); `produce(s, shopId, plan, workers): { state: GameState; made: Partial<Record<ProductId, number>>; quality: Partial<Record<ProductId, number>>; limits: ('ingredients' | 'oven' | 'labor')[]; ovenUsed: number }` — scales every planned quantity down by the same factor when a limit binds (largest feasible common factor, floored to whole units), consumes ingredients, adds stock with `made = day`, pays electricity 0,02 €/oven place, gives XP per worker hour.

- [ ] **Step 1: Write failing tests**: founder level 2 pain, 100 baguettes need `100 × 1.2 × 1.1` = 132 min; plan 300 baguettes with 150-place domestic oven → 150 made and `limits` contains `'oven'`; 2 kg farine only → 8 baguettes and `'ingredients'`; quality of a fresh baguette by founder level 2 with standard flour = 0.7, displayed 4.2; perfectionniste counts one more level; a pâtissier making bread counts one level less unless polyvalent; `petrin` cuts bread minutes by 15 %; plan empty → nothing made, finite numbers (Review Focus 2).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add production planning and product quality ».

### Task 5: Customers, sales and reputation

**Files:** Create `src/systems/customers.ts`, `src/systems/marketing.ts`. Test `tests/customers.test.ts`.

**Interfaces:**
- `marketing.ts`: `marketingBonus(s, district, segment): number` (timed effects + panneau + réseaux, §11); `buyMarketing(s, id, shopId): GameState`.
- `customers.ts`:
  - `visitors(s, district, segment, slot, rng): number` (§6–§7: base × weekday × slot share × season × weather × effects × noise 0,9–1,1; closed slots move 30 % of their visitors to open slots).
  - `shopScore(s, shop, segment): number` and `rivalScore(s, rival, segment): number` (§6 formula); `shares(s, shop, segment): { you: number; rivals: Partial<Record<RivalId, number>>; elsewhere: number }`.
  - `serviceCapacity(s, shop, slot, sellers): number` (§6 Service).
  - `sellDay(s, shopId, sellers, rng): { state: GameState; sales: Partial<Record<ProductId, number>>; revenue: number; customers: number; served: number; leftQueue: number; stockouts: number; satisfaction: number; bySegment: Partial<Record<SegmentId, number>>; soldOutAt: Slot | null }` — slot by slot, segment by segment, basket purchases with substitution (§6), oldest lots first with their age-based quality, contracts excluded; updates shop reputation (5 % toward the day's mean satisfaction if ≥ 10 customers) and loyalty (§6).

- [ ] **Step 1: Write failing tests** with a fixed rng (`() => 0.5` → noise 1): Les Tilleuls on a Monday morning, habitants visitors = `260 × 1 × 0.5` = 130; same with rain = 110.5; share with quality 0.85, price index 1, reputation 50 vs Martin (0.7, 0.9, 55) matches the §6 formula to 4 decimals; price 2 × reference lowers baguette purchase probability by `2^(−1.6)`; stock of 10 baguettes for 130 habitants → 10 sold, stockouts > 0, satisfaction lower than with enough stock; one seller for 200 morning customers → `leftQueue` > 0 for actifs (patience 1) before habitants (1.2); all slots closed → 0 customers, no NaN (Review Focus 2); reputation moves 5 % toward satisfaction.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add customer choice, sales and reputation ».

### Task 6: Founder and staff

**Files:** Create `src/systems/founder.ts`, `src/systems/staff.ts`. Test `tests/staff.test.ts`, `tests/founder.test.ts`.

**Interfaces:**
- `founder.ts`: `autoHours(s): { production: number; sales: number; admin: number }` (production = minutes needed by the plan beyond employees, capped; sales = open slot hours of his shop if no seller; admin = needed admin; total ≤ 14); `founderWorker(s, hours): Worker | null` (null during burn-out); `updateFounder(s, worked: { production: number; sales: number; admin: number }): GameState` (§1 energy, XP, burn-out, `stats.burnouts`).
- `staff.ts`: `present(s, shopId, day): Employee[]` (not resting, not sick, not burnt out); `workersFor(s, shopId): Worker[]` (bakers, pâtissiers, apprentis with 7 h × 60 × speed × morale factor × trait factors); `sellersFor(s, shopId, slot): number`; `generateCandidates(s, rng): Candidate[]` (Mondays, stage ≥ 2, §9); `hire(s, candidateId, shopId): GameState`; `fire(s, employeeId): GameState` (severance after trial); `answerRaise(s, employeeId, accept: boolean): GameState`; `setRestDays(s, employeeId, days)`; `updateStaff(s, workedHours: Record<string, number>, rng): GameState` (§9 morale, sickness, XP and level-ups with raise request, resignation with 14-day notice, departures on `leavingDay`, apprentice promotion after 365 days); `dailyWages(s): number` (Σ salary × 1,45 / 30, overtime × 1,25).

- [ ] **Step 1: Write failing tests**: 12 h worked → energy −24; 4 h → +5; rest day → +15; 7th consecutive day → extra −3; energy 0 → burn-out until day + 7, `founderWorker` null, energy back to 50 after; founder XP 80 h of pain from level 2 → level 3; employee at morale 20 has 1 % daily resignation chance (`max(0,(30−20)/30) × 3 %`) — check with rng 0.005 → resigns with `leavingDay = day + 14`; loyal never below 40; fiable never sick; daily wage of a level-1 vendeur = 1700 × 1.45 / 30; firing on day 10 costs 0, on day 40 costs one month salary; candidates only on Mondays at stage ≥ 2, four of them; burnt-out founder as the only worker → `workersFor` empty and the day still resolves (Review Focus 3 — asserted in Task 9's day test).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add founder energy and individual employees ».

### Task 7: Finance

**Files:** Create `src/systems/finance.ts`. Test `tests/finance.test.ts`.

**Interfaces:**
- `overdraftLimit(s): number` (§1); `monthlyPayment(principal, rate, months): number` (§13 annuity); `canBorrow(s, id, amount): boolean`; `maxLoan(s, id): number`; `borrow(s, id, amount): GameState`; `repay(s, loanId): GameState`; `dailyCosts(s): { wages: number; agios: number; marketing: number }`; `monthlyCosts(s): { rent: number; loans: number; insurance: number; accountant: number; panneau: number }` (on the 1st); `applyCosts(s, kind: 'day' | 'month'): GameState`; `yearlyTax(s): GameState` (1 January, 25 % of `yearResult` if positive); `checkSolvency(s): GameState` — counts `overdraftDays`; at 30 → sets `event = { id: 'sauvegarde' }` (first time) or performs liquidation (second time: `newGame` with cash 1 000, founder skills kept, `liquidations + 1`, achievements/objectives kept); `acceptSafeguard(s): GameState` (§13); `valuation(s): number`; `canRaise(s, investor)`, `raiseFunds(s, investor)`.

- [ ] **Step 1: Write failing tests**: `monthlyPayment(50000, 0.045, 60)` ≈ 932.12 (to the cent); prêt d'honneur once, at stage 1 only; prêt de création limited to 4 × cash and 80 000; overdraft −600 at stage 1 is beyond the 500 limit; 30 days beyond → `event.id` `'sauvegarde'`; accepting suspends payments 6 months then +10 %, reputation −15, cash back to 0; a second 30-day breach → liquidation: stage 1, cash 1 000, founder pain level kept, `liquidations` 1, the next `resolveDay` works (Review Focus 1); agios on −1 000 = 1000 × 0.12 / 365 per day; tax on 1 January 2028 = 25 % of a positive 2027 result, nothing when negative; valuation = 36 × mean monthly result + cash − debts.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add loans, overdraft, taxes and bankruptcy ».

### Task 8: Rivals, events, contracts

**Files:** Create `src/systems/rivals.ts`, `src/systems/events.ts`, `src/systems/contracts.ts`, `src/systems/orders.ts` (§18 customer orders). Test `tests/rivals.test.ts`, `tests/events.test.ts`, `tests/contracts.test.ts`, `tests/orders.test.ts`.

**Interfaces:**
- `rivals.ts`: `rivalsIn(s, district): RivalState[]` (open, not closed); `recordShares(s, shares: Partial<Record<RivalId, number>>): GameState`; `monthlyRivals(s, rng): GameState` (§8 price moves, promos, closures after 3 months under 5 %, 50 % replacement after 6 months).
- `events.ts`: `rollEvent(s, rng): GameState` (12 %, at most one per 4 days, stage and condition filters, never while another is pending); `resolveEvent(s, choice: number, rng): GameState` (applies the choice, clears `event`); `eventChoices(s): { label: string; detail: string }[]`; built-in non-random events `sauvegarde`, `raise_request`, `resignation_notice` shown through the same card.
- `contracts.ts`: `monthlyOffers(s, rng): GameState` (stage 3, 0–2 offers from §12 templates); `acceptContract(s, id)`; `deliverContracts(s, shopId): { state; delivered: number; missed: number; revenue: number; penalties: number }` (taken from stock before customers, workdays only).

- `orders.ts`: `CustomerOrder { id: string; client: string; product: ProductId; qty: number; due: number; price: number }` stored in `GameState.customerOrders` (pending offers in `orderOffers`); `rollCustomerOrder(s, rng): GameState` (§18); `acceptOrder(s, id)`, `declineOrder(s, id)`; `fulfilOrders(s, shopId): { state; fulfilled: number; missed: number; revenue: number }` (stock taken before customers).

- [ ] **Step 1: Write failing tests**: §18 — no order at stage 1; at most 3 pending; a fulfilled order pays qty × price and reputation +2, a missed one reputation −5; a rival whose share fell 20 % lowers its price index by 0.05 or starts a promo; never below 0.7; closes after 3 months under 5 %; no event at stage 1 except stage-1 events; no two events within 4 days; `travaux` « Demander une indemnité » adds 800 € and a 14-day visitors ×0.7 effect; `hygiene` fines 500 € only without chambre froide and > 3 products thrown yesterday; an event choice that costs more than cash + overdraft room is still allowed but `detail` warns « découvert » (ruling allowed: events never block the turn); contract missing a delivery charges the penalty.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add rival behaviour, events and business contracts ».

### Task 9: The day

**Files:** Create `src/systems/day.ts`, `src/systems/actions.ts`, `src/systems/stages.ts`. Test `tests/day.test.ts`, `tests/actions.test.ts`.

**Interfaces:**
- `DayReport { day: number; weather: string; byShop: { shopId: string; customers: number; served: number; leftQueue: number; stockouts: number; sales: Partial<Record<ProductId, number>>; revenue: number; made: Partial<Record<ProductId, number>>; thrown: number; limits: string[]; satisfaction: number; share: number; soldOutAt: Slot | null }[]; revenue: number; costs: number; result: number; cash: number; founderEnergy: number; alerts: Alert[]; reasons: string[] /* top 3 French sentences */ }`, `Alert { kind: 'ingredients' | 'overdraft' | 'resignation' | 'energy' | 'raise' | 'mission' | 'event'; text: string; blocking: boolean }`.
- `day.ts`: `resolveDay(s: GameState): { state: GameState; report: DayReport }` — refuses (returns same state and a report with one blocking alert) when `s.event` is pending. Order (design « Le tour »): deliveries → standing orders → (Mondays) candidates → for each shop: workers, production (lab production first at stage 3, then delivery to shops if livreurs suffice), contracts, customer orders due today (§18), sales → product ageing → staff and founder updates → daily costs; 1st of month: monthly costs, rivals, contract offers, month report, settle and draw the monthly challenge (§19); 1 January: tax → solvency → `updateChallenge` → customer-order roll and event roll for tomorrow → effects cleanup → `checkProgress` (Task 11 hook; identity until then) → history (keep 60) → `day + 1`. `reasons` picks the three largest of: stockouts, queue losses, thrown products, low quality, high prices, closed slots, rival promo, weather, burn-out.
  - `advanceUntil(s, target: 'monday' | 'month-end'): { state; reports: DayReport[]; stoppedBy: Alert | null }` — loop `resolveDay`; stop after a day whose report has a blocking alert, an event pending, or an objective completed; never runs a day while an event is pending (Review Focus 4).
  - `suggestedPlan(s, shopId): Partial<Record<ProductId, number>>` (needs `logiciel` or a gérant: mean sales of the same weekday over the last 2 weeks × 1,1, rounded).
- `actions.ts` (all pure, impossible → same object): `setPrice(s, product, price)` (clamped 0,25–4 × reference, cents); `setPlan(s, shopId, product, qty)`; `toggleSlot(s, shopId, slot)`; `toggleDay(s, shopId, weekday)`; `setFounderHours(s, hours | 'auto')`; `setFounderShop(s, shopId)`; `buyTraining(s, id)`; `buyEquipment(s, shopId | 'lab', id)` (replaces and refunds 30 %); `setStandingOrder(s, rule)`; `removeStandingOrder(s, ingredient)`.
- `stages.ts`: `canOpenShop(s, district): boolean`; `openShop(s, district): GameState` (stage 1 → 2: closes the stall, moves the kitchen equipment, needs 8 market days; stage 3: 2nd and 3rd shop); `canCreateCompany(s)`, `createCompany(s)` (§12); `openLab(s)`; `assignManager(s, shopId, employeeId)`.

- [ ] **Step 1: Write failing tests**: from `newGame(1)` with a plan of 60 baguettes and 30 croissants and enough supermarket ingredients, resolving Monday→Wednesday gives market sales only on Wednesday (day 2) and `stats.marketDays` 1; resolving a day while an event is pending returns the same state with a blocking alert; `advanceUntil('monday')` from Wednesday resolves 5 days unless an event appears (seeded case where an event appears on day 3 stops there); 30 days with no plan and no sales at stage 2 with a 1 400 € rent run without error and push cash into overdraft; burn-out founder alone at stage 1: 7 days resolve, stall sells nothing, rent/fees still counted (Review Focus 3); a day with 3 shops, 20 employees and a lab resolves in < 50 ms (mean of 30 days); `reasons` mentions « rupture » when stockouts dominate; `openShop('tilleuls')` refused before 8 market days, then sets stage 2, pays 25 000 + 4 200; `createCompany` requires 20 000 € last-month revenue and 3 employees; `setPrice(s,'baguette',10)` → 4.80.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add day resolution, player actions and growth stages ».

### Task 10: Saves

**Files:** Rewrite `src/core/save.ts`. Test `tests/save.test.ts`.

**Interfaces:** `SAVE_KEY = 'empire-save'`, `BACKUP_KEY = 'empire-save-backup'`, `MIGRATIONS`, `serialize(s): string`, `deserialize(text): GameState | null` (validates version, day, cash, founder, shops array, staff array), `saveGame(storage, s)`, `exportSave(s): string`, `importSave(text): GameState | null`, `loadGame(storage, seed): GameState` (missing → new game; invalid or future version → backup + new game).

- [ ] **Step 1: Write failing tests**: round-trip of a 200-day game is deep-equal; export/import round-trip; corrupt text, truncated JSON, `version: 2`, and an object missing `shops` → backup written and a new game (Review Focus 5); `importSave('garbage')` → null.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add saves, export and import ».

### Task 11: Journal and achievements

**Files:** Create `src/systems/progress.ts`, `src/systems/challenges.ts` (§19); remove every `// Task N` placeholder left in content. Test `tests/progress.test.ts`, `tests/challenges.test.ts`.

**Interfaces:** `challenges.ts`: `Challenge { template: string; text: string; product?: ProductId; segment?: SegmentId; target: number; reward: { cash?: number; reputation?: number }; progress: number; failed: boolean }` stored in `GameState.challenge`; `newChallenge(s, rng): GameState` (1st of month, §19, uses last month's figures from `s.months`); `updateChallenge(s, report): GameState`; `settleChallenge(s): GameState` (before drawing the next; `flags.challengesWon + 1`). `progress.ts`: `currentObjective(s): ObjectiveDef | null`; `checkProgress(s, report?: DayReport): GameState` (at most one objective per day, every met achievement, cash rewards); `newlyEarned(prev, next): string[]`. Monthly figures read from `s.months` (last complete month) and `s.monthDraft`.

- [ ] **Step 1: Write failing tests**: objective 2 completes after the first market day with sales and pays 50 €; objective 9 reads last month's revenue ≥ 1 000; objective 21 uses the share in the shop's district ≥ 25 %; `zero_gaspi` after 7 open days without thrown products; `burnout` after a burn-out; `phenix` after reaching stage 2 with `liquidations ≥ 1`; `noel` sums revenue 18–24 December; a `volume` challenge targets 1.3 × last month's sales (min 100) and pays on success; `gaspi` fails as soon as thrown/produced exceeds 3 % at month end; end of journal → `currentObjective` null and nothing changes.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** « Add journal missions and achievements ».

### Task 12: Interface — day screen and street

Use superpowers:frontend-design for the visual pass (design « Rendu »).

**Files:**
- Rewrite: `src/ui/game.svelte.ts` (store: `state`, `lastReport`, `reports` of the current advance, `tab`, `toasts`, `question`; `dispatch(fn)`, `nextDay()`, `advance(target)`, `replace`, `ask`, `start` (load), `persist` after every day and every action), `src/ui/App.svelte`, `src/ui/style.css`, `src/ui/labels.ts`.
- Create: `TopBar.svelte` (date, weather icon, cash with overdraft colour, reputation, founder energy bar, stage), `StreetScene.svelte` (SVG: the player's shop drawn by stage and equipment — stall with parasol, then shopfront with awning and vitrine; rival shopfronts with their names, greyed when closed; passers-by count from the last report; sky by season and weather; `prefers-reduced-motion` honoured), `DayPanel.svelte` (today's plan per product with stock, ingredient sufficiency warnings, prices, open slots, founder hours; buttons **Jour suivant**, **Jusqu'à lundi**, **Jusqu'à la fin du mois**), `DayReport.svelte` (yesterday: customers, sales, revenue, result, thrown, stockouts, queue, the 3 reasons, alerts), `EventCard.svelte` (blocking modal card with choices and details), `Toasts.svelte`.

- [ ] **Step 1: Implement**; tabs: Journée · Produits · Stocks · Équipe · Boutique · Finances · Journal · Options (Équipe from stage 2).
- [ ] **Step 2: Run** `npm run check && npm run build` → 0 errors.
- [ ] **Step 3: Browser check** (Playwright on `vite preview`, 1280×800 and 390×844): load without console errors; set a plan, buy supermarket ingredients, press Jour suivant three times, the report changes and Wednesday shows sales; no horizontal overflow on mobile; screenshots light and dark reviewed.
- [ ] **Step 4: Commit** « Add the Empire day screen and street scene ».

### Task 13: Interface — management tabs

**Files:** Create `ProductsTab.svelte` (recipes, prices with margin per unit, quality, trainings), `StockTab.svelte` (ingredients, lots and expiry, suppliers, orders, standing orders), `TeamTab.svelte` (employees with level, traits, morale, salary, rest days, raise requests, fire; candidates; founder skills; gérant assignment), `ShopTab.svelte` (opening hours, equipment, marketing, open shop / create company / lab; district map at stage 3 with the three possible shops), `FinanceTab.svelte` (monthly reports as simple bar rows, loans with schedule, overdraft status, valuation and investors, safeguard state), `JournalTab.svelte` (current mission with progress, achievements), `OptionsTab.svelte` (save, export with Copy button, import, double-confirm new game).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Run** `npm run check && npm run build` → 0 errors.
- [ ] **Step 3: Browser check** with a stage-3 save generated by `scripts/make-test-save.ts` and injected with `addInitScript`: every tab renders, hire a candidate, take a loan, resolve an event card, export → import round-trip, no console error.
- [ ] **Step 4: Commit** « Add products, stock, team, shop, finance, journal and options tabs ».

### Task 14: Bot and balancing

**Files:** Create `src/sim/bot.ts`, `scripts/pacing.ts` (`npm run pacing -- <days>`), `scripts/make-test-save.ts`, `tests/pacing.test.ts`. Modify content values and the content doc to match.

**Interfaces:**
- `runBot(days, style: 'careful' | 'reckless', seed?): { milestones: Record<string, number /* day */>; final: GameState; bankrupt: boolean }`. Careful bot: plan = yesterday's sales × 1,1 (+10 % after a stockout, −10 % after waste); prices at reference, +5 % when sold out before midday 3 days running; standing orders covering 4 days; first event choice that does not exceed the overdraft; trainings when affordable with 2 months of costs kept; opens the shop in the best affordable district once the mission asks; hires when the founder works > 10 h or queues lose > 5 % of customers; buys equipment when a limit binds 3 days in a row; takes the prêt d'honneur and the prêt de création. Reckless bot: prices 50 %, hires 6 people at stage 2, buys every equipment.

- [ ] **Step 1: Run** the careful bot for 3 years and the reckless one for 1 year; tune content until the Global Constraints pacing targets hold; update the content doc.
- [ ] **Step 2: Write `tests/pacing.test.ts`** (careful bot 2 game years, seeds 1 and 2): first profitable day ≤ day 7; stage 2 between day 30 and day 92; stage 3 between day 365 and day 730; never bankrupt; reckless bot (1 year, seed 1) reaches a safeguard or liquidation.
- [ ] **Step 3: Run** `npm test && npm run build` → pass.
- [ ] **Step 4: Commit** « Balance Empire with a simulation bot ».
