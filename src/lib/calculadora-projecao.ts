import { planejarParada } from "./calculadora-marcos";

export function calcularProjecao(aporteMensal: number, anos: number, precoBTCAtual: number, retornoAnual: number, limite?: number) {
  const retornoMensal = Math.pow(1 + retornoAnual, 1 / 12) - 1;
  const { mesParada } = planejarParada(aporteMensal, retornoAnual, limite);
  const projecao = [];
  let patrimonioAtual = 0;
  let totalAportado = 0;
  let quantidadeAportes = 0;
  for (let mes = 1; mes <= anos * 12; mes++) {
    // O último aporte é o do mês que alcança o limite; não há retomada posterior.
    const aporte = mesParada === null || mes <= mesParada ? aporteMensal : 0;
    patrimonioAtual = patrimonioAtual * (1 + retornoMensal) + aporte;
    totalAportado += aporte;
    if (aporte > 0) quantidadeAportes++;
    const precoBTCNoPeriodo = precoBTCAtual * Math.pow(1 + retornoAnual, mes / 12);
    projecao.push({
      mes,
      ano: Math.ceil(mes / 12),
      label: mes % 12 === 0 ? `Ano ${mes / 12}` : `Mês ${mes}`,
      patrimonioEstimado: patrimonioAtual,
      totalAportado,
      quantidadeAportes,
      precoBTCNoPeriodo,
      btcAcumulado: patrimonioAtual / precoBTCNoPeriodo,
    });
  }
  return projecao;
}