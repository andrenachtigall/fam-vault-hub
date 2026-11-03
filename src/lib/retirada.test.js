import { describe, expect, test } from "bun:test";
import { TAXA_RETIRADA_MENSAL, retiradaMensal, retiradaSustentavel, retiradaMeiaRentab } from "./retirada";

describe("Retirada mensal", () => {
  test("é 0,3% do patrimônio", () => {
    expect(TAXA_RETIRADA_MENSAL).toBe(0.003);
    expect(retiradaMensal(431881)).toBeCloseTo(1295.643, 3);
  });
  test("nunca é negativa", () => {
    expect(retiradaMensal(-100)).toBe(0);
  });
});

describe("Retirada que mantém o patrimônio", () => {
  test("12,68% a.a. equivale a ~1% ao mês", () => {
    expect(retiradaSustentavel(100000, 0.126825)).toBeCloseTo(1000, 0);
  });
  test("zero sem rentabilidade positiva", () => {
    expect(retiradaSustentavel(100000, -0.1)).toBe(0);
    expect(retiradaSustentavel(100000, null)).toBe(0);
  });
});

describe("Retirada com metade da rentabilidade", () => {
  test("27% a.a. vira 13,5% a.a. (~1,06% ao mês)", () => {
    expect(retiradaMeiaRentab(100000, 0.27)).toBeCloseTo(100000 * (Math.pow(1.135, 1 / 12) - 1), 6);
  });
});
