import { describe, expect, test } from "bun:test";
import { build75WeekCycles, buildCycles, buildPeakCycles, runSimulation, getStatus, buildIcs, toTime, pricesAt } from "./estrategia-ciclo";

const weights = { BTC: 1, ETH: 0, SOL: 0 };
const simulate = (start, end, initial = 0, monthly = 10) => runSimulation(monthly, start, end, initial, buildCycles(), buildPeakCycles(), weights);

describe("Regra das 75 semanas", () => {
  test("vende 525 dias após o halving de 2024", () => {
    const c = build75WeekCycles()[3];
    expect((toTime(c.trigger) - toTime("2024-04-19")) / 86400000).toBe(525);
    expect(c.trigger).toBe("2025-09-26");
  });
  test("pausa por 525 dias após a venda", () => {
    const c = build75WeekCycles()[3];
    expect((toTime(c.pauseEnd) - toTime(c.trigger)) / 86400000).toBe(525);
    expect(c.pauseEnd).toBe("2027-03-05");
  });
  test("recompra em 12 meses ou à vista", () => {
    const c = build75WeekCycles()[3];
    expect(c.buybackEnd).toBe("2028-03-05");
    expect(build75WeekCycles("lump")[3].buybackEnd).toBe("2027-03-05");
  });
  test("acumula os aportes e mantém capital inicial na pausa", () => {
    const r = simulate("2025-10-01", "2026-07-01", 100);
    for (const final of [r.weeks75Final, r.weeks75LumpFinal]) {
      expect(final.cash).toBe(200);
      expect(final.invested).toBe(200);
      expect(final.holdings.BTC).toBe(0);
      expect(final.phase).toBe("pause");
    }
  });
  test("recompra à vista no dia exato do fim da pausa, não no mês seguinte", () => {
    const c = build75WeekCycles("lump")[2];
    const r = simulate("2023-01-01", c.pauseEnd, 1200, 0);
    expect(r.weeks75LumpFinal.cash).toBe(0);
    expect(r.weeks75LumpFinal.holdings.BTC).toBeCloseTo(1200 / pricesAt(toTime(c.pauseEnd)).BTC, 10);
    expect(r.weeks75Final.cash).toBe(1200);
  });
  test("distribui caixa em 12 parcelas mensais", () => {
    const r = simulate("2023-01-01", "2023-04-01", 1200, 0);
    expect(r.weeks75Final.cash).toBeCloseTo(1100);
    const end = simulate("2023-01-01", "2024-03-01", 1200, 0);
    expect(end.weeks75Final.cash).toBe(0);
    expect(end.weeks75Final.phase).toBe("buy");
  });
  test("status e export usam recompra à vista", () => {
    const cycles = build75WeekCycles("lump");
    expect(getStatus("2027-03-05", cycles).title).toBe("Recomprar à vista");
    expect(getStatus("2027-03-06", cycles).phase).toBe("buy");
    expect(buildIcs(cycles)).toContain("DTSTART;VALUE=DATE:20270305");
    expect(buildIcs(cycles)).toContain("Recomprar todo o caixa à vista");
  });
  test("preserva compra normal antes da primeira venda", () => {
    const r = simulate("2012-01-01", "2012-02-01", 0, 10);
    expect(r.weeks75Final.value).toBeCloseTo(r.simpleFinal.value, 8);
    expect(r.weeks75LumpFinal.value).toBeCloseTo(r.simpleFinal.value, 8);
  });
});