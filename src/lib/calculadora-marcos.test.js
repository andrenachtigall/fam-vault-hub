import { describe, expect, test } from "bun:test";
import { compararMarcos, mesesAtePatrimonio } from "./calculadora-marcos";

describe("Prazos dos marcos da Calculadora", () => {
  test("R$ 100 mil com R$ 1 mil por mês e sem retorno levam 100 meses", () => {
    expect(mesesAtePatrimonio(1000, 0, 100_000)).toBe(100);
  });
  test("R$ 1 milhão sem retorno leva 1000 meses, sendo 900 após os R$ 100 mil", () => {
    expect(compararMarcos(1000, 0)).toEqual({
      ate100Mil: 100,
      ate1Milhao: 1000,
      ate2Milhoes: 2000,
      de100MilA1Milhao: 900,
      de1MilhoA2Milhoes: 1000,
    });
  });
  test("cada marco usa o primeiro mês que cruza o valor na projeção de 60% a.a.", () => {
    for (const alvo of [100_000, 1_000_000, 2_000_000]) {
      const meses = mesesAtePatrimonio(10, 0.6, alvo);
      expect(meses).not.toBeNull();
      let saldo = 0;
      const taxa = Math.pow(1.6, 1 / 12) - 1;
      for (let mes = 1; mes < meses; mes++) saldo = saldo * (1 + taxa) + 10;
      expect(saldo).toBeLessThan(alvo);
      expect(saldo * (1 + taxa) + 10).toBeGreaterThanOrEqual(alvo);
    }
  });
  test("sem aportes não promete atingir os marcos", () => {
    expect(compararMarcos(0, 0.6)).toEqual({
      ate100Mil: null,
      ate1Milhao: null,
      ate2Milhoes: null,
      de100MilA1Milhao: null,
      de1MilhoA2Milhoes: null,
    });
  });
});
