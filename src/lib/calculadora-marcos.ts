// Aportes ao fim de cada mês, como na projeção da Calculadora.
export function mesesAtePatrimonio(aporteMensal: number, retornoAnual: number, alvo: number): number | null {
  if (!Number.isFinite(aporteMensal) || !Number.isFinite(retornoAnual) || !Number.isFinite(alvo) || aporteMensal <= 0 || retornoAnual <= -1 || alvo <= 0) return null;
  const taxaMensal = Math.pow(1 + retornoAnual, 1 / 12) - 1;
  if (taxaMensal === 0) return Math.ceil(alvo / aporteMensal);
  const fator = 1 + (alvo * taxaMensal) / aporteMensal;
  if (fator <= 0) return null;
  const meses = Math.log(fator) / Math.log1p(taxaMensal);
  return Number.isFinite(meses) ? Math.max(1, Math.ceil(meses - 1e-10)) : null;
}

export function planejarParada(aporteMensal: number, retornoAnual: number, limite?: number) {
  const mesParada = limite === undefined ? null : mesesAtePatrimonio(aporteMensal, retornoAnual, limite);
  const taxa = Math.pow(1 + retornoAnual, 1 / 12) - 1;
  const saldoParada = mesParada === null ? null : taxa === 0
    ? aporteMensal * mesParada
    : aporteMensal * Math.expm1(mesParada * Math.log1p(taxa)) / taxa;
  return { mesParada, saldoParada };
}

export function mesesComParada(aporteMensal: number, retornoAnual: number, alvo: number, limite?: number): number | null {
  const prazo = mesesAtePatrimonio(aporteMensal, retornoAnual, alvo);
  const { mesParada, saldoParada } = planejarParada(aporteMensal, retornoAnual, limite);
  if (mesParada === null || saldoParada === null || (prazo !== null && prazo <= mesParada)) return prazo;
  if (saldoParada >= alvo) return mesParada;
  if (retornoAnual <= 0) return null;
  const mesesExtras = Math.log(alvo / saldoParada) / (Math.log1p(retornoAnual) / 12);
  return Number.isFinite(mesesExtras) ? mesParada + Math.ceil(mesesExtras - 1e-10) : null;
}

export function compararMarcos(aporteMensal: number, retornoAnual: number, limite?: number) {
  const ate100Mil = mesesComParada(aporteMensal, retornoAnual, 100_000, limite);
  const ate1Milhao = mesesComParada(aporteMensal, retornoAnual, 1_000_000, limite);
  const ate2Milhoes = mesesComParada(aporteMensal, retornoAnual, 2_000_000, limite);
  return {
    ate100Mil,
    ate1Milhao,
    ate2Milhoes,
    de100MilA1Milhao: ate100Mil !== null && ate1Milhao !== null ? ate1Milhao - ate100Mil : null,
    de1MilhoA2Milhoes: ate1Milhao !== null && ate2Milhoes !== null ? ate2Milhoes - ate1Milhao : null,
  };
}

export function formatarPrazo(meses: number | null): string {
  if (meses === null) return "Não atingido neste cenário";
  const anos = Math.floor(meses / 12);
  const restante = meses % 12;
  const partes = [];
  if (anos > 0) partes.push(`${anos} ${anos === 1 ? "ano" : "anos"}`);
  if (restante > 0 || anos === 0) partes.push(`${restante} ${restante === 1 ? "mês" : "meses"}`);
  return partes.join(" e ");
}