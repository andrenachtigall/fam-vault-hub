import { describe, expect, test } from "bun:test";
import { build75WeekCycles, buildCycles, buildPeakCycles, runSimulation, getStatus, buildIcs, toTime, pricesAt } from "./estrategia-ciclo";

const weights = { BTC: 1, ETH: 0, SOL: 0 };
const simulate = (start, end, initial = 0, monthly = 10) => runSimulation(monthly, start, end, initial, buildCycles(), buildPeakCycles(), weights);

describe("Regra das 75 semanas · recompra em 12x", () => {
  test("vende 525 dias após o halving de 2024", () => {
    const c = build75WeekCycles()[3];
    expect((toTime(c.trigger) - toTime("2024-04-19")) / 86400000).toBe(525);
    expect(c.trigger).toBe("2025-09-26");
  });
  test("pausa por 525 dias após a venda", () => {
    const c = build75WeekCycles()[3];
    expect((toTime(c.pauseEnd) - toTime(c.trigger)) / 86400000).toBe(525);
    expect(c.pauseEnd).toBe("2027-03-05");
    expect(c.buybackEnd).toBe("2028-03-05");
  });
  test("distribui caixa em 12 parcelas mensais", () => {
    const r = simulate("2023-01-01", "2023-04-01", 1200, 0);
    expect(r.weeks75Final.cash).toBeCloseTo(1100);
    const end = simulate("2023-01-01", "2024-03-01", 1200, 0);
    expect(end.weeks75Final.cash).toBe(0);
    expect(end.weeks75Final.phase).toBe("buy");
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
    expect(r.weeks75LumpFinal.cash).toBeCloseTo(100 * pricesAt(toTime("2022-01-01")).BTC / pricesAt(toTime("2022-01-01")).BTC + 110, 6);
  });
  test("calendário e export usam a nova data de recompra", () => {
    const cycles = build75WeekCycles("lump");
    expect(getStatus("2026-11-11", cycles).title).toBe("Recomprar à vista");
    expect(buildIcs(cycles)).toContain("DTSTART;VALUE=DATE:20261111");
  });
});
