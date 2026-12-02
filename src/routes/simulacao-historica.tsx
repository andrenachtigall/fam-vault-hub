import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { History, AlertTriangle, LineChart as LineChartIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { fmtBRL } from "@/lib/format";
import { retiradaSustentavel, retiradaMeiaRentab, taxaMensalEquivalente } from "@/lib/retirada";

const pctMes = (anual: number | null) =>
  anual === null || anual <= 0
    ? "0%"
    : `${(taxaMensalEquivalente(anual) * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const Pct = ({ v }: { v: string }) => <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">({v}/mês)</span>;
import {
  buildCycles,
  buildPeakCycles,
  runSimulation,
  fmtDatePt,
  parseMonthYear,
  clampToRange,
  normalizeWeights,
  SO_BTC_PESOS,
  fmtQty,
  fmtUSD,
  assetBrlAt,
  toTime,
  ASSETS,
  ASSET_META,
  LAST_FX_RATE,
  HALVING_DATA_MIN,
  HALVING_DATA_MAX,
  type Ativo,
  type Fase,
  type Holdings,
  type Pesos,
  type ResultadoFinal,
} from "@/lib/estrategia-ciclo";

export const Route = createFileRoute("/simulacao-historica")({
  head: () => ({
    meta: [
      { title: "Simulação Histórica — CryptoDAO Familiar" },
      {
        name: "description",
        content:
          "Compare seis estratégias de BTC, ETH e SOL — cada uma também em versão só BTC — incluindo a regra das 75 semanas com recompra em 12 meses ou à vista.",
      },
      { property: "og:title", content: "Simulação Histórica — CryptoDAO Familiar" },
      {
        property: "og:description",
        content: "Seis estratégias de aporte mensal em dados históricos, cada uma também em versão 100% BTC.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SimulacaoHistoricaPage,
});

const C = {
  simple: "#10B981",
  cyclo: "#8B5CF6",
  nc: "#F59E0B",
  top: "#38BDF8",
  weeks75: "var(--strategy-installments)",
  weeks75Lump: "var(--strategy-lump)",
};

const PHASE_LABEL: Record<Fase, string> = {
  buy: "comprando normalmente",
  pause: "em pausa (caixa)",
  buyback: "recomprando",
  sell: "venda",
};

const DATA_KEYS = ["simpleValue", "cycloValue", "ncValue", "topValue", "weeks75Value", "weeks75LumpValue"] as const;
type DataKey = (typeof DATA_KEYS)[number];

type EstrategiaKey = "simple" | "cyclo" | "nc" | "top" | "weeks75" | "weeks75Lump";
type Estrategia = {
  key: EstrategiaKey;
  title: string;
  short: string;
  desc: string;
  color: string;
  dataKey: DataKey;
  resultKey: "simpleFinal" | "cycloFinal" | "ncFinal" | "topFinal" | "weeks75Final" | "weeks75LumpFinal";
  dash?: string;
};

// Uma linha = uma estratégia, na carteira escolhida ou na versão 100% BTC.
type Linha = {
  id: string;
  s: Estrategia;
  soBtc: boolean;
  titulo: string;
  data: ResultadoFinal;
  dataKey: string;
  dash?: string | undefined;
};

const PERIODOS_RAPIDOS = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15] as const;
const FIM_DADOS = "07/2026";

const STRATEGIES: Estrategia[] = [
  { key: "simple", title: "DCA simples", short: "DCA simples", desc: "Compra todo mês e nunca vende.", color: C.simple, dataKey: "simpleValue", resultKey: "simpleFinal" },
  { key: "cyclo", title: "Ciclo de halving", short: "Ciclo de halving", desc: "Vende após o halving, guarda os aportes em caixa durante a pausa e depois recompra.", color: C.cyclo, dataKey: "cycloValue", resultKey: "cycloFinal" },
  { key: "nc", title: "Ciclo sem caixa", short: "Ciclo sem caixa", desc: "Igual ao ciclo de halving, mas não aporta nada durante a pausa.", color: C.nc, dataKey: "ncValue", resultKey: "ncFinal", dash: "4 3" },
  { key: "top", title: "Vende no topo histórico", short: "Vende no topo", desc: "Vende nos topos já conhecidos. Só serve de referência — impossível na vida real.", color: C.top, dataKey: "topValue", resultKey: "topFinal", dash: "2 3" },
  { key: "weeks75", title: "75 semanas · recompra em 12x", short: "75 semanas · 12x", desc: "Vende 528 dias após o halving e recompra em 12 parcelas mensais a partir de 525 dias antes do próximo.", color: C.weeks75, dataKey: "weeks75Value", resultKey: "weeks75Final" },
  { key: "weeks75Lump", title: "75 semanas · recompra à vista", short: "75 semanas · à vista", desc: "Vende 528 dias após o halving e recompra tudo de uma vez 525 dias antes do próximo.", color: C.weeks75Lump, dataKey: "weeks75LumpValue", resultKey: "weeks75LumpFinal", dash: "6 3" },
];

function SimulacaoHistoricaPage() {
  const [contribution, setContribution] = useState(10);
  const [taxaRetirada, setTaxaRetirada] = useState(0.3);
  const retiradaMensal = (v: number) => Math.max(0, v) * (taxaRetirada / 100);
  const taxaLabel = taxaRetirada.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const [simStartRaw, setSimStartRaw] = useState("01/2015");
  const [simEndRaw, setSimEndRaw] = useState("07/2026");
  const [initialRaw, setInitialRaw] = useState("0");
  const [phaseDays, setPhaseDays] = useState(365);
  const [moeda, setMoeda] = useState<"BRL" | "USD">("BRL");
  const [pesosRaw, setPesosRaw] = useState<Pesos>({ BTC: 100, ETH: 0, SOL: 0 });
  const [mostrarSoBtc, setMostrarSoBtc] = useState(true);

  const simStartParsed = parseMonthYear(simStartRaw);
  const simEndParsed = parseMonthYear(simEndRaw);
  const simStart = simStartParsed ? clampToRange(simStartParsed) : HALVING_DATA_MIN;
  const simEndClamped = simEndParsed ? clampToRange(simEndParsed) : HALVING_DATA_MAX;
  const simEnd = simEndClamped < simStart ? simStart : simEndClamped;
  const initialValue = Math.max(0, Number(initialRaw.replace(/\./g, "").replace(",", ".")) || 0);

  const weights = useMemo(() => normalizeWeights(pesosRaw), [pesosRaw]);
  const cycles = useMemo(() => buildCycles(phaseDays, phaseDays), [phaseDays]);
  const peakCycles = useMemo(() => buildPeakCycles(phaseDays, phaseDays), [phaseDays]);

  const result = useMemo(
    () => runSimulation(contribution, simStart, simEnd, initialValue, cycles, peakCycles, weights),
    [contribution, simStart, simEnd, initialValue, cycles, peakCycles, weights],
  );

  // Segunda rodada, idêntica mas sempre 100% BTC: dá a versão "só BTC" de cada estratégia.
  const resultBtc = useMemo(
    () => (mostrarSoBtc ? runSimulation(contribution, simStart, simEnd, initialValue, cycles, peakCycles, SO_BTC_PESOS) : null),
    [mostrarSoBtc, contribution, simStart, simEnd, initialValue, cycles, peakCycles],
  );

  const [visiveis, setVisiveis] = useState<EstrategiaKey[]>(STRATEGIES.map((s) => s.key));
  const toggleEstrategia = (k: EstrategiaKey) =>
    setVisiveis((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  const shown = STRATEGIES.filter((s) => visiveis.includes(s.key));
  const linhas: Linha[] = shown.flatMap((s) => {
    const base: Linha = { id: s.key, s, soBtc: false, titulo: s.title, data: result[s.resultKey], dataKey: s.dataKey, dash: s.dash };
    if (!resultBtc) return [base];
    const btc: Linha = {
      id: `${s.key}Btc`,
      s,
      soBtc: true,
      titulo: `${s.title} · só BTC`,
      data: resultBtc[s.resultKey],
      dataKey: `${s.dataKey}Btc`,
      dash: s.dash ?? "5 3",
    };
    return [base, btc];
  });
  const ranked = [...linhas].sort((a, b) => b.data.value - a.data.value);

  const fmtMoney = (v: number) => (moeda === "BRL" ? fmtBRL(v) : fmtUSD(v / LAST_FX_RATE));
  const conv = (v: number) => (moeda === "BRL" ? v : v / LAST_FX_RATE);

  const diff = result.cycloFinal.value - result.simpleFinal.value;
  const diffPct = result.simpleFinal.value > 0 ? (diff / result.simpleFinal.value) * 100 : 0;

  const worstMax = result.worstCases.length
    ? result.worstCases.reduce((a, b) => (b.pct > a.pct ? b : a))
    : null;

  const sensitivity = useMemo(
    () =>
      [180, 365, 545].map((d) => {
        const r = runSimulation(
          contribution,
          simStart,
          simEnd,
          initialValue,
          buildCycles(d, d),
          buildPeakCycles(d, d),
          weights,
        );
        return { days: d, months: Math.round(d / 30), value: r.cycloFinal.value, cagr: r.cycloFinal.cagr };
      }),
    [contribution, simStart, simEnd, initialValue, weights],
  );

  const chartData = useMemo(
    () =>
      result.series.map((s, i) => {
        const row: Record<string, number | string> = { label: s.label };
        const btc = resultBtc?.series[i];
        for (const k of DATA_KEYS) {
          row[k] = conv(s[k]);
          if (btc) row[`${k}Btc`] = conv(btc[k]);
        }
        return row;
      }),
    [result.series, resultBtc, moeda],
  );

  function makeMonthHandler(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
      setter(digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits);
    };
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-primary mb-2">
          <History size={14} />
          <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
            Comparação de estratégias
          </span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">Simulação Histórica</h1>
        <p className="text-muted-foreground mt-1">
          Monte a carteira com BTC, ETH e SOL e compare cada estratégia com a versão dela só em Bitcoin.
        </p>
      </div>

      {/* Controles */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">Aporte mensal</Label>
            <span className="font-mono text-lg font-bold">{fmtMoney(contribution)}</span>
          </div>
          <Slider value={[contribution]} min={10} max={5000} step={10} onValueChange={(v) => setContribution(v[0])} />
        </div>

        {/* Carteira */}
        <div className="space-y-3">
          <div>
            <Label className="text-sm font-semibold">Composição da carteira</Label>
            <p className="text-[11px] text-muted-foreground mt-1">
              Distribua os aportes entre BTC, ETH e SOL. Os percentuais são normalizados para totalizar 100%. A opção “Comparar com a versão só BTC” mostra cada estratégia também com 100% em Bitcoin, sem mudar estes percentuais.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {ASSETS.map((a) => (
              <div key={a} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: ASSET_META[a].color }}>
                    {a} · {ASSET_META[a].label}
                  </span>
                  <span className="font-mono text-muted-foreground">{(weights[a] * 100).toFixed(0)}%</span>
                </div>
                <Slider
                  value={[pesosRaw[a]]}
                  min={0}
                  max={100}
                  step={5}
                  onValueChange={(v) => setPesosRaw((p) => ({ ...p, [a]: v[0] }))}
                  aria-label={`Percentual de ${ASSET_META[a].label}`}
                />
                <div className="text-[11px] text-muted-foreground">
                  Dados desde {fmtDatePt(ASSET_META[a].minDate)} · {fmtMoney(assetBrlAt(toTime(simEnd), a))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">Retirada mensal desejada</Label>
            <span className="font-mono text-lg font-bold">{taxaLabel}% ao mês</span>
          </div>
          <Slider value={[taxaRetirada]} min={0.05} max={2} step={0.05} onValueChange={(v) => setTaxaRetirada(Math.round(v[0] * 100) / 100)} />
          <p className="text-[11px] text-muted-foreground">Percentual do valor final que você pretende retirar por mês em cada estratégia.</p>
        </div>


        {/* Duração / moeda */}
        <div className="flex flex-wrap gap-6">
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Duração da pausa + recompra</Label>
            <div className="flex gap-2">
              {[180, 365, 545].map((d) => (
                <Button key={d} variant={phaseDays === d ? "default" : "outline"} size="sm" onClick={() => setPhaseDays(d)}>
                  {Math.round(d / 30)} meses
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Moeda</Label>
            <div className="flex gap-2">
              {(["BRL", "USD"] as const).map((m) => (
                <Button key={m} variant={moeda === m ? "default" : "outline"} size="sm" onClick={() => setMoeda(m)}>
                  {m === "BRL" ? "R$" : "US$"}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Período */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Período</Label>
          <div className="flex flex-wrap gap-2">
            {PERIODOS_RAPIDOS.map((n) => {
              const ini = `07/${2026 - n}`;
              const ativo = simStartRaw === ini && simEndRaw === FIM_DADOS;
              return (
                <Button
                  key={n}
                  type="button"
                  size="sm"
                  variant={ativo ? "default" : "outline"}
                  onClick={() => {
                    setSimStartRaw(ini);
                    setSimEndRaw(FIM_DADOS);
                  }}
                >
                  {n === 1 ? "Último ano" : `Últimos ${n} anos`}
                </Button>
              );
            })}
          </div>
          <div className="text-xs text-muted-foreground">Ou digite o início e o fim que quiser abaixo.</div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Início</Label>
            <Input value={simStartRaw} onChange={makeMonthHandler(setSimStartRaw)} placeholder="MM/AAAA" maxLength={7} className="font-mono" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Fim</Label>
            <Input value={simEndRaw} onChange={makeMonthHandler(setSimEndRaw)} placeholder="MM/AAAA" maxLength={7} className="font-mono" />
          </div>
        </div>
        <div className="text-xs text-muted-foreground">Dados disponíveis: 01/2009 — 07/2026.</div>

        {/* Valor inicial */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold">Valor que você já tem investido hoje</Label>
          <div className="flex items-center gap-3 flex-wrap">
            <Input
              value={initialRaw}
              onChange={(e) => setInitialRaw(e.target.value.replace(/[^0-9.,]/g, ""))}
              placeholder="0"
              className="w-40 font-mono"
            />
            <span className="text-xs text-muted-foreground">
              entra no início da simulação, distribuído conforme os pesos da carteira
            </span>
          </div>
        </div>
      </div>

      {/* Seleção de estratégias */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Quais estratégias mostrar?</h2>
            <p className="text-xs text-muted-foreground">Marque as que você quer comparar nos cartões, na tabela e no gráfico.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setVisiveis(STRATEGIES.map((s) => s.key))}>
              Mostrar todas
            </Button>
            <Button variant="outline" size="sm" onClick={() => setVisiveis([])}>
              Limpar
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
          {STRATEGIES.map((s) => {
            const on = visiveis.includes(s.key);
            return (
              <label
                key={s.key}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 cursor-pointer transition-colors ${
                  on ? "border-primary/40 bg-primary/5" : "border-border opacity-60 hover:opacity-100"
                }`}
              >
                <Checkbox checked={on} onCheckedChange={() => toggleEstrategia(s.key)} aria-label={s.title} />
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-sm">{s.short}</span>
              </label>
            );
          })}
        </div>

        <label className="flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 cursor-pointer">
          <Checkbox
            checked={mostrarSoBtc}
            onCheckedChange={() => setMostrarSoBtc((v) => !v)}
            aria-label="Comparar com a versão só BTC de cada estratégia"
            className="mt-0.5"
          />
          <span>
            <span className="text-sm font-medium">Comparar com a versão só BTC</span>
            <span className="block text-xs text-muted-foreground">
              Mostra, ao lado de cada estratégia marcada, o resultado com 100% do aporte em Bitcoin — sem mexer na composição que você escolheu.
            </span>
          </span>
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="bg-card border border-dashed border-border rounded-xl p-8 text-center text-sm text-muted-foreground">
          Nenhuma estratégia marcada. Marque pelo menos uma acima para ver os resultados.
        </div>
      ) : (
        <>
          {/* Resumo comparativo */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="p-5 border-b border-border">
              <h2 className="font-semibold text-lg">Resumo — do maior para o menor valor final</h2>
            </div>
            <div className="divide-y divide-border">
              {ranked.map((l, i) => {
                const { s } = l;
                const data = l.data;
                const ganho = data.value - data.invested;
                const rentabTotal = data.invested > 0 ? (ganho / data.invested) * 100 : 0;
                return (
                  <div key={l.id} className="px-5 py-4 space-y-2">
                    {/* Linha 1: nome, valor final e rentabilidade total */}
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs text-muted-foreground w-5 shrink-0">{i + 1}º</span>
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="font-medium truncate">{l.titulo}</span>
                      </div>
                      <div className="flex items-baseline gap-4">
                        <span className="font-mono font-bold text-lg">{fmtMoney(data.value)}</span>
                        <span className={`font-mono text-sm font-semibold ${rentabTotal >= 0 ? "text-success" : "text-destructive"}`}>
                          {rentabTotal >= 0 ? "+" : "−"}
                          {Math.abs(rentabTotal).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
                        </span>
                      </div>
                    </div>
                    {/* Linha 2: detalhes */}
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground pl-7">
                      <span>Aportou <span className="font-mono text-foreground">{fmtMoney(data.invested)}</span></span>
                      <span>Retirada/mês <span className="font-mono text-primary font-semibold">{fmtMoney(retiradaMensal(data.value))}</span> ({taxaLabel}%)</span>
                      <span>Sem reduzir <span className="font-mono text-foreground">{fmtMoney(retiradaSustentavel(data.value, data.xirr))}</span> ({pctMes(data.xirr)})</span>
                      <span>Metade da rentab. <span className="font-mono text-foreground">{fmtMoney(retiradaMeiaRentab(data.value, data.xirr))}</span> ({pctMes(data.xirr === null ? null : data.xirr / 2)})</span>
                      <span>Ao ano <span className="font-mono text-foreground">{data.xirr !== null ? `${(data.xirr * 100).toFixed(1)}%` : "n/d"}</span></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {linhas.map((l) => (
              <ResultCard
                key={l.id}
                rank={ranked.findIndex((r) => r.id === l.id) + 1}
                strategy={{ ...l.s, title: l.titulo, desc: l.soBtc ? `${l.s.desc} Aqui, 100% do aporte vai para BTC.` : l.s.desc }}
                data={l.data}
                fmtMoney={fmtMoney}
                retirada={retiradaMensal(l.data.value)}
                taxaLabel={taxaLabel}
              />
            ))}
          </div>
        </>
      )}

      <p className="text-xs text-muted-foreground leading-relaxed">
        As duas versões vendem 528 dias após o halving e recompram a partir de 525 dias antes do halving seguinte:
        em 12x o caixa é distribuído em 12 parcelas mensais; à vista, todo o caixa é comprado de uma vez.
        As operações acontecem no primeiro dia do mês igual ou posterior à data prevista. Essas estratégias não usam a
        duração selecionada acima. Caixa sem rendimento; taxas e impostos não incluídos.
      </p>

      {/* Diferença */}
      <div
        className={`rounded-xl border p-4 text-sm ${
          diff >= 0
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
            : "bg-destructive/10 border-destructive/30 text-destructive"
        }`}
      >
        Ciclo de halving termina{" "}
        <strong>
          {fmtMoney(Math.abs(diff))} {diff >= 0 ? "acima" : "abaixo"}
        </strong>{" "}
        do DCA simples ({diffPct.toFixed(1)}%).
      </div>

      {worstMax && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-sm text-destructive flex gap-3">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <span>
            Pior caso no período: na pausa do ciclo {worstMax.cycle} (a partir de {fmtDatePt(worstMax.start)}), o preço
            chegou a subir <strong>{worstMax.pct.toFixed(0)}%</strong> acima do preço da venda (pico em{" "}
            {fmtDatePt(worstMax.peakDate)}) — tudo isso fora da mesa.
          </span>
        </div>
      )}

      {/* Gráfico */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1">
          <LineChartIcon size={18} className="text-primary" />
          <h2 className="font-semibold text-lg">Valor da carteira ao longo do tempo</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Área sombreada = fora do mercado (pausa do ciclo de halving)</p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
              <defs>
                {linhas.map((l) => (
                  <linearGradient key={l.id} id={`g-${l.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={l.s.color} stopOpacity={l.soBtc ? 0.12 : 0.28} />
                    <stop offset="100%" stopColor={l.s.color} stopOpacity={0} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid stroke="#1F2D45" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" stroke="#9CA3AF" fontSize={11} interval={11} tickLine={false} axisLine={false} />
              <YAxis
                stroke="#9CA3AF"
                fontSize={11}
                tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                tickLine={false}
                axisLine={false}
                width={54}
              />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #1F2D45", borderRadius: 8 }}
                labelStyle={{ color: "#F9FAFB", fontWeight: 600 }}
                formatter={(v: number, name) => [moeda === "BRL" ? fmtBRL(v) : fmtUSD(v), name as string]}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: "#9CA3AF" }} />
              {result.pauseWindows.map((w, i) => (
                <ReferenceArea
                  key={`p${i}`}
                  x1={fmtDatePt(w.start)}
                  x2={fmtDatePt(w.end)}
                  fill="#F59E0B"
                  fillOpacity={0.07}
                  strokeOpacity={0}
                />
              ))}
              {linhas.map((l) => (
                <Area
                  key={l.id}
                  type="monotone"
                  dataKey={l.dataKey}
                  name={l.titulo}
                  stroke={l.s.color}
                  fill={`url(#g-${l.id})`}
                  strokeWidth={l.soBtc ? 1.5 : 2}
                  strokeDasharray={l.dash}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sensibilidade */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-5 border-b border-border">
          <h2 className="font-semibold text-lg">Sensibilidade — e se a pausa/recompra durasse outro tempo?</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card-alt">
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Duração (pausa + recompra)</th>
                <th className="px-3 py-3 font-medium">Valor final (ciclo)</th>
                <th className="px-3 py-3 font-medium">CAGR aprox.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sensitivity.map((s) => (
                <tr key={s.days} className={s.days === phaseDays ? "bg-primary/5" : ""}>
                  <td className="px-5 py-3">
                    {s.months} meses cada {s.days === phaseDays && "(selecionado)"}
                  </td>
                  <td className="px-3 py-3 font-mono">{fmtMoney(s.value)}</td>
                  <td className="px-3 py-3">{(s.cagr * 100).toFixed(1)}% a.a.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Preços mensais interpolados a partir de marcos históricos amplamente divulgados (BTC, ETH, SOL e câmbio
        USD/BRL) — aproximação educacional, não cotações diárias de uma única fonte. A estratégia "vende no topo"
        usa topos já conhecidos, então serve apenas de teto teórico. Não é recomendação de investimento.
      </p>
    </div>
  );
}

function holdingsLabel(h: Holdings) {
  const parts = ASSETS.filter((a: Ativo) => h[a] > 0).map((a) => `${fmtQty(h[a])} ${a}`);
  return parts.length ? parts.join(" · ") : "sem posição";
}

function Row({ label, children, hint, stack }: { label: string; children: React.ReactNode; hint?: string; stack?: boolean }) {
  return (
    <div className={stack ? "py-1.5 space-y-0.5" : "flex items-baseline justify-between gap-3 py-1.5"}>
      <dt className="text-muted-foreground">
        {label}
        {hint && <span className="block text-[11px] opacity-70">{hint}</span>}
      </dt>
      <dd className={`font-mono text-foreground ${stack ? "" : "text-right"}`}>{children}</dd>
    </div>
  );
}

function ResultCard({
  rank,
  strategy,
  data,
  fmtMoney,
  retirada,
  taxaLabel,
}: {
  retirada: number;
  taxaLabel: string;
  rank: number;
  strategy: Estrategia;
  data: ResultadoFinal;
  fmtMoney: (v: number) => string;
}) {
  const ganho = data.value - data.invested;
  const pct = data.invested > 0 ? (ganho / data.invested) * 100 : 0;
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col">
      <div className="h-1" style={{ backgroundColor: strategy.color }} />
      <div className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold leading-tight" style={{ color: strategy.color }}>
              {strategy.title}
            </h3>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{strategy.desc}</p>
          </div>
          <span className="shrink-0 text-xs font-mono px-2 py-0.5 rounded-full border border-border text-muted-foreground">
            {rank}º
          </span>
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Valor final</div>
          <div className="font-mono text-2xl font-bold">{fmtMoney(data.value)}</div>
        </div>

        <div className="rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Retirada mensal</div>
            <div className="text-[11px] text-muted-foreground">{taxaLabel}% do valor final por mês</div>
          </div>
          <div className="font-mono text-lg font-bold text-primary">{fmtMoney(retirada)}<Pct v={`${taxaLabel}%`} /></div>
        </div>

        <div className="rounded-lg border border-border bg-card-alt px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Retirada sem reduzir o patrimônio</div>
            <div className="text-[11px] text-muted-foreground">
              Só o rendimento do mês, se a rentabilidade de {data.xirr !== null ? `${(data.xirr * 100).toFixed(1)}%` : "n/d"} a.a. continuar
            </div>
          </div>
          <div className="font-mono text-lg font-bold">{fmtMoney(retiradaSustentavel(data.value, data.xirr))}<Pct v={pctMes(data.xirr)} /></div>
        </div>

        <div className="rounded-lg border border-border bg-card-alt px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold">Retirada com metade da rentabilidade</div>
            <div className="text-[11px] text-muted-foreground">
              Usa {data.xirr !== null ? `${((data.xirr / 2) * 100).toFixed(1)}%` : "n/d"} a.a., com margem de segurança
            </div>
          </div>
          <div className="font-mono text-lg font-bold">{fmtMoney(retiradaMeiaRentab(data.value, data.xirr))}<Pct v={pctMes(data.xirr === null ? null : data.xirr / 2)} /></div>
        </div>

        <dl className="text-sm divide-y divide-border">
          <Row label="Você aportou">{fmtMoney(data.invested)}</Row>
          <Row label="Rentabilidade total" hint="quanto o valor final supera o total aportado">
            <span className={pct >= 0 ? "text-success" : "text-destructive"}>
              {pct >= 0 ? "+" : "−"}
              {Math.abs(pct).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%
            </span>
          </Row>
          <Row label="Ganho">
            <span className={ganho >= 0 ? "text-success" : "text-destructive"}>
              {ganho >= 0 ? "+" : "−"}
              {fmtMoney(Math.abs(ganho))} ({pct >= 0 ? "+" : ""}
              {pct.toFixed(0)}%)
            </span>
          </Row>
          <Row label="Rentabilidade ao ano" hint="considera quando cada aporte entrou">
            {data.xirr !== null ? `${(data.xirr * 100).toFixed(1)}%` : "n/d"}
          </Row>
          {data.phase && <Row label="No fim do período">{PHASE_LABEL[data.phase]}</Row>}
          <Row label="Você termina com" stack>
            <span className="break-words">
              {[
                ASSETS.some((a) => data.holdings[a] > 0) ? holdingsLabel(data.holdings) : "",
                data.cash > 0.01 ? `${fmtMoney(data.cash)} em caixa` : "",
              ]
                .filter(Boolean)
                .join(" + ") || "sem posição"}
            </span>
          </Row>
          {data.maxDrawdown !== undefined && (
            <Row label="Maior queda em um mês">
              <span className="text-destructive">{(data.maxDrawdown * 100).toFixed(1)}%</span>
            </Row>
          )}
        </dl>
      </div>
    </div>
  );
}
