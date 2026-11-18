import { describe, expect, test } from "bun:test";
import { calcularProjecao } from "./calculadora-projecao";
import { compararMarcos, mesesComParada } from "./calculadora-marcos";

describe("Parar os aportes ao atingir um patrimônio", () => {
  test("desativado mantém todos os aportes mensais", () => {
    const final = calcularProjecao(1000, 10, 352000, 0).at(-1);
    expect(final.totalAportado).toBe(120000);
    expect(final.quantidadeAportes).toBe(120);
  });
  test("R$ 100 mil encerra os aportes no mês 100, sem retorno", () => {
    const proj = calcularProjecao(1000, 10, 352000, 0, 100000);
    expect(proj[98].totalAportado).toBe(99000);
    expect(proj[99].totalAportado).toBe(100000);
    expect(proj.at(-1).totalAportado).toBe(100000);
    expect(proj.at(-1).quantidadeAportes).toBe(100);
    expect(compararMarcos(1000, 0, 100000)).toEqual({ ate100Mil: 100, ate1Milhao: null, ate2Milhoes: null, de100MilA1Milhao: null, de1MilhoA2Milhoes: null });
  });
  test("depois da parada só há crescimento, sem novas compras de BTC", () => {
    const proj = calcularProjecao(1000, 1, 352000, 4095, 3000);
    expect(proj[1].patrimonioEstimado).toBeCloseTo(3000);
    expect(proj[2].patrimonioEstimado).toBeCloseTo(6000);
    expect(proj[2].totalAportado).toBe(2000);
    expect(proj.at(-1).btcAcumulado).toBeCloseTo(proj[1].btcAcumulado);
    expect(mesesComParada(1000, 4095, 6000, 3000)).toBe(3);
  });
  test("limite não atingido mantém os aportes durante todo o período", () => {
    expect(calcularProjecao(10, 1, 352000, 0, 100000).at(-1).totalAportado).toBe(120);
  });
  test("marcos após a parada coincidem com o primeiro mês da projeção", () => {
    const proj = calcularProjecao(1000, 30, 352000, 0.6, 100000);
    for (const alvo of [100000, 1000000, 2000000]) {
      expect(mesesComParada(1000, 0.6, alvo, 100000)).toBe(proj.findIndex(p => p.patrimonioEstimado >= alvo) + 1);
    }
  });
});