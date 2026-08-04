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
import { fmtBRL, fmtBTC } from "@/lib/format";
import {
  buildCycles,
  runSimulation,
  fmtDatePt,
  parseMonthYear,
  clampToRange,
  HALVING_DATA_MIN,
  HALVING_DATA_MAX,
  btcBrlAt,
  toTime,
} from "@/lib/estrategia-ciclo";

export const Route = createFileRoute("/simulacao-historica")({
  head: () => ({
    meta: [
      { title: "Simulação Histórica — CryptoDAO Familiar" },
      { name: "description", content: "Compare DCA simples, ciclo de halving e venda definitiva sobre dados históricos do Bitcoin." },
    ],
  }),
  component: SimulacaoHistoricaPage,
});

const C = {
  tealLine: "#10B981",
  violetLine: "#8B5CF6",
  cLine: "#F59E0B",
};

function fmtAbrev(v: number) {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(1).replace(".", ",")}M`;
  if (abs >= 1_000) return `R$ ${(v / 1_000).toFixed(0)}K`;
  return `R$ ${v.toFixed(0)}`;
}

function SimulacaoHistoricaPage() {
  const [contribution, setContribution] = useState(1000);
  const [simStartRaw, setSimStartRaw] = useState("01/2009");
  const [simEndRaw, setSimEndRaw] = useState("07/2026");
  const [btcInicialRaw, setBtcInicialRaw] = useState("0");
  const [phaseDays, setPhaseDays] = useState(365);

  const simStartParsed = parseMonthYear(simStartRaw);
  const simEndParsed = parseMonthYear(simEndRaw);
  const simStart = simStartParsed ? clampToRange(simStartParsed) : HALVING_DATA_MIN;
  const simEndClamped = simEndParsed ? clampToRange(simEndParsed) : HALVING_DATA_MAX;
  const simEnd = simEndClamped < simStart ? simStart : simEndClamped;
  const btcInicial = Math.max(0, Number(btcInicialRaw.replace(",", ".")) || 0);

  const cycles = useMemo(() => buildCycles(phaseDays, phaseDays), [phaseDays]);
  const result = useMemo(
    () => runSimulation(contribution, simStart, simEnd, btcInicial, cycles),
    [contribution, simStart, simEnd, btcInicial, cycles],
  );

  const diff = result.cycloFinal.value - result.simpleFinal.value;
  const diffPct = result.simpleFinal.value > 0 ? (diff / result.simpleFinal.value) * 100 : 0;
  const worstMax = result.worstCases.length
    ? result.worstCases.reduce((a, b) => (b && a ? (b.pct > a.pct ? b : a) : b || a), null as { cycle: number; start: string; peakDate: string; pct: number } | null)
    : null;

  const sensitivity = useMemo(() => {
    return [180, 365, 545].map((d) => {
      const c = buildCycles(d, d);
      const r = runSimulation(contribution, simStart, simEnd, btcInicial, c);
      return { days: d, months: Math.round(d / 30), value: r.cycloFinal.value, cagr: r.cycloFinal.cagr };
    });
  }, [contribution, simStart, simEnd, btcInicial]);

  function makeMonthHandler(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      let digits = e.target.value.replace(/\D/g, "").slice(0, 6);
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
          Compare o mesmo aporte mensal em BTC entre DCA simples, ciclo de halving e venda definitiva.
        </p>
      </div>

      {/* Controles */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-5">
        {/* Aporte mensal */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-semibold">Aporte mensal</Label>
            <span className="font-mono text-lg font-bold">{fmtBRL(contribution)}</span>
          </div>
          <Slider
            value={[contribution]}
            min={100}
            max={5000}
            step={100}
            onValueChange={(v) => setContribution(v[0])}
          />
        </div>

        {/* Duração da pausa/recompra */}
        <div className="space-y-3">
          <Label className="text-sm font-semibold">Duração da pausa + recompra</Label>
          <div className="flex gap-2">
            {[180, 365, 545].map((d) => (
              <Button
                key={d}
                variant={phaseDays === d ? "default" : "outline"}
                size="sm"
                onClick={() => setPhaseDays(d)}
              >
                {Math.round(d / 30)} meses
              </Button>
            ))}
          </div>
        </div>

        {/* Período */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Início</Label>
            <Input
              value={simStartRaw}
              onChange={makeMonthHandler(setSimStartRaw)}
              placeholder="MM/AAAA"
              maxLength={7}
              className="font-mono"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Fim</Label>
            <Input
              value={simEndRaw}
              onChange={makeMonthHandler(setSimEndRaw)}
              placeholder="MM/AAAA"
              maxLength={7}
              className="font-mono"
            />
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          Dados disponíveis: 01/2009 — 07/2026
        </div>

        {/* BTC inicial */}
        <div className="space-y-2">
          <Label className="text-sm font-semibold">BTC que você já possui hoje</Label>
          <div className="flex items-center gap-3 flex-wrap">
            <Input
              value={btcInicialRaw}
              onChange={(e) => setBtcInicialRaw(e.target.value.replace(/[^0-9.,]/g, ""))}
              placeholder="0,000000"
              className="w-40 font-mono"
            />
            <span className="text-xs text-muted-foreground">
              entra na simulação a partir do início, valorizado a {fmtBRL(btcBrlAt(toTime(simStart)))}/BTC
            </span>
          </div>
        </div>
      </div>

      {/* Cards de resultado */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ResultCard
          title="DCA simples"
          subtitle="Compra todo mês, nunca vende"
          color={C.tealLine}
          invested={result.simpleFinal.invested}
          value={result.simpleFinal.value}
          btc={result.simpleFinal.btc}
          cagr={result.simpleFinal.cagr}
          xirrVal={result.simpleFinal.xirr}
        />
        <ResultCard
          title="Ciclo de halving"
          subtitle={`Hoje: ${{
            buy: "comprando normalmente",
            pause: "em pausa (caixa)",
            buyback: "recomprando",
            sell: "venda",
          }[result.cycloFinal.phase || "buy"]}`}
          color={C.violetLine}
          invested={result.cycloFinal.invested}
          value={result.cycloFinal.value}
          btc={result.cycloFinal.btc}
          cash={result.cycloFinal.cash}
          cagr={result.cycloFinal.cagr}
          xirrVal={result.cycloFinal.xirr}
        />
        <ResultCard
          title="Vende e nunca recompra"
          subtitle={result.cFinal.sold ? "Já vendeu, resto em caixa" : "Ainda não vendeu"}
          color={C.cLine}
          invested={result.cFinal.invested}
          value={result.cFinal.value}
          btc={result.cFinal.btc}
          cash={result.cFinal.cash}
          cagr={result.cFinal.cagr}
          xirrVal={result.cFinal.xirr}
        />
      </div>

      {/* Diferença */}
      <div
        className={`rounded-xl border p-4 text-sm ${
          diff >= 0
            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
            : "bg-destructive/10 border-destructive/30 text-destructive"
        }`}
      >
        {diff >= 0 ? (
          <>
            Ciclo de halving termina <strong>{fmtBRL(Math.abs(diff))} acima</strong> do DCA simples ({diffPct.toFixed(1)}%).
          </>
        ) : (
          <>
            Ciclo de halving termina <strong>{fmtBRL(Math.abs(diff))} abaixo</strong> do DCA simples ({diffPct.toFixed(1)}%).
          </>
        )}
      </div>

      {result.cycloFinal.cash > 0 && (
        <div className="bg-card border border-border rounded-xl p-4 text-sm text-muted-foreground">
          A estratégia de ciclo termina com <strong className="text-foreground">{fmtBRL(result.cycloFinal.cash)}</strong> em caixa.
        </div>
      )}

      {worstMax && (
        <div className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 text-sm text-destructive flex gap-3">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <span>
            Pior caso no período: na pausa do ciclo {worstMax.cycle} (a partir de {fmtDatePt(worstMax.start)}), o preço chegou a subir{" "}
            <strong>{worstMax.pct.toFixed(0)}%</strong> acima do preço da venda (pico em {fmtDatePt(worstMax.peakDate)}) — tudo isso fora da mesa, sem BTC.
          </span>
        </div>
      )}

      {/* Gráfico */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <LineChartIcon size={18} className="text-primary" />
          <h2 className="font-semibold text-lg">Valor da carteira ao longo do tempo</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Área sombreada = fora do BTC (pausa)</p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={result.series} margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="gSimple" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.tealLine} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={C.tealLine} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gCyclo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.violetLine} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={C.violetLine} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.cLine} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={C.cLine} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1F2D45" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" stroke="#9CA3AF" fontSize={11} interval={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={11} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tickLine={false} axisLine={false} width={50} />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #1F2D45", borderRadius: 8 }}
                labelStyle={{ color: "#F9FAFB", fontWeight: 600 }}
                formatter={(v: number) => [fmtBRL(v), ""]}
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
              <Area type="monotone" dataKey="simpleValue" name="DCA simples" stroke={C.tealLine} fill="url(#gSimple)" strokeWidth={2} />
              <Area type="monotone" dataKey="cycloValue" name="Ciclo de halving" stroke={C.violetLine} fill="url(#gCyclo)" strokeWidth={2} />
              <Area type="monotone" dataKey="cValue" name="Vende e nunca recompra" stroke={C.cLine} fill="url(#gC)" strokeWidth={1.5} strokeDasharray="4 3" />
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
                  <td className="px-3 py-3 font-mono">{fmtBRL(s.value)}</td>
                  <td className="px-3 py-3">{(s.cagr * 100).toFixed(1)}% a.a.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Preços mensais interpolados a partir de marcos históricos amplamente divulgados — aproximação educacional,
        não cotações diárias de uma única fonte. CAGR aprox. usa (valor final / total aportado); XIRR calcula a taxa
        real sobre cada fluxo mensal. Não é recomendação de investimento.
      </p>
    </div>
  );
}

function ResultCard({
  title,
  subtitle,
  color,
  invested,
  value,
  btc,
  cash,
  cagr,
  xirrVal,
}: {
  title: string;
  subtitle: string;
  color: string;
  invested: number;
  value: number;
  btc: number;
  cash?: number;
  cagr: number;
  xirrVal: number | null;
}) {
  const pct = invested > 0 ? ((value - invested) / invested) * 100 : 0;
  return (
    <div className="bg-card border border-border rounded-xl p-5">
      <div className="text-xs font-bold uppercase tracking-wide" style={{ color }}>{title}</div>
      <div className="text-xs text-muted-foreground mb-3">{subtitle}</div>
      <div className="font-mono text-xl font-bold">{fmtBRL(value)}</div>
      <div className={`text-xs mt-1 ${pct >= 0 ? "text-emerald-400" : "text-destructive"}`}>
        {pct >= 0 ? "+" : ""}{pct.toFixed(1)}% sobre {fmtBRL(invested)}
      </div>
      <div className="text-xs text-muted-foreground mt-3 space-y-1">
        <div>CAGR aprox.: <span className="font-mono text-foreground">{(cagr * 100).toFixed(1)}% a.a.</span></div>
        <div>XIRR: <span className="font-mono text-foreground">{xirrVal !== null ? `${(xirrVal * 100).toFixed(1)}% a.a.` : "n/d"}</span></div>
        <div>{fmtBTC(btc)} BTC{cash ? ` · ${fmtBRL(cash)} em caixa` : ""}</div>
      </div>
    </div>
  );
}
