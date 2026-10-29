export const APORTE_INICIAL = 10;
export const APORTE_MINIMO = 10;
export const APORTE_PASSO = 10;

export function limitarAporte(valor: number) {
  return Math.max(APORTE_MINIMO, Math.min(10_000, valor));
}