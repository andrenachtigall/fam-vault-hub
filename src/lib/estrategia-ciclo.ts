// Lógica da estratégia de ciclo de halving (multiativo: BTC/ETH/SOL)
// TODO: Substituir preços históricos interpolados por API real (CoinGecko, Binance, etc.)

const HALVING_BASE = ["2012-11-28", "2016-07-09", "2020-05-11", "2024-04-19"];
export const HALVING_DATA_MIN = "2009-01-01";
export const HALVING_DATA_MAX = "2026-07-01";
export const HALVING_TODAY = "2026-08-02";
export const SELL_GRACE_DAYS = 7;

export const HISTORICAL_TOPS = ["2013-12-04", "2017-12-17", "2021-11-10", "2025-10-06"];

export type Ativo = "BTC" | "ETH" | "SOL";
export const ASSETS: Ativo[] = ["BTC", "ETH", "SOL"];

export type Ciclo = {
  n: number;
  halving: string | null;
  trigger: string;
  pauseEnd: string;
  buybackEnd: string;
  buybackMode?: "installments" | "lump";
};

export type Fase = "buy" | "sell" | "pause" | "buyback";

export type StatusFase = {
  phase: Fase;
  title: string;
  desc: string;
  cycle: Ciclo | null;
  start: string | null;
  until: string | null;
  late?: boolean;
};

export type Holdings = Record<Ativo, number>;
export type Pesos = Record<Ativo, number>;

// Simulação "só BTC": ignora a composição escolhida e compra sempre 100% BTC.
export const SO_BTC_PESOS: Pesos = { BTC: 1, ETH: 0, SOL: 0 };

export type SerieSimulacao = {
  date: string;
  label: string;
  priceBRL: number;
  simpleValue: number;
  soBtcValue: number;
  cycloValue: number;
  ncValue: number;
  topValue: number;
  weeks75Value: number;
  weeks75LumpValue: number;
};

export type ResultadoFinal = {
  holdings: Holdings;
  cash: number;
  invested: number;
  value: number;
  cagr: number;
  xirr: number | null;
  phase?: Fase;
  maxDrawdown?: number;
};

export type ResultadoSimulacao = {
  series: SerieSimulacao[];
  pauseWindows: Array<{ start: string; end: string; cycle: number }>;
  buybackWindows: Array<{ start: string; end: string; cycle: number }>;
  worstCases: Array<{ cycle: number; start: string; peakDate: string; pct: number }>;
  simpleFinal: ResultadoFinal;
  soBtcFinal: ResultadoFinal;
  cycloFinal: ResultadoFinal;
  ncFinal: ResultadoFinal;
  topFinal: ResultadoFinal;
  weeks75Final: ResultadoFinal;
  weeks75LumpFinal: ResultadoFinal;
};

function addDays(dateStr: string, days: number) {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function projectHalvings(n: number) {
  const list = HALVING_BASE.slice();
  let last = new Date(HALVING_BASE[HALVING_BASE.length - 1] + "T00:00:00Z");
  for (let i = 0; i < n; i++) {
    last = new Date(Date.UTC(last.getUTCFullYear() + 4, last.getUTCMonth(), last.getUTCDate()));
    list.push(last.toISOString().slice(0, 10));
  }
  return list;
}

export function buildCycles(pauseDays = 365, buybackDays = 365): Ciclo[] {
  const halvings = projectHalvings(9);
  return halvings.map((hd, i) => {
    const trigger = addDays(hd, 500);
    const pauseEnd = addDays(trigger, pauseDays);
    const buybackEnd = addDays(pauseEnd, buybackDays);
    return { n: i + 1, halving: hd, trigger, pauseEnd, buybackEnd };
  });
}

export function buildPeakCycles(pauseDays = 365, buybackDays = 365): Ciclo[] {
  return HISTORICAL_TOPS.map((top, i) => {
    const pauseEnd = addDays(top, pauseDays);
    const buybackEnd = addDays(pauseEnd, buybackDays);
    return { n: i + 1, halving: null, trigger: top, pauseEnd, buybackEnd };
  });
}

// Regra das 75 semanas: venda em halving + 528 dias; recompra a partir de próximo halving − 525 dias.
// À vista compra todo o caixa nessa data; em 12x distribui o caixa em 12 parcelas mensais.
export function buildLump75Cycles(): Ciclo[] {
  return build75WeekCycles("lump");
}

export function build75WeekCycles(mode: "installments" | "lump" = "installments"): Ciclo[] {
  const halvings = projectHalvings(9);
  return halvings.slice(0, -1).map((halving, i) => {
    const trigger = addDays(halving, 528);
    const pauseEnd = addDays(halvings[i + 1], -525);
    let buybackEnd = pauseEnd;
    if (mode === "installments") {
      const end = new Date(pauseEnd + "T00:00:00Z");
      end.setUTCFullYear(end.getUTCFullYear() + 1);
      buybackEnd = end.toISOString().slice(0, 10);
    }
    return { n: i + 1, halving, trigger, pauseEnd, buybackEnd, buybackMode: mode };
  });
}

function fmtSlash(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function parseSlash(str: string) {
  const m = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, d, mo, y] = m;
  const iso = `${y}-${mo}-${d}`;
  const dt = new Date(iso + "T00:00:00Z");
  if (isNaN(dt.getTime()) || dt.getUTCDate() !== Number(d) || dt.getUTCMonth() + 1 !== Number(mo)) return null;
  return iso;
}

function fmtMonthYear(iso: string) {
  const [y, m] = iso.split("-");
  return `${m}/${y}`;
}

export function parseMonthYear(str: string) {
  const m = str.match(/^(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, mo, y] = m;
  if (Number(mo) < 1 || Number(mo) > 12) return null;
  return `${y}-${mo}-01`;
}

export function clampToRange(iso: string, min: string = HALVING_DATA_MIN) {
  return iso < min ? min : iso > HALVING_DATA_MAX ? HALVING_DATA_MAX : iso;
}

function fmtPt(d: string) {
  return new Date(d + "T00:00:00Z").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

export function toTime(d: string) {
  return new Date(d + "T00:00:00Z").getTime();
}

export function fmtQty(v: number) {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

export function fmtUSD(v: number) {
  return v.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

// Preços históricos aproximados em USD (marcos educacionais)
const BTC_USD_ANCHORS = [
  { date: "2009-01-03", price: 0.0003 }, { date: "2010-07-17", price: 0.05 }, { date: "2010-12-31", price: 0.3 },
  { date: "2011-06-08", price: 31 }, { date: "2011-11-01", price: 2 }, { date: "2012-01-01", price: 5.27 },
  { date: "2012-11-28", price: 12.5 }, { date: "2012-12-31", price: 13.3 }, { date: "2013-04-01", price: 100 },
  { date: "2013-08-01", price: 105 }, { date: "2013-11-01", price: 350 }, { date: "2013-12-04", price: 1147 },
  { date: "2013-12-31", price: 754 }, { date: "2014-01-14", price: 900 }, { date: "2014-06-01", price: 600 },
  { date: "2014-12-31", price: 320 }, { date: "2015-01-14", price: 178 }, { date: "2015-12-31", price: 430 },
  { date: "2016-08-01", price: 580 }, { date: "2016-12-31", price: 963 }, { date: "2017-07-01", price: 2500 },
  { date: "2017-09-01", price: 4700 }, { date: "2017-11-21", price: 8000 }, { date: "2017-12-17", price: 19700 },
  { date: "2017-12-31", price: 14156 }, { date: "2018-02-01", price: 9000 }, { date: "2018-06-01", price: 6400 },
  { date: "2018-12-31", price: 3742 }, { date: "2019-06-26", price: 12900 }, { date: "2019-12-31", price: 7193 },
  { date: "2020-03-13", price: 4900 }, { date: "2020-05-11", price: 8600 }, { date: "2020-11-01", price: 13800 },
  { date: "2020-12-31", price: 28990 }, { date: "2021-04-14", price: 64800 }, { date: "2021-07-20", price: 29800 },
  { date: "2021-09-23", price: 43000 }, { date: "2021-11-10", price: 69000 }, { date: "2021-12-31", price: 46306 },
  { date: "2022-06-18", price: 17600 }, { date: "2022-12-31", price: 16547 }, { date: "2023-10-01", price: 27000 },
  { date: "2023-12-31", price: 42265 }, { date: "2024-03-14", price: 73000 }, { date: "2024-04-19", price: 64000 },
  { date: "2024-08-05", price: 53000 }, { date: "2024-12-31", price: 93429 }, { date: "2025-01-20", price: 105000 },
  { date: "2025-04-01", price: 83000 }, { date: "2025-09-01", price: 110000 }, { date: "2025-10-06", price: 126000 },
  { date: "2025-11-01", price: 100000 }, { date: "2025-12-31", price: 87000 }, { date: "2026-03-01", price: 70000 },
  { date: "2026-07-01", price: 64800 },
];

const ETH_USD_ANCHORS = [
  { date: "2015-08-07", price: 0.9 }, { date: "2016-01-01", price: 0.95 }, { date: "2016-12-31", price: 8.2 },
  { date: "2017-06-01", price: 230 }, { date: "2018-01-13", price: 1400 }, { date: "2018-12-31", price: 133 },
  { date: "2019-12-31", price: 130 }, { date: "2020-03-13", price: 90 }, { date: "2020-12-31", price: 737 },
  { date: "2021-05-12", price: 4360 }, { date: "2021-07-20", price: 1700 }, { date: "2021-11-10", price: 4870 },
  { date: "2021-12-31", price: 3680 }, { date: "2022-06-18", price: 880 }, { date: "2022-12-31", price: 1200 },
  { date: "2023-12-31", price: 2280 }, { date: "2024-03-14", price: 3900 }, { date: "2024-04-19", price: 3070 },
  { date: "2024-12-31", price: 3340 }, { date: "2025-08-24", price: 4950 }, { date: "2025-12-31", price: 3100 },
  { date: "2026-07-01", price: 2900 },
];

const SOL_USD_ANCHORS = [
  { date: "2020-04-10", price: 0.77 }, { date: "2020-12-31", price: 1.55 }, { date: "2021-02-01", price: 5 },
  { date: "2021-09-09", price: 214 }, { date: "2021-11-06", price: 260 }, { date: "2021-12-31", price: 170 },
  { date: "2022-06-18", price: 35 }, { date: "2022-11-14", price: 13 }, { date: "2022-12-31", price: 9.9 },
  { date: "2023-12-31", price: 101 }, { date: "2024-03-18", price: 200 }, { date: "2024-04-19", price: 135 },
  { date: "2024-12-31", price: 190 }, { date: "2025-01-19", price: 293 }, { date: "2025-06-01", price: 150 },
  { date: "2025-12-31", price: 180 }, { date: "2026-07-01", price: 165 },
];

const USD_BRL_ANCHORS = [
  { date: "2009-01-01", rate: 2.34 }, { date: "2009-12-31", rate: 1.74 }, { date: "2010-12-31", rate: 1.67 },
  { date: "2011-12-31", rate: 1.88 }, { date: "2012-12-31", rate: 2.05 }, { date: "2013-12-31", rate: 2.34 },
  { date: "2014-12-31", rate: 2.66 }, { date: "2015-12-31", rate: 3.9 }, { date: "2016-08-01", rate: 3.25 },
  { date: "2016-12-31", rate: 3.28 }, { date: "2017-12-31", rate: 3.31 }, { date: "2018-12-31", rate: 3.87 },
  { date: "2019-12-31", rate: 4.02 }, { date: "2020-03-23", rate: 5.7 }, { date: "2020-05-11", rate: 5.35 },
  { date: "2020-12-31", rate: 5.19 }, { date: "2021-12-31", rate: 5.57 }, { date: "2022-12-31", rate: 5.29 },
  { date: "2023-12-31", rate: 4.85 }, { date: "2024-12-31", rate: 6.19 }, { date: "2025-12-31", rate: 5.52 },
  { date: "2026-07-01", rate: 5.09 },
];

export const ASSET_META: Record<Ativo, { label: string; anchors: Array<{ date: string; price: number }>; minDate: string; color: string }> = {
  BTC: { label: "Bitcoin", anchors: BTC_USD_ANCHORS, minDate: HALVING_DATA_MIN, color: "#F7931A" },
  ETH: { label: "Ethereum", anchors: ETH_USD_ANCHORS, minDate: "2015-08-07", color: "#7F8CE0" },
  SOL: { label: "Solana", anchors: SOL_USD_ANCHORS, minDate: "2020-04-10", color: "#14C784" },
};

function interpLinear(anchors: Array<{ date: string; rate: number }>, t: number) {
  if (t <= toTime(anchors[0].date)) return anchors[0].rate;
  const last = anchors[anchors.length - 1];
  if (t >= toTime(last.date)) return last.rate;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1], ta = toTime(a.date), tb = toTime(b.date);
    if (t >= ta && t <= tb) {
      const f = (t - ta) / (tb - ta);
      return a.rate + f * (b.rate - a.rate);
    }
  }
  return last.rate;
}

function interpLog(anchors: Array<{ date: string; price: number }>, t: number) {
  if (t <= toTime(anchors[0].date)) return anchors[0].price;
  const last = anchors[anchors.length - 1];
  if (t >= toTime(last.date)) return last.price;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1], ta = toTime(a.date), tb = toTime(b.date);
    if (t >= ta && t <= tb) {
      const f = (t - ta) / (tb - ta);
      const la = Math.log(a.price), lb = Math.log(b.price);
      return Math.exp(la + f * (lb - la));
    }
  }
  return last.price;
}

const fxCache = new Map<number, number>();
export function fxAt(t: number) {
  if (!fxCache.has(t)) fxCache.set(t, interpLinear(USD_BRL_ANCHORS, t));
  return fxCache.get(t)!;
}

export function assetBrlAt(t: number, asset: Ativo) {
  return interpLog(ASSET_META[asset].anchors, t) * fxAt(t);
}

export function btcBrlAt(t: number) {
  return assetBrlAt(t, "BTC");
}

export function pricesAt(t: number): Record<Ativo, number> {
  return { BTC: assetBrlAt(t, "BTC"), ETH: assetBrlAt(t, "ETH"), SOL: assetBrlAt(t, "SOL") };
}

export function normalizeWeights(raw: Pesos): Pesos {
  const total = ASSETS.reduce((s, a) => s + Math.max(0, raw[a] || 0), 0);
  if (total <= 0) return { BTC: 1, ETH: 0, SOL: 0 };
  return {
    BTC: Math.max(0, raw.BTC || 0) / total,
    ETH: Math.max(0, raw.ETH || 0) / total,
    SOL: Math.max(0, raw.SOL || 0) / total,
  };
}

function monthsBetween(startStr: string, endStr: string) {
  const months: string[] = [];
  let d = new Date(startStr + "T00:00:00Z");
  const end = new Date(endStr + "T00:00:00Z");
  while (d <= end) {
    months.push(d.toISOString().slice(0, 10));
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  }
  return months;
}

export function fmtDatePt(d: string) {
  const [y, m] = d.split("-");
  const meses = ["jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
  return `${meses[Number(m) - 1]} de ${y}`;
}

function xirr(flows: Array<{ date: string; amount: number }>) {
  if (!flows.length) return null;
  const t0 = toTime(flows[0].date);
  const npv = (rate: number) => flows.reduce((s, f) => s + f.amount / Math.pow(1 + rate, (toTime(f.date) - t0) / (365 * 86400000)), 0);
  let lo = -0.9999, hi = 10;
  let flo = npv(lo), fhi = npv(hi);
  let tries = 0;
  while (flo * fhi > 0 && tries < 50) { hi *= 2; fhi = npv(hi); tries++; }
  if (flo * fhi > 0) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2, fmid = npv(mid);
    if (Math.abs(fmid) < 1e-6) return mid;
    if (flo * fmid < 0) { hi = mid; fhi = fmid; } else { lo = mid; flo = fmid; }
  }
  return (lo + hi) / 2;
}

function zeroHoldings(): Holdings {
  return { BTC: 0, ETH: 0, SOL: 0 };
}

function portfolioValue(h: Holdings, prices: Record<Ativo, number>) {
  return ASSETS.reduce((s, a) => s + h[a] * prices[a], 0);
}

function buyInto(h: Holdings, amount: number, prices: Record<Ativo, number>, weights: Pesos) {
  for (const a of ASSETS) if (weights[a] > 0) h[a] += (amount * weights[a]) / prices[a];
}

export function runSimulation(
  monthlyContribution: number,
  simStart: string,
  simEnd: string,
  initialValue: number,
  cycles: Ciclo[],
  peakCycles: Ciclo[],
  weights: Pesos,
): ResultadoSimulacao {
  const months = monthsBetween(simStart, simEnd);
  const pricesStart = pricesAt(toTime(simStart));

  function initHoldings(w: Pesos = weights) {
    const h = zeroHoldings();
    if (initialValue > 0) buyInto(h, initialValue, pricesStart, w);
    return h;
  }

  let simpleH = initHoldings(), simpleInvested = 0;
  // "Só BTC": mesmo aporte e mesmo valor inicial, mas sempre 100% em BTC.
  let soBtcH = initHoldings(SO_BTC_PESOS), soBtcInvested = 0;
  let cycloH = initHoldings(), cycloCash = 0, cycloInvested = 0;
  let phase: Fase = "buy", cycleIdx = 0, buybackMonthly = 0, buybackMonthsLeft = 0;
  let ncH = initHoldings(), ncCash = 0, ncInvested = 0;
  let ncPhase: Fase = "buy", ncCycleIdx = 0, ncBuybackMonthly = 0, ncBuybackMonthsLeft = 0;
  let topH = initHoldings(), topCash = 0, topInvested = 0;
  let topPhase: Fase = "buy", topCycleIdx = 0, topBuybackMonthly = 0, topBuybackMonthsLeft = 0;

  const initFlow = initialValue > 0 ? [{ date: simStart, amount: -initialValue }] : [];
  const simpleFlows = initFlow.slice(), cycloFlows = initFlow.slice(), ncFlows = initFlow.slice(), topFlows = initFlow.slice();
  const soBtcFlows = initFlow.slice();

  const series: SerieSimulacao[] = [];

  // Recompra à vista segue a especificação mensal do usuário (operações no 1º dia do mês).
  const lumpCycles = buildLump75Cycles();
  let lumpH = initHoldings(), lumpCash = 0, lumpInvested = initialValue, lumpPhase: Fase = "buy";
  let lumpIdx = lumpCycles.findIndex((c) => c.pauseEnd > simStart);
  if (lumpIdx < 0) lumpIdx = lumpCycles.length;
  let lumpPeak = 0, lumpMaxDrawdown = 0;
  const lumpFlows = initFlow.slice();

  const newStrategies = (["installments"] as const).map((mode) => ({
    mode, cycles: build75WeekCycles(mode), holdings: initHoldings(), cash: 0,
    invested: initialValue, phase: "buy" as Fase, installment: 0, remaining: 0,
    flows: initFlow.slice(), peak: 1, index: 1, lastValue: initialValue, maxDrawdown: 0,
    events: build75WeekCycles(mode).flatMap((c) => [
      { date: c.trigger, kind: "sell" as const },
      { date: c.pauseEnd, kind: "buyback" as const },
    ]).filter((e) => e.date >= simStart && e.date <= simEnd).sort((a, b) => a.date.localeCompare(b.date)),
    eventIndex: 0,
  }));
  // Start mid-cycle in that cycle's phase; never replay prior cycles against fresh capital.
  for (const s of newStrategies) {
    const active = s.cycles.find((c) => simStart >= c.trigger && simStart < c.buybackEnd);
    if (active && simStart < active.pauseEnd) {
      s.holdings = zeroHoldings(); s.cash = initialValue; s.phase = "pause";
    } else if (active && active.buybackMode === "installments") {
      // First installment runs on the first day of the month on or after pauseEnd.
      const start = new Date(active.pauseEnd + "T00:00:00Z");
      if (start.getUTCDate() !== 1) start.setUTCMonth(start.getUTCMonth() + 1, 1);
      const current = new Date(simStart + "T00:00:00Z");
      const elapsed = (current.getUTCFullYear() - start.getUTCFullYear()) * 12 + current.getUTCMonth() - start.getUTCMonth();
      s.holdings = zeroHoldings(); s.cash = initialValue; s.phase = "buyback";
      s.remaining = Math.max(1, 12 - elapsed); s.installment = s.cash / s.remaining;
    }
  }

  // Events run on the first simulated month on or after their date, at that month's prices.
  function advanceStrategy(s: typeof newStrategies[number], date: string) {
    const monthPrices = pricesAt(toTime(date));
    while (s.events[s.eventIndex] && s.events[s.eventIndex].date <= date) {
      const event = s.events[s.eventIndex];
      if (event.kind === "sell") {
        s.cash += portfolioValue(s.holdings, monthPrices); s.holdings = zeroHoldings(); s.phase = "pause";
      } else {
        s.phase = "buyback"; s.installment = s.cash / 12; s.remaining = 12;
      }
      s.eventIndex += 1;
    }
  }

  for (const m of months) {
    const t = toTime(m), prices = pricesAt(t);

    // A — DCA simples
    buyInto(simpleH, monthlyContribution, prices, weights);
    simpleInvested += monthlyContribution;
    simpleFlows.push({ date: m, amount: -monthlyContribution });

    // A2 — DCA sempre 100% BTC, independentemente dos pesos da carteira
    buyInto(soBtcH, monthlyContribution, prices, SO_BTC_PESOS);
    soBtcInvested += monthlyContribution;
    soBtcFlows.push({ date: m, amount: -monthlyContribution });

    // B — ciclo de halving (acumula caixa na pausa)
    const cyc = cycles[cycleIdx];
    if (cyc && phase === "buy" && m >= cyc.trigger) { cycloCash += portfolioValue(cycloH, prices); cycloH = zeroHoldings(); phase = "pause"; }
    if (cyc && phase === "pause" && m >= cyc.pauseEnd) { phase = "buyback"; buybackMonthly = cycloCash / 12; buybackMonthsLeft = 12; }
    if (phase === "buy") { buyInto(cycloH, monthlyContribution, prices, weights); cycloInvested += monthlyContribution; }
    else if (phase === "pause") { cycloCash += monthlyContribution; cycloInvested += monthlyContribution; }
    else if (phase === "buyback") {
      const buy = Math.min(buybackMonthly, cycloCash);
      buyInto(cycloH, buy, prices, weights); cycloCash -= buy;
      buyInto(cycloH, monthlyContribution, prices, weights); cycloInvested += monthlyContribution;
      buybackMonthsLeft -= 1;
      if (buybackMonthsLeft <= 0 || cycloCash <= 0.01) { phase = "buy"; cycleIdx += 1; cycloCash = 0; }
    }
    cycloFlows.push({ date: m, amount: -monthlyContribution });

    // C — ciclo sem acúmulo de caixa na pausa
    const ncCyc = cycles[ncCycleIdx];
    if (ncCyc && ncPhase === "buy" && m >= ncCyc.trigger) { ncCash += portfolioValue(ncH, prices); ncH = zeroHoldings(); ncPhase = "pause"; }
    if (ncCyc && ncPhase === "pause" && m >= ncCyc.pauseEnd) { ncPhase = "buyback"; ncBuybackMonthly = ncCash / 12; ncBuybackMonthsLeft = 12; }
    if (ncPhase === "buy") {
      buyInto(ncH, monthlyContribution, prices, weights); ncInvested += monthlyContribution;
      ncFlows.push({ date: m, amount: -monthlyContribution });
    } else if (ncPhase === "buyback") {
      const buy = Math.min(ncBuybackMonthly, ncCash);
      buyInto(ncH, buy, prices, weights); ncCash -= buy;
      buyInto(ncH, monthlyContribution, prices, weights); ncInvested += monthlyContribution;
      ncFlows.push({ date: m, amount: -monthlyContribution });
      ncBuybackMonthsLeft -= 1;
      if (ncBuybackMonthsLeft <= 0 || ncCash <= 0.01) { ncPhase = "buy"; ncCycleIdx += 1; ncCash = 0; }
    }

    // D — vende no topo histórico (retrospectivo)
    const topCyc = peakCycles[topCycleIdx];
    if (topCyc && topPhase === "buy" && m >= topCyc.trigger) { topCash += portfolioValue(topH, prices); topH = zeroHoldings(); topPhase = "pause"; }
    if (topCyc && topPhase === "pause" && m >= topCyc.pauseEnd) { topPhase = "buyback"; topBuybackMonthly = topCash / 12; topBuybackMonthsLeft = 12; }
    if (topPhase === "buy") { buyInto(topH, monthlyContribution, prices, weights); topInvested += monthlyContribution; }
    else if (topPhase === "pause") { topCash += monthlyContribution; topInvested += monthlyContribution; }
    else if (topPhase === "buyback") {
      const buy = Math.min(topBuybackMonthly, topCash);
      buyInto(topH, buy, prices, weights); topCash -= buy;
      buyInto(topH, monthlyContribution, prices, weights); topInvested += monthlyContribution;
      topBuybackMonthsLeft -= 1;
      if (topBuybackMonthsLeft <= 0 || topCash <= 0.01) { topPhase = "buy"; topCycleIdx += 1; topCash = 0; }
    }
    topFlows.push({ date: m, amount: -monthlyContribution });

    const newValues = newStrategies.map((s) => {
      advanceStrategy(s, m);
      const beforeContribution = portfolioValue(s.holdings, prices) + s.cash;
      if (s.lastValue > 0) s.index *= beforeContribution / s.lastValue;
      s.peak = Math.max(s.peak, s.index);
      s.maxDrawdown = Math.min(s.maxDrawdown, s.index / s.peak - 1);
      if (s.phase === "pause") s.cash += monthlyContribution;
      else {
        if (s.phase === "buyback") {
          const buy = s.remaining === 1 ? s.cash : Math.min(s.installment, s.cash);
          buyInto(s.holdings, buy, prices, weights); s.cash -= buy; s.remaining -= 1;
          if (s.remaining <= 0) { s.cash = 0; s.phase = "buy"; }
        }
        buyInto(s.holdings, monthlyContribution, prices, weights);
      }
      s.invested += monthlyContribution;
      s.flows.push({ date: m, amount: -monthlyContribution });
      const value = portfolioValue(s.holdings, prices) + s.cash;
      // External contributions do not change the time-weighted drawdown index.
      s.lastValue = value;
      return value;
    });

    // Regra das 75 semanas (recompra à vista): passos 1–6 da especificação, nesta ordem.
    const lumpCyc = lumpCycles[lumpIdx];
    if (lumpCyc && lumpPhase === "buy" && m >= lumpCyc.trigger) { lumpCash += portfolioValue(lumpH, prices); lumpH = zeroHoldings(); lumpPhase = "pause"; }
    if (lumpCyc && lumpPhase === "pause" && m >= lumpCyc.pauseEnd) { buyInto(lumpH, lumpCash, prices, weights); lumpCash = 0; lumpPhase = "buy"; lumpIdx += 1; }
    if (lumpPhase === "buy") buyInto(lumpH, monthlyContribution, prices, weights);
    else lumpCash += monthlyContribution;
    lumpInvested += monthlyContribution;
    lumpFlows.push({ date: m, amount: -monthlyContribution });
    const lumpMonthValue = portfolioValue(lumpH, prices) + lumpCash;
    lumpPeak = Math.max(lumpPeak, lumpMonthValue);
    if (lumpPeak > 0) lumpMaxDrawdown = Math.min(lumpMaxDrawdown, lumpMonthValue / lumpPeak - 1);

    series.push({
      date: m,
      label: fmtDatePt(m),
      priceBRL: prices.BTC,
      simpleValue: portfolioValue(simpleH, prices),
      soBtcValue: portfolioValue(soBtcH, prices),
      cycloValue: portfolioValue(cycloH, prices) + cycloCash,
      ncValue: portfolioValue(ncH, prices) + ncCash,
      topValue: portfolioValue(topH, prices) + topCash,
      weeks75Value: newValues[0],
      weeks75LumpValue: lumpMonthValue,
    });
  }

  const lastPrices = pricesAt(toTime(months[months.length - 1]));
  const years = months.length / 12;
  function cagrApprox(value: number, invested: number) {
    if (invested <= 0 || years <= 0) return 0;
    return Math.pow(value / invested, 1 / years) - 1;
  }

  const simpleValue = portfolioValue(simpleH, lastPrices);
  const soBtcValue = portfolioValue(soBtcH, lastPrices);
  const cycloValue = portfolioValue(cycloH, lastPrices) + cycloCash;
  const ncValue = portfolioValue(ncH, lastPrices) + ncCash;
  const topValue = portfolioValue(topH, lastPrices) + topCash;

  simpleFlows.push({ date: simEnd, amount: simpleValue });
  soBtcFlows.push({ date: simEnd, amount: soBtcValue });
  cycloFlows.push({ date: simEnd, amount: cycloValue });
  ncFlows.push({ date: simEnd, amount: ncValue });
  topFlows.push({ date: simEnd, amount: topValue });

  const newFinals = newStrategies.map((s) => {
    advanceStrategy(s, simEnd);
    const value = portfolioValue(s.holdings, pricesAt(toTime(simEnd))) + s.cash;
    return {
      holdings: s.holdings, cash: s.cash, invested: s.invested, value, phase: s.phase,
      cagr: cagrApprox(value, s.invested),
      xirr: xirr([...s.flows, { date: simEnd, amount: value }]), maxDrawdown: s.maxDrawdown,
    };
  });
  const lumpValue = portfolioValue(lumpH, lastPrices) + lumpCash;
  const lumpFinal: ResultadoFinal = {
    holdings: lumpH, cash: lumpCash, invested: lumpInvested, value: lumpValue, phase: lumpPhase,
    cagr: cagrApprox(lumpValue, lumpInvested),
    xirr: xirr([...lumpFlows, { date: months[months.length - 1], amount: lumpValue }]),
    maxDrawdown: lumpMaxDrawdown,
  };

  const pauseWindows: Array<{ start: string; end: string; cycle: number }> = [];
  const buybackWindows: Array<{ start: string; end: string; cycle: number }> = [];
  for (const c of cycles) {
    if (c.trigger <= simEnd && c.pauseEnd >= simStart) {
      pauseWindows.push({ start: c.trigger < simStart ? simStart : c.trigger, end: c.pauseEnd > simEnd ? simEnd : c.pauseEnd, cycle: c.n });
    }
    if (c.pauseEnd <= simEnd && c.buybackEnd >= simStart) {
      buybackWindows.push({ start: c.pauseEnd < simStart ? simStart : c.pauseEnd, end: c.buybackEnd > simEnd ? simEnd : c.buybackEnd, cycle: c.n });
    }
  }

  const worstCases = pauseWindows
    .map((w) => {
      const inWindow = series.filter((s) => s.date >= w.start && s.date <= w.end);
      if (!inWindow.length) return null;
      const startPrice = inWindow[0].priceBRL;
      const maxEntry = inWindow.reduce((a, b) => (b.priceBRL > a.priceBRL ? b : a), inWindow[0]);
      return { cycle: w.cycle, start: w.start, peakDate: maxEntry.date, pct: ((maxEntry.priceBRL - startPrice) / startPrice) * 100 };
    })
    .filter((x): x is { cycle: number; start: string; peakDate: string; pct: number } => x !== null);

  return {
    series,
    pauseWindows,
    buybackWindows,
    worstCases,
    simpleFinal: { holdings: simpleH, cash: 0, invested: simpleInvested, value: simpleValue, cagr: cagrApprox(simpleValue, simpleInvested), xirr: xirr(simpleFlows) },
    soBtcFinal: { holdings: soBtcH, cash: 0, invested: soBtcInvested, value: soBtcValue, cagr: cagrApprox(soBtcValue, soBtcInvested), xirr: xirr(soBtcFlows) },
    cycloFinal: { holdings: cycloH, cash: cycloCash, invested: cycloInvested, value: cycloValue, phase, cagr: cagrApprox(cycloValue, cycloInvested), xirr: xirr(cycloFlows) },
    ncFinal: { holdings: ncH, cash: ncCash, invested: ncInvested, value: ncValue, phase: ncPhase, cagr: cagrApprox(ncValue, ncInvested), xirr: xirr(ncFlows) },
    topFinal: { holdings: topH, cash: topCash, invested: topInvested, value: topValue, phase: topPhase, cagr: cagrApprox(topValue, topInvested), xirr: xirr(topFlows) },
    weeks75Final: newFinals[0],
    weeks75LumpFinal: lumpFinal,
  };
}

export function getStatus(date: string, cycles: Ciclo[]): StatusFase {
  for (const c of cycles) {
    const prevBuybackEnd = c.n - 2 >= 0 ? cycles[c.n - 2].buybackEnd : null;
    if (date === c.trigger) {
      return { phase: "sell", title: "Vender tudo", desc: "Zere a posição inteira e converta em reais.", cycle: c, start: c.trigger, until: c.pauseEnd };
    }
    if (date < c.trigger) {
      return { phase: "buy", title: "Compra normal", desc: "Compre com o aporte mensal, como de costume.", cycle: c, start: prevBuybackEnd, until: c.trigger };
    }
    if (date < c.pauseEnd) {
      const daysSince = daysBetween(c.trigger, date);
      const late = daysSince > 0 && daysSince <= SELL_GRACE_DAYS;
      return {
        phase: "pause",
        title: "Pausado — só acumule caixa",
        desc: late
          ? `Não compre. O aporte mensal vai para a reserva em caixa. A data de venda foi há ${daysSince} dia${daysSince > 1 ? "s" : ""} (${fmtSlash(c.trigger)}) — se você ainda não vendeu, venda agora.`
          : "Não compre. O aporte mensal vai para a reserva em caixa.",
        late,
        cycle: c,
        start: c.trigger,
        until: c.pauseEnd,
      };
    }
    if (date === c.pauseEnd && c.buybackMode === "lump") {
      return { phase: "buyback", title: "Recomprar à vista", desc: "Compre com todo o caixa acumulado de uma vez e retome os aportes mensais normais.", cycle: c, start: c.pauseEnd, until: c.pauseEnd };
    }
    if (date < c.buybackEnd) {
      return { phase: "buyback", title: "Recomprando", desc: "Todo mês: aporte normal + 1/12 do caixa acumulado na pausa, os dois comprando.", cycle: c, start: c.pauseEnd, until: c.buybackEnd };
    }
  }
  return { phase: "buy", title: "Compra normal", desc: "Compre com o aporte mensal, como de costume.", cycle: null, start: null, until: null };
}

export function phaseProgress(status: StatusFase, date: string) {
  if (!status.start || !status.until) return null;
  const total = daysBetween(status.start, status.until), elapsed = daysBetween(status.start, date);
  if (total <= 0) return null;
  return Math.min(1, Math.max(0, elapsed / total));
}

function allTransitionDates(cycles: Ciclo[]) {
  const set = new Set<string>();
  for (const c of cycles) { set.add(c.trigger); set.add(c.pauseEnd); set.add(c.buybackEnd); }
  return Array.from(set).sort();
}

export function nextTransition(date: string, cycles: Ciclo[]) {
  return allTransitionDates(cycles).find((d) => d > date) || null;
}

export function prevTransition(date: string, cycles: Ciclo[]) {
  const dates = allTransitionDates(cycles);
  for (let i = dates.length - 1; i >= 0; i--) if (dates[i] < date) return dates[i];
  return null;
}

export function buildIcs(cycles: Ciclo[]) {
  const events: Array<{ date: string; title: string; desc: string }> = [];
  for (const c of cycles) {
    if (c.trigger >= HALVING_TODAY) events.push({ date: c.trigger, title: `Carteira — Vender tudo (${c.buybackMode ? "75 semanas" : "500 dias"} pós-halving)`, desc: `Ciclo ${c.n}. Zere a posição e converta em reais.` });
    if (c.pauseEnd >= HALVING_TODAY) events.push({ date: c.pauseEnd, title: c.buybackMode === "lump" ? "Carteira — Recomprar todo o caixa à vista" : "Carteira — Fim da pausa: começa a recompra", desc: c.buybackMode === "lump" ? `Ciclo ${c.n}. Compre com todo o caixa de uma vez e retome os aportes mensais.` : `Ciclo ${c.n}. Aporte normal + caixa distribuído durante a recompra.` });
    if (c.buybackEnd >= HALVING_TODAY && c.buybackMode !== "lump") events.push({ date: c.buybackEnd, title: "Carteira — Fim da recompra: volta ao normal", desc: `Ciclo ${c.n} encerrado. Volte a comprar normalmente.` });
  }
  const dtstamp = HALVING_TODAY.replace(/-/g, "") + "T090000Z";
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CryptoDAO-EstrategiaB-Halving//PT"];
  events.forEach((e, i) => {
    const d = e.date.replace(/-/g, "");
    const dEnd = addDays(e.date, 1).replace(/-/g, "");
    lines.push(
      "BEGIN:VEVENT",
      `UID:cryptodao-estrategiab-${d}-${i}@local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${d}`,
      `DTEND;VALUE=DATE:${dEnd}`,
      `SUMMARY:${e.title}`,
      `DESCRIPTION:${e.desc}`,
      "END:VEVENT",
    );
  });
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export const LAST_FX_RATE = interpLinear(USD_BRL_ANCHORS, toTime(HALVING_DATA_MAX));

export { fmtSlash, fmtMonthYear, fmtPt, daysBetween, addDays };
