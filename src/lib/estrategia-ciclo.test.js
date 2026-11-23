import { describe, expect, test } from "bun:test";
import { build75WeekCycles, buildCycles, buildPeakCycles, runSimulation, getStatus, buildIcs, toTime, pricesAt, normalizeWeights } from "./estrategia-ciclo";

const weights = { BTC: 1, ETH: 0, SOL: 0 };
const simulate = (start, end, initial = 0, monthly = 10) => runSimulation(monthly, start, end, initial, buildCycles(), buildPeakCycles(), weights);

describe("Regra das 75 semanas · recompra em 12x", () => {
  test("venda = halving + 528 dias; recompra começa no próximo halving − 525 dias", () => {
    const dates = build75WeekCycles().slice(0, 4).map((c) => [c.trigger, c.pauseEnd, c.buybackEnd]);
    expect(dates).toEqual([
      ["2014-05-10", "2015-01-31", "2016-01-31"],
      ["2017-12-19", "2018-12-03", "2019-12-03"],
      ["2021-10-21", "2022-11-11", "2023-11-11"],
      ["2025-09-29", "2026-11-11", "2027-11-11"],
    ]);
  });
  test("usa as mesmas datas de venda e recompra da estratégia à vista", () => {
    const a = build75WeekCycles().map((c) => [c.trigger, c.pauseEnd]);
    const b = build75WeekCycles("lump").map((c) => [c.trigger, c.pauseEnd]);
    expect(a).toEqual(b);
  });
  test("vetor de teste: R$ 10/mês de 07/2016 a 07/2026 termina em R$ 186.106", () => {
    const f = simulate("2016-07-01", "2026-07-01").weeks75Final;
    expect(Math.round(f.value)).toBe(186106);
    expect(f.invested).toBe(1210);
    expect(f.phase).toBe("pause");
  });
  test("distribui caixa em 12 parcelas mensais a partir do mês da recompra", () => {
    // Início em 01/2022 (pausa): caixa de R$ 1.200 sem aportes.
    const before = simulate("2022-01-01", "2022-11-01", 1200, 0);
    expect(before.weeks75Final.phase).toBe("pause");
    expect(before.weeks75Final.cash).toBeCloseTo(1200, 6);
    const first = simulate("2022-01-01", "2022-12-01", 1200, 0);
    expect(first.weeks75Final.cash).toBeCloseTo(1100, 6);
    const done = simulate("2022-01-01", "2023-11-01", 1200, 0);
    expect(done.weeks75Final.cash).toBe(0);
    expect(done.weeks75Final.phase).toBe("buy");
  });
});

describe("Regra das 75 semanas · recompra à vista", () => {
  test("venda = halving + 528 dias; recompra = próximo halving − 525 dias", () => {
    const dates = build75WeekCycles("lump").slice(0, 5).map((c) => [c.trigger, c.pauseEnd]);
    expect(dates).toEqual([
      ["2014-05-10", "2015-01-31"],
      ["2017-12-19", "2018-12-03"],
      ["2021-10-21", "2022-11-11"],
      ["2025-09-29", "2026-11-11"],
      ["2029-09-29", "2030-11-11"],
    ]);
  });
  test("o último halving projetado não gera ciclo", () => {
    expect(build75WeekCycles("lump")).toHaveLength(12);
  });
  test("vetor de teste: R$ 10/mês de 07/2016 a 07/2026 termina em R$ 431.881", () => {
    const r = simulate("2016-07-01", "2026-07-01");
    const f = r.weeks75LumpFinal;
    expect(Math.round(f.value)).toBe(431881);
    expect(f.invested).toBe(1210);
    expect(f.holdings.BTC).toBe(0);
    expect(f.cash).toBeCloseTo(431880.98, 1);
    expect(f.cagr * 100).toBeCloseTo(79.1, 1);
    expect(f.xirr * 100).toBeCloseTo(120.8, 1);
    expect(f.maxDrawdown * 100).toBeCloseTo(-44.4, 0);
  });
  test("vende e recompra no primeiro dia do mês seguinte ao gatilho", () => {
    const r = simulate("2016-07-01", "2026-07-01");
    const at = (d) => r.series.find((s) => s.date === d).weeks75LumpValue;
    expect(at("2021-11-01")).toBeCloseTo(54244.53 + 10, 0);
    // Caixa de 54.374,53 + aporte de R$ 10 do mesmo mês, comprados juntos.
    expect(at("2022-12-01")).toBeCloseTo(54384.53, 0);
  });
  test("início dentro da pausa acumula caixa até a recompra", () => {
    const r = simulate("2022-01-01", "2022-11-01", 100);
    expect(r.weeks75LumpFinal.phase).toBe("pause");
    expect(r.weeks75LumpFinal.holdings.BTC).toBe(0);
    // R$ 100 iniciais + 11 aportes de R$ 10, todos mantidos em caixa.
    expect(r.weeks75LumpFinal.cash).toBeCloseTo(210, 6);
  });
  test("calendário e export usam a nova data de recompra", () => {
    const cycles = build75WeekCycles("lump");
    expect(getStatus("2026-11-11", cycles).title).toBe("Recomprar à vista");
    expect(buildIcs(cycles)).toContain("DTSTART;VALUE=DATE:20261111");
  });
});

describe("Carteira multiativo", () => {
  test("normaliza os percentuais de BTC, ETH e SOL para 100%", () => {
    expect(normalizeWeights({ BTC: 50, ETH: 30, SOL: 20 })).toEqual({ BTC: 0.5, ETH: 0.3, SOL: 0.2 });
    expect(normalizeWeights({ BTC: 0, ETH: 0, SOL: 0 })).toEqual({ BTC: 1, ETH: 0, SOL: 0 });
  });

  test("distribui o valor inicial de R$ 300 em 50% BTC, 30% ETH e 20% SOL", () => {
    const date = "2021-01-01";
    const result = runSimulation(0, date, date, 300, buildCycles(), buildPeakCycles(), normalizeWeights({ BTC: 50, ETH: 30, SOL: 20 }));
    const prices = pricesAt(toTime(date));
    expect(result.simpleFinal.holdings.BTC * prices.BTC).toBeCloseTo(150, 6);
    expect(result.simpleFinal.holdings.ETH * prices.ETH).toBeCloseTo(90, 6);
    expect(result.simpleFinal.holdings.SOL * prices.SOL).toBeCloseTo(60, 6);
  });
});

describe("Só BTC · sempre", () => {
  test("compra apenas BTC mesmo quando a carteira tem ETH e SOL", () => {
    const r = runSimulation(10, "2021-01-01", "2026-07-01", 300, buildCycles(), buildPeakCycles(), normalizeWeights({ BTC: 50, ETH: 30, SOL: 20 }));
    expect(r.soBtcFinal.holdings.ETH).toBe(0);
    expect(r.soBtcFinal.holdings.SOL).toBe(0);
    expect(r.soBtcFinal.holdings.BTC).toBeGreaterThan(0);
    // 67 aportes mensais de R$ 10 entre 01/2021 e 07/2026; o valor inicial de R$ 300
    // entra inteiro em BTC, não na mistura escolhida.
    expect(r.soBtcFinal.invested).toBe(670);
    expect(r.soBtcFinal.invested).toBe(r.simpleFinal.invested);
    expect(r.soBtcFinal.value).toBeGreaterThan(r.soBtcFinal.invested);
    expect(r.soBtcFinal.value).not.toBeCloseTo(r.simpleFinal.value, 0);
  });

  test("com carteira 100% BTC, coincide com o DCA simples", () => {
    const r = simulate("2016-07-01", "2026-07-01");
    expect(r.soBtcFinal.value).toBeCloseTo(r.simpleFinal.value, 6);
    expect(r.soBtcFinal.holdings.BTC).toBeCloseTo(r.simpleFinal.holdings.BTC, 10);
    expect(r.soBtcFinal.invested).toBe(r.simpleFinal.invested);
    const last = r.series[r.series.length - 1];
    expect(last.soBtcValue).toBeCloseTo(last.simpleValue, 6);
  });
});
