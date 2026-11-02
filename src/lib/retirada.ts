/** Taxa de retirada mensal sobre o patrimônio final de cada estratégia (0,3% ao mês). */
export const TAXA_RETIRADA_MENSAL = 0.003;

export const retiradaMensal = (patrimonio: number) => Math.max(0, patrimonio) * TAXA_RETIRADA_MENSAL;
