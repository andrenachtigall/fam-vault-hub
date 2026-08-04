// Lógica da estratégia de ciclo de halving do Bitcoin
// TODO: Substituir preços históricos interpolados por API real (CoinGecko, Binance, etc.)

const HALVING_BASE = ["2012-11-28", "2016-07-09", "2020-05-11", "2024-04-19"];
export const HALVING_DATA_MIN = "2009-01-01";
export const HALVING_DATA_MAX = "2026-07-01";
export const HALVING_TODAY = "2026-08-02";

export type Ciclo = {
  n: number;
  halving: string;
  trigger: string;
  pauseEnd: string;
  buybackEnd: string;
};

export type Fase = "buy" | "sell" | "pause" | "buyback";

export type StatusFase = {
  phase: Fase;
  title: string;
  desc: string;
  cycle: Ciclo | null;
  start: string | null;
  until: string | null;
};

export type SerieSimulacao = {
  date: string;
  label: string;
  priceBRL: number;
  simpleValue: number;
  cycloValue: number;
  cValue: number;
};

export type ResultadoFinal = {
  btc: number;
  cash: number;
  invested: number;
  value: number;
  cagr: number;
  xirr: number | null;
  phase?: Fase;
  sold?: boolean;
};

export type ResultadoSimulacao = {
  series: SerieSimulacao[];
  pauseWindows: Array<{ start: string; end: string; cycle: number }>;
  buybackWindows: Array<{ start: string; end: string; cycle: number }>;
  worstCases: Array<{ cycle: number; start: string; peakDate: string; pct: number } | null>;
  simpleFinal: ResultadoFinal;
  cycloFinal: ResultadoFinal;
  cFinal: ResultadoFinal;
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

export function clampToRange(iso: string) {
  return iso < HALVING_DATA_MIN ? HALVING_DATA_MIN : iso > HALVING_DATA_MAX ? HALVING_DATA_MAX : iso;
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

// Preços históricos aproximados do BTC em USD (marcos educacionais)
const BTC_USD_ANCHORS = [
  { date: "2009-01-03", price: 0.0003 },
  { date: "2010-07-17", price: 0.05 },
  { date: "2010-12-31", price: 0.3 },
  { date: "2011-06-08", price: 31 },
  { date: "2011-11-01", price: 2 },
  { date: "2012-01-01", price: 5.27 },
  { date: "2012-11-28", price: 12.5 },
  { date: "2012-12-31", price: 13.3 },
  { date: "2013-04-01", price: 100 },
  { date: "2013-08-01", price: 105 },
  { date: "2013-11-01", price: 350 },
  { date: "2013-12-04", price: 1147 },
  { date: "2013-12-31", price: 754 },
  { date: "2014-01-14", price: 900 },
  { date: "2014-06-01", price: 600 },
  { date: "2014-12-31", price: 320 },
  { date: "2015-01-14", price: 178 },
  { date: "2015-12-31", price: 430 },
  { date: "2016-08-01", price: 580 },
  { date: "2016-12-31", price: 963 },
  { date: "2017-07-01", price: 2500 },
  { date: "2017-09-01", price: 4700 },
  { date: "2017-11-21", price: 8000 },
  { date: "2017-12-17", price: 19700 },
  { date: "2017-12-31", price: 14156 },
  { date: "2018-02-01", price: 9000 },
  { date: "2018-06-01", price: 6400 },
  { date: "2018-12-31", price: 3742 },
  { date: "2019-06-26", price: 12900 },
  { date: "2019-12-31", price: 7193 },
  { date: "2020-03-13", price: 4900 },
  { date: "2020-05-11", price: 8600 },
  { date: "2020-11-01", price: 13800 },
  { date: "2020-12-31", price: 28990 },
  { date: "2021-04-14", price: 64800 },
  { date: "2021-07-20", price: 29800 },
  { date: "2021-09-23", price: 43000 },
  { date: "2021-11-10", price: 69000 },
  { date: "2021-12-31", price: 46306 },
  { date: "2022-06-18", price: 17600 },
  { date: "2022-12-31", price: 16547 },
  { date: "2023-10-01", price: 27000 },
  { date: "2023-12-31", price: 42265 },
  { date: "2024-03-14", price: 73000 },
  { date: "2024-04-19", price: 64000 },
  { date: "2024-08-05", price: 53000 },
  { date: "2024-12-31", price: 93429 },
  { date: "2025-01-20", price: 105000 },
  { date: "2025-04-01", price: 83000 },
  { date: "2025-09-01", price: 110000 },
  { date: "2025-10-06", price: 126000 },
  { date: "2025-11-01", price: 100000 },
  { date: "2025-12-31", price: 87000 },
  { date: "2026-03-01", price: 70000 },
  { date: "2026-07-01", price: 64800 },
];

// Taxa USD/BRL aproximada (marcos históricos)
const USD_BRL_ANCHORS = [
  { date: "2009-01-01", rate: 2.34 },
  { date: "2009-12-31", rate: 1.74 },
  { date: "2010-12-31", rate: 1.67 },
  { date: "2011-12-31", rate: 1.88 },
  { date: "2012-12-31", rate: 2.05 },
  { date: "2013-12-31", rate: 2.34 },
  { date: "2014-12-31", rate: 2.66 },
  { date: "2015-12-31", rate: 3.9 },
  { date: "2016-08-01", rate: 3.25 },
  { date: "2016-12-31", rate: 3.28 },
  { date: "2017-12-31", rate: 3.31 },
  { date: "2018-12-31", rate: 3.87 },
  { date: "2019-12-31", rate: 4.02 },
  { date: "2020-03-23", rate: 5.7 },
  { date: "2020-05-11", rate: 5.35 },
  { date: "2020-12-31", rate: 5.19 },
  { date: "2021-12-31", rate: 5.57 },
  { date: "2022-12-31", rate: 5.29 },
  { date: "2023-12-31", rate: 4.85 },
  { date: "2024-12-31", rate: 6.19 },
  { date: "2025-12-31", rate: 5.52 },
  { date: "2026-07-01", rate: 5.09 },
];

function interpLinear(anchors: Array<{ date: string; price?: number; rate?: number }>, key: "price" | "rate", t: number) {
  if (t <= toTime(anchors[0].date)) return anchors[0][key]!;
  const last = anchors[anchors.length - 1];
  if (t >= toTime(last.date)) return last[key]!;
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1], ta = toTime(a.date), tb = toTime(b.date);
    if (t >= ta && t <= tb) {
      const f = (t - ta) / (tb - ta);
      return a[key]! + f * (b[key]! - a[key]!);
    }
  }
  return last[key]!;
}

function interpLog(anchors: Array<{ date: string; price: number }>, key: "price", t: number) {
  if (t <= toTime(anchors[0].date)) return anchors[0][key];
  const last = anchors[anchors.length - 1];
  if (t >= toTime(last.date)) return last[key];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1], ta = toTime(a.date), tb = toTime(b.date);
    if (t >= ta && t <= tb) {
      const f = (t - ta) / (tb - ta);
      const la = Math.log(a[key]), lb = Math.log(b[key]);
      return Math.exp(la + f * (lb - la));
    }
  }
  return last[key];
}

export function btcBrlAt(t: number) {
  return interpLog(BTC_USD_ANCHORS, "price", t) * interpLinear(USD_BRL_ANCHORS, "rate", t);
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
  return new Date(d + "T00:00:00Z").toLocaleDateString("pt-BR", { month: "short", year: "numeric" });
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

export function runSimulation(
  monthlyContribution: number,
  simStart: string,
  simEnd: string,
  btcInicial: number,
  cycles: Ciclo[],
): ResultadoSimulacao {
  const months = monthsBetween(simStart, simEnd);
  const priceStart = btcBrlAt(toTime(simStart));

  let simpleBtc = btcInicial, simpleInvested = 0;
  let cycloBtc = btcInicial, cycloCash = 0, cycloInvested = 0;
  let phase: Fase = "buy";
  let cycleIdx = 0, buybackMonthly = 0, buybackMonthsLeft = 0;
  let cBtc = btcInicial, cCash = 0, cInvested = 0, cSold = false, cCycleIdx = 0;

  const simpleFlows = btcInicial > 0 ? [{ date: simStart, amount: -(btcInicial * priceStart) }] : [] as Array<{ date: string; amount: number }>;
  const cycloFlows = btcInicial > 0 ? [{ date: simStart, amount: -(btcInicial * priceStart) }] : [] as Array<{ date: string; amount: number }>;
  const cFlows = btcInicial > 0 ? [{ date: simStart, amount: -(btcInicial * priceStart) }] : [] as Array<{ date: string; amount: number }>;

  const series: SerieSimulacao[] = [];

  for (const m of months) {
    const t = toTime(m), price = btcBrlAt(t);

    // Estratégia A — DCA simples
    simpleBtc += monthlyContribution / price;
    simpleInvested += monthlyContribution;
    simpleFlows.push({ date: m, amount: -monthlyContribution });

    // Estratégia B — ciclo de halving
    const cyc = cycles[cycleIdx];
    if (cyc && phase === "buy" && m >= cyc.trigger) { cycloCash += cycloBtc * price; cycloBtc = 0; phase = "pause"; }
    if (cyc && phase === "pause" && m >= cyc.pauseEnd) { phase = "buyback"; buybackMonthly = cycloCash / 12; buybackMonthsLeft = 12; }
    if (phase === "buy") { cycloBtc += monthlyContribution / price; cycloInvested += monthlyContribution; }
    else if (phase === "pause") { cycloCash += monthlyContribution; cycloInvested += monthlyContribution; }
    else if (phase === "buyback") {
      const buy = Math.min(buybackMonthly, cycloCash);
      cycloBtc += buy / price; cycloCash -= buy;
      cycloBtc += monthlyContribution / price; cycloInvested += monthlyContribution;
      buybackMonthsLeft -= 1;
      if (buybackMonthsLeft <= 0 || cycloCash <= 0.01) { phase = "buy"; cycleIdx += 1; cycloCash = 0; }
    }
    cycloFlows.push({ date: m, amount: -monthlyContribution });

    // Estratégia C — vende e nunca mais recompra
    const cCyc = cycles[cCycleIdx];
    if (!cSold && cCyc && m >= cCyc.trigger) { cCash += cBtc * price; cBtc = 0; cSold = true; }
    if (!cSold) { cBtc += monthlyContribution / price; }
    else { cCash += monthlyContribution; }
    cInvested += monthlyContribution;
    cFlows.push({ date: m, amount: -monthlyContribution });

    series.push({
      date: m,
      label: fmtDatePt(m),
      priceBRL: price,
      simpleValue: simpleBtc * price,
      cycloValue: cycloBtc * price + cycloCash,
      cValue: cBtc * price + cCash,
    });
  }

  const lastPrice = series[series.length - 1].priceBRL;
  const years = months.length / 12;
  function cagrApprox(value: number, invested: number) {
    if (invested <= 0 || years <= 0) return 0;
    return Math.pow(value / invested, 1 / years) - 1;
  }

  const simpleValue = simpleBtc * lastPrice;
  const cycloValue = cycloBtc * lastPrice + cycloCash;
  const cValue = cBtc * lastPrice + cCash;

  simpleFlows.push({ date: simEnd, amount: simpleValue });
  cycloFlows.push({ date: simEnd, amount: cycloValue });
  cFlows.push({ date: simEnd, amount: cValue });

  const simpleXirr = xirr(simpleFlows);
  const cycloXirr = xirr(cycloFlows);
  const cXirr = xirr(cFlows);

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

  const worstCases = pauseWindows.map((w) => {
    const inWindow = series.filter((s) => s.date >= w.start && s.date <= w.end);
    if (!inWindow.length) return null;
    const startPrice = inWindow[0].priceBRL;
    const maxEntry = inWindow.reduce((a, b) => (b.priceBRL > a.priceBRL ? b : a), inWindow[0]);
    const pct = ((maxEntry.priceBRL - startPrice) / startPrice) * 100;
    return { cycle: w.cycle, start: w.start, peakDate: maxEntry.date, pct };
  }).filter(Boolean);

  return {
    series,
    pauseWindows,
    buybackWindows,
    worstCases,
    simpleFinal: { btc: simpleBtc, cash: 0, invested: simpleInvested, value: simpleValue, cagr: cagrApprox(simpleValue, simpleInvested), xirr: simpleXirr },
    cycloFinal: { btc: cycloBtc, cash: cycloCash, invested: cycloInvested, value: cycloValue, phase, cagr: cagrApprox(cycloValue, cycloInvested), xirr: cycloXirr },
    cFinal: { btc: cBtc, cash: cCash, invested: cInvested, value: cValue, sold: cSold, cagr: cagrApprox(cValue, cInvested), xirr: cXirr },
  };
}

export function getStatus(date: string, cycles: Ciclo[]): StatusFase {
  for (const c of cycles) {
    const prevBuybackEnd = c.n - 2 >= 0 ? cycles[c.n - 2].buybackEnd : null;
    if (date === c.trigger) return { phase: "sell", title: "Vender tudo", desc: "Zere a posição inteira em BTC hoje e converta em reais.", cycle: c, start: c.trigger, until: c.pauseEnd };
    if (date < c.trigger) return { phase: "buy", title: "Compra normal", desc: "Compre BTC com o aporte mensal, como de costume.", cycle: c, start: prevBuybackEnd, until: c.trigger };
    if (date < c.pauseEnd) return { phase: "pause", title: "Pausado — só acumule caixa", desc: "Não compre BTC. O aporte mensal vai para a reserva em caixa.", cycle: c, start: c.trigger, until: c.pauseEnd };
    if (date < c.buybackEnd) return { phase: "buyback", title: "Recomprando", desc: "Todo mês: aporte normal + 1/12 do caixa acumulado na pausa, os dois comprando BTC.", cycle: c, start: c.pauseEnd, until: c.buybackEnd };
  }
  return { phase: "buy", title: "Compra normal", desc: "Compre BTC com o aporte mensal, como de costume.", cycle: null, start: null, until: null };
}

export function phaseProgress(status: StatusFase, date: string) {
  if (!status.start || !status.until) return null;
  const total = daysBetween(status.start, status.until), elapsed = daysBetween(status.start, date);
  if (total <= 0) return null;
  return Math.min(1, Math.max(0, elapsed / total));
}

export function buildIcs(cycles: Ciclo[]) {
  const events = [];
  for (const c of cycles) {
    if (c.trigger >= HALVING_TODAY) events.push({ date: c.trigger, title: "BTC — Vender tudo (500 dias pós-halving)", desc: `Ciclo ${c.n}. Zere a posição em BTC e converta em reais.` });
    if (c.pauseEnd >= HALVING_TODAY) events.push({ date: c.pauseEnd, title: "BTC — Fim da pausa: começa a recompra", desc: `Ciclo ${c.n}. Aporte normal + 1/12 do caixa acumulado, todo mês, por 1 ano.` });
    if (c.buybackEnd >= HALVING_TODAY) events.push({ date: c.buybackEnd, title: "BTC — Fim da recompra: volta ao normal", desc: `Ciclo ${c.n} encerrado. Volte a comprar BTC normalmente.` });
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

export { fmtSlash, fmtMonthYear, fmtPt, daysBetween };
