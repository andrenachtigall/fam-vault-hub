/** Taxa de retirada mensal sobre o patrimônio final de cada estratégia (0,3% ao mês). */
export const TAXA_RETIRADA_MENSAL = 0.003;

export const retiradaMensal = (patrimonio: number) => Math.max(0, patrimonio) * TAXA_RETIRADA_MENSAL;

/** Taxa mensal equivalente a uma rentabilidade anual: (1+a)^(1/12) - 1. */
export const taxaMensalEquivalente = (anual: number) => Math.pow(1 + anual, 1 / 12) - 1;

/**
 * Retirada mensal que mantém o patrimônio intacto: retira só o rendimento do mês,
 * assumindo que a rentabilidade anual histórica se mantém. Zero se a rentabilidade for <= 0.
 */
export const retiradaSustentavel = (patrimonio: number, rentabAnual: number | null) =>
  rentabAnual === null || rentabAnual <= 0
    ? 0
    : Math.max(0, patrimonio) * taxaMensalEquivalente(rentabAnual);

/** Retirada mensal usando metade da rentabilidade anual (margem de segurança). */
export const retiradaMeiaRentab = (patrimonio: number, rentabAnual: number | null) =>
  retiradaSustentavel(patrimonio, rentabAnual === null ? null : rentabAnual / 2);
