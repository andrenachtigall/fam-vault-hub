import { describe, expect, test } from "bun:test";
import { APORTE_INICIAL, APORTE_PASSO, limitarAporte } from "./calculadora-aporte";

describe("Aporte da Calculadora", () => {
  test("começa em R$ 10", () => {
    expect(APORTE_INICIAL).toBe(10);
  });
  test("permite R$ 10 sem reduzir abaixo disso", () => {
    expect(limitarAporte(10)).toBe(10);
    expect(limitarAporte(0)).toBe(10);
  });
  test("ajusta em passos de R$ 10", () => {
    expect(limitarAporte(APORTE_INICIAL + APORTE_PASSO)).toBe(20);
  });
});