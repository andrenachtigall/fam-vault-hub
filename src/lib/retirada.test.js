import { describe, expect, test } from "bun:test";
import { TAXA_RETIRADA_MENSAL, retiradaMensal } from "./retirada";

describe("Retirada mensal", () => {
  test("é 0,3% do patrimônio", () => {
    expect(TAXA_RETIRADA_MENSAL).toBe(0.003);
    expect(retiradaMensal(431881)).toBeCloseTo(1295.643, 3);
  });
  test("nunca é negativa", () => {
    expect(retiradaMensal(-100)).toBe(0);
  });
});
