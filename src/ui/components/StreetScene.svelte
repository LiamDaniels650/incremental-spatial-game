<script lang="ts">
  import { dateOf } from '../../core/calendar';
  import type { RivalState, Shop } from '../../core/types';
  import { DISTRICTS, RIVALS } from '../../content/districts';
  import { productQty } from '../../systems/inventory';
  import { game } from '../game.svelte';

  let { shop }: { shop: Shop | undefined } = $props();

  let dark = $state(false);
  $effect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    dark = mq.matches;
    const on = (e: MediaQueryListEvent) => (dark = e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  });

  const s = $derived(game.state);
  const weather = $derived(s.weather);
  const month = $derived(dateOf(s.day).month);
  const weekday = $derived(dateOf(s.day).weekday);
  const district = $derived(shop ? DISTRICTS[shop.district] : DISTRICTS.marche);
  const rivals = $derived(s.rivals.filter(r => shop && r.district === shop.district).slice(0, 2));
  const isStall = $derived(!!shop && !!DISTRICTS[shop.district].market);
  const report = $derived(game.lastReport?.byShop.find(b => b.shopId === shop?.id));
  const walkers = $derived(Math.min(26, Math.round((report?.customers ?? 0) / 6) + (isStall ? 2 : 4)));
  const shopOpenToday = $derived(!!shop && shop.openDays[weekday] && shop.slots.some(Boolean));

  const SKY: Record<string, [string, string]> = {
    beau: ['#8fc0e6', '#e4eff7'], pluie: ['#8a95a3', '#c8cfd7'], canicule: ['#efbd78', '#fbe6c2'], froid: ['#bccbdb', '#eef2f6'],
  };
  const sky = $derived(dark ? (['#0b1424', '#22344d'] as [string, string]) : SKY[weather] ?? SKY.beau);

  const STONE = ['#d6d0c4', '#cbd0d5', '#d1c8b8', '#c7ccd2', '#d4cdbf'];
  const RIVAL_COLOR: Record<string, string> = { artisan: '#2f5d4a', 'pas chère': '#7a2e2e', 'haut de gamme': '#26262b', chaîne: '#b75d27', snack: '#a8322c', supermarché: '#2a7480' };
  const rivalOpen = (r: RivalState) => r.closedSince === null && RIVALS[r.id].openDays.includes(weekday);

  // Produits en vitrine : jusqu'à 14 silhouettes selon le stock.
  const display = $derived.by(() => {
    if (!shop) return [] as { kind: 'pain' | 'rond' | 'croissant' | 'gateau'; x: number; y: number }[];
    const kinds: { kind: 'pain' | 'rond' | 'croissant' | 'gateau'; n: number }[] = [
      { kind: 'pain', n: productQty(shop, 'baguette') },
      { kind: 'rond', n: productQty(shop, 'campagne') + productQty(shop, 'cookie') },
      { kind: 'croissant', n: productQty(shop, 'croissant') + productQty(shop, 'pain_choc') },
      { kind: 'gateau', n: ['tarte', 'eclair', 'macarons', 'gateau', 'galette', 'sandwich'].reduce((a, p) => a + productQty(shop!, p as never), 0) },
    ];
    const out: { kind: 'pain' | 'rond' | 'croissant' | 'gateau'; x: number; y: number }[] = [];
    let i = 0;
    for (const k of kinds) {
      const count = Math.min(4, Math.ceil(k.n / 15));
      for (let j = 0; j < count; j++, i++) out.push({ kind: k.kind, x: (i % 7) * 30, y: Math.floor(i / 7) * 18 });
    }
    return out.slice(0, 14);
  });

  // Silhouettes de passants (positions stables pour un jour donné).
  const people = $derived.by(() => {
    const out: { x: number; tone: string; dur: number; delay: number; dir: 1 | -1; bag: boolean; h: number }[] = [];
    let seed = (s.day * 9301 + 49297) % 233280;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const tones = dark ? ['#3c4a5f', '#55627a', '#6b5c4d', '#465a4f', '#5c4660'] : ['#3d4a5c', '#6e5a4a', '#4f6b5c', '#7b4f5a', '#5a5f7a', '#8a6d3f'];
    for (let i = 0; i < walkers; i++) {
      out.push({ x: rnd() * 1180 + 10, tone: tones[i % tones.length], dur: 18 + rnd() * 22, delay: -rnd() * 30, dir: rnd() < 0.5 ? 1 : -1, bag: rnd() < Math.min(0.7, (report?.served ?? 0) / 120), h: 0.85 + rnd() * 0.3 });
    }
    return out;
  });

  const facadeLabel = $derived(isStall ? 'Votre étal' : 'Boulangerie');
</script>

<figure class="street" aria-label={`La rue : ${district.name}${shopOpenToday ? '' : ', boutique fermée aujourd’hui'}`}>
  <svg viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" role="img" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color={sky[0]} />
        <stop offset="1" stop-color={sky[1]} />
      </linearGradient>
      <linearGradient id="glass" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color={dark ? '#f5d58c' : '#dfe9f0'} stop-opacity={dark ? 0.85 : 0.9} />
        <stop offset="1" stop-color={dark ? '#c98f3b' : '#b8c8d6'} stop-opacity={dark ? 0.75 : 0.8} />
      </linearGradient>
      <pattern id="awning" width="24" height="10" patternUnits="userSpaceOnUse">
        <rect width="12" height="10" fill="#f4f1ea" />
        <rect x="12" width="12" height="10" fill={shop?.equipment.vitrine === 'vitrine_froide' ? '#5c86a8' : '#b98325'} />
      </pattern>
      <pattern id="parasol" width="20" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#f4f1ea" />
        <rect x="10" width="10" height="10" fill="#24405e" />
      </pattern>
    </defs>

    <rect width="1200" height="320" fill="url(#sky)" />
    {#if dark}
      <circle cx="1080" cy="52" r="18" fill="#f1ead2" opacity="0.9" />
    {:else if weather === 'beau' || weather === 'canicule'}
      <circle cx="1080" cy="56" r={weather === 'canicule' ? 30 : 22} fill={weather === 'canicule' ? '#ffd27a' : '#fff3c4'} opacity="0.95" />
    {/if}

    <!-- immeubles du fond -->
    {#each [0, 1, 2, 3, 4] as b}
      {@const x = b * 240}
      <g transform={`translate(${x},0)`}>
        <rect x="0" y="62" width="240" height="190" fill={dark ? '#1c2636' : STONE[b]} />
        <path d={`M0 62 L18 34 L222 34 L240 62 Z`} fill={dark ? '#2b3546' : '#8b96a2'} />
        {#each [0, 1, 2] as d}<rect x={42 + d * 66} y="40" width="22" height="18" rx="9" fill={dark ? '#3a4658' : '#a7b0ba'} />{/each}
        {#each [0, 1, 2] as row}
          {#each [0, 1, 2, 3] as col}
            {@const lit = dark && (b * 7 + row * 3 + col * 5 + s.day) % 4 !== 0}
            <rect x={22 + col * 56} y={76 + row * 26} width="22" height="18" fill={lit ? '#f2c66d' : dark ? '#28344a' : '#5d6c7c'} opacity={lit ? 0.85 : 1} />
            <rect x={18 + col * 56} y={94 + row * 26} width="30" height="2" fill={dark ? '#0f1622' : '#4b5866'} />
          {/each}
        {/each}
        <rect x="0" y="62" width="240" height="2" fill={dark ? '#0f1622' : '#b9b2a4'} />
      </g>
    {/each}

    <!-- trottoir et chaussée -->
    <rect x="0" y="232" width="1200" height="24" fill={dark ? '#2a3240' : '#c3c8ce'} />
    <rect x="0" y="232" width="1200" height="3" fill={dark ? '#3a4454' : '#d9dde1'} />
    <rect x="0" y="256" width="1200" height="64" fill={dark ? '#1a202a' : '#6c7480'} />
    {#each Array.from({ length: 30 }, (_, i) => i) as i}
      <rect x={i * 42 + ((i % 2) * 14)} y={276 + (i % 3) * 12} width="26" height="2" fill={dark ? '#242c38' : '#7d8591'} />
    {/each}

    <!-- concurrents -->
    {#each rivals as r, i}
      {@const def = RIVALS[r.id]}
      {@const open = rivalOpen(r)}
      {@const x = i === 0 ? 34 : 872}
      <g transform={`translate(${x},146)`} opacity={open ? 1 : 0.55}>
        <rect width="294" height="88" fill={RIVAL_COLOR[def.style] ?? '#444'} />
        <rect x="0" y="0" width="294" height="22" fill="rgba(0,0,0,0.25)" />
        <text x="147" y="16" text-anchor="middle" class="rival-name">{def.name}</text>
        <rect x="16" y="32" width="112" height="50" fill={open ? 'url(#glass)' : '#4a5260'} />
        <rect x="166" y="32" width="112" height="50" fill={open ? 'url(#glass)' : '#4a5260'} />
        <rect x="134" y="32" width="26" height="56" fill="rgba(0,0,0,0.35)" />
        {#if r.promoUntil !== null && s.day < r.promoUntil}
          <g transform="translate(30,40)"><rect width="84" height="20" rx="3" fill="#d23a2a" /><text x="42" y="14" text-anchor="middle" class="promo">Promo !</text></g>
        {/if}
        {#if !open}
          <g transform="translate(97,46)"><rect width="100" height="22" rx="3" fill="#f4f1ea" /><text x="50" y="15" text-anchor="middle" class="closed">{r.closedSince !== null ? 'Fermé définitivement' : 'Fermé'}</text></g>
        {/if}
      </g>
    {/each}

    <!-- votre commerce -->
    {#if shop}
      {#if isStall}
        <g transform="translate(440,120)">
          <path d="M-20 52 L150 8 L320 52 Z" fill="url(#parasol)" stroke={dark ? '#0f1622' : '#1b2433'} stroke-width="1.5" />
          <rect x="148" y="52" width="4" height="60" fill="#5a4a3a" />
          <rect x="10" y="78" width="280" height="10" fill="#8a6b4a" />
          <rect x="18" y="88" width="6" height="26" fill="#6e5439" /><rect x="276" y="88" width="6" height="26" fill="#6e5439" />
          <rect x="10" y="64" width="280" height="14" fill="#f4f1ea" opacity="0.95" />
          <text x="150" y="104" text-anchor="middle" class="sign stall">{facadeLabel}</text>
          {#each display as p}
            <g transform={`translate(${40 + p.x},${56 - p.y})`}>
              {#if p.kind === 'pain'}<rect x="0" y="0" width="26" height="7" rx="3.5" fill="#c98a3a" transform="rotate(-8)" /><path d="M5 1 l3 4 M11 0 l3 4 M17 -1 l3 4" stroke="#8a5a20" stroke-width="1" />
              {:else if p.kind === 'croissant'}<path d="M0 6 Q12 -6 24 6 Q12 1 0 6 Z" fill="#d79a3e" />
              {:else if p.kind === 'rond'}<ellipse cx="11" cy="4" rx="11" ry="6" fill="#b97d3a" />
              {:else}<rect x="2" y="-4" width="18" height="10" rx="2" fill="#e8b3b8" /><rect x="2" y="-4" width="18" height="3" fill="#f6efe6" />{/if}
            </g>
          {/each}
        </g>
      {:else}
        <g transform="translate(410,112)">
          <rect x="0" y="0" width="380" height="122" fill="var(--facade)" />
          <rect x="6" y="6" width="368" height="30" fill="none" stroke="var(--gold)" stroke-width="1.5" />
          <text x="190" y="30" text-anchor="middle" class="sign">{facadeLabel}</text>
          <path d="M14 40 L366 40 L360 56 L20 56 Z" fill="url(#awning)" />
          {#each Array.from({ length: 15 }, (_, i) => i) as i}<circle cx={26 + i * 23.5} cy="56" r="5" fill={i % 2 ? '#f4f1ea' : shop.equipment.vitrine === 'vitrine_froide' ? '#5c86a8' : '#b98325'} />{/each}
          <rect x="20" y="64" width="140" height="56" fill="url(#glass)" />
          <rect x="220" y="64" width="140" height="56" fill="url(#glass)" />
          {#if shop.equipment.vitrine}<rect x="20" y="64" width="140" height="56" fill="none" stroke="var(--gold)" stroke-width="2" /><rect x="220" y="64" width="140" height="56" fill="none" stroke="var(--gold)" stroke-width="2" />{/if}
          <rect x="170" y="62" width="40" height="60" fill={shopOpenToday ? (dark ? '#f2c66d' : '#2e4b6b') : '#172c44'} />
          <circle cx="203" cy="94" r="2" fill="var(--gold)" />
          {#each display as p, i}
            {@const side = i < 7 ? 0 : 200}
            <g transform={`translate(${30 + side + (p.x % 210) * 0.62},${102 - (p.y % 18)})`}>
              {#if p.kind === 'pain'}<rect x="0" y="0" width="22" height="6" rx="3" fill="#c98a3a" transform="rotate(-20)" />
              {:else if p.kind === 'croissant'}<path d="M0 6 Q10 -5 20 6 Q10 1 0 6 Z" fill="#d79a3e" />
              {:else if p.kind === 'rond'}<ellipse cx="9" cy="4" rx="9" ry="5" fill="#b97d3a" />
              {:else}<rect x="1" y="-3" width="16" height="9" rx="2" fill="#e8b3b8" /><rect x="1" y="-3" width="16" height="3" fill="#f6efe6" />{/if}
            </g>
          {/each}
          {#if !shopOpenToday}
            <g transform="translate(150,80)"><rect width="80" height="22" rx="3" fill="#f4f1ea" /><text x="40" y="15" text-anchor="middle" class="closed">Fermé</text></g>
          {/if}
        </g>
      {/if}
    {/if}

    <!-- passants -->
    {#each people as p}
      <g class="walker" style={`--dur:${p.dur}s;--delay:${p.delay}s;--dir:${p.dir}`}>
        <g transform={`translate(${p.x},${222 + (1 - p.h) * 20}) scale(${p.h})`}>
          <circle cx="0" cy="-30" r="5.5" fill={p.tone} />
          <path d="M-6 -23 Q0 -26 6 -23 L7 -6 L-7 -6 Z" fill={p.tone} />
          <rect x="-5" y="-6" width="3.5" height="12" fill={p.tone} /><rect x="1.5" y="-6" width="3.5" height="12" fill={p.tone} />
          {#if p.bag}<rect x="5" y="-26" width="3" height="20" rx="1.5" fill="#c98a3a" transform="rotate(14 6 -16)" />{/if}
        </g>
      </g>
    {/each}

    {#if weather === 'pluie'}
      <g class="rain" opacity="0.55">
        {#each Array.from({ length: 70 }, (_, i) => i) as i}<line x1={(i * 173) % 1200} y1={(i * 37) % 240} x2={(i * 173) % 1200 - 6} y2={(i * 37) % 240 + 16} stroke={dark ? '#7f93ad' : '#5e6f84'} stroke-width="1.2" />{/each}
      </g>
    {:else if weather === 'froid' && (month === 12 || month <= 2)}
      <g class="snow">
        {#each Array.from({ length: 60 }, (_, i) => i) as i}<circle cx={(i * 197) % 1200} cy={(i * 53) % 230} r={1 + (i % 3) * 0.6} fill="#ffffff" opacity="0.85" />{/each}
      </g>
    {/if}
  </svg>
  <figcaption>
    <span class="district">{district.name}</span>
    {#if report}<span class="muted num">{report.customers} clients hier</span>{/if}
  </figcaption>
</figure>

<style>
  .street { margin: 0; position: relative; border-bottom: 1px solid var(--line); background: var(--surface-2); }
  svg { display: block; width: 100%; height: clamp(170px, 26vw, 290px); }
  .sign { font-family: var(--sign); font-size: 22px; fill: var(--gold); letter-spacing: 0.04em; }
  .sign.stall { fill: #24405e; font-size: 17px; }
  .rival-name { font-family: var(--num); font-weight: 600; font-size: 14px; fill: #f4f1ea; letter-spacing: 0.03em; }
  .promo { font-family: var(--num); font-weight: 600; font-size: 12px; fill: #fff; }
  .closed { font-family: var(--num); font-weight: 600; font-size: 12px; fill: #1b2433; }
  .walker { animation: stroll var(--dur) linear var(--delay) infinite; }
  @keyframes stroll {
    from { transform: translateX(calc(var(--dir) * -60px)); }
    to { transform: translateX(calc(var(--dir) * 60px)); }
  }
  .walker { animation-direction: alternate; }
  .rain { animation: fall 0.7s linear infinite; }
  @keyframes fall { from { transform: translateY(-16px); } to { transform: translateY(0); } }
  figcaption { position: absolute; left: 0.75rem; bottom: 0.5rem; display: flex; gap: 0.75rem; align-items: baseline; padding: 0.15rem 0.6rem; border-radius: 4px; background: color-mix(in srgb, var(--surface) 85%, transparent); font-size: 0.9rem; }
  .district { font-weight: 600; }
</style>
