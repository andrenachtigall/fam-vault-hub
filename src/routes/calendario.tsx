import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { CalendarClock, Download, TrendingUp, PauseCircle, RefreshCw, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  buildCycles,
  build75WeekCycles,
  getStatus,
  phaseProgress,
  buildIcs,
  fmtSlash,
  fmtPt,
  HALVING_TODAY,
  parseSlash,
  prevTransition,
  nextTransition,
  type Fase,
} from "@/lib/estrategia-ciclo";

type Modo = 6 | 12 | 18 | "weeks75" | "weeks75Lump";

const MODOS: Array<{ id: Modo; label: string; days: number; hint: string }> = [
  {
    id: 6,
    label: "Ciclo de 6 meses",
    days: 183,
    hint: "Pausa de 6 meses após a venda e recompra distribuída nos 6 meses seguintes — ciclo curto, volta rápido ao mercado.",
  },
  {
    id: 12,
    label: "Ciclo de 12 meses",
    days: 365,
    hint: "Pausa de 12 meses após a venda e recompra distribuída nos 12 meses seguintes — configuração padrão da estratégia.",
  },
  {
    id: 18,
    label: "Ciclo de 18 meses",
    days: 548,
    hint: "Pausa de 18 meses após a venda e recompra distribuída nos 18 meses seguintes — ciclo longo, mais tempo fora do mercado.",
  },
  {
    id: "weeks75", label: "75 semanas · recompra em 12x", days: 525,
    hint: "Venda 528 dias após o halving. Acumule aportes em caixa e, a partir de 525 dias antes do halving seguinte, recompre em 12 parcelas mensais.",
  },
  {
    id: "weeks75Lump", label: "75 semanas · recompra à vista", days: 525,
    hint: "Venda 528 dias após o halving. Acumule aportes em caixa e recompre todo o caixa de uma vez 525 dias antes do halving seguinte.",
  },
];


export const Route = createFileRoute("/calendario")({
  head: () => ({
    meta: [
      { title: "O que fazer / Calendário — CryptoDAO Familiar" },
      { name: "description", content: "Calendário de ações da estratégia de ciclo de halving do Bitcoin para a DAO familiar." },
      { property: "og:title", content: "Calendário de ciclos — CryptoDAO Familiar" },
      { property: "og:description", content: "Datas de venda, pausa e recompra para ciclos de 6, 12, 18 meses e regra das 75 semanas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalendarioPage,
});

const PHASE_META: Record<
  Fase,
  { label: string; color: string; bg: string; icon: React.ComponentType<{ className?: string; size?: number; color?: string }> }
> = {
  sell: { label: "Venda", color: "#D85A30", bg: "#FAECE7", icon: ArrowRightLeft },
  buy: { label: "Compra normal", color: "#10B981", bg: "#064E3B", icon: TrendingUp },
  pause: { label: "Pausa", color: "#F59E0B", bg: "#451A03", icon: PauseCircle },
  buyback: { label: "Recompra", color: "#3B82F6", bg: "#1E3A8A", icon: RefreshCw },
};

function CalendarioPage() {
  const [rawDate, setRawDate] = useState(fmtSlash(HALVING_TODAY));
  const [dateInput, setDateInput] = useState(HALVING_TODAY);
  const [modo, setModo] = useState<Modo>(12);
  const modoAtual = MODOS.find((m) => m.id === modo) ?? MODOS[1];
  const cycles = useMemo(
    () => modo === "weeks75" ? build75WeekCycles("installments")
      : modo === "weeks75Lump" ? build75WeekCycles("lump")
      : buildCycles(modoAtual.days, modoAtual.days),
    [modo, modoAtual.days],
  );
  const status = useMemo(() => getStatus(dateInput, cycles), [dateInput, cycles]);

  const meta = PHASE_META[status.phase];
  const Icon = meta.icon;
  const progress = phaseProgress(status, dateInput);

  function handleDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    let digits = e.target.value.replace(/\D/g, "").slice(0, 8);
    let formatted = digits.length > 4
      ? digits.slice(0, 2) + "/" + digits.slice(2, 4) + "/" + digits.slice(4)
      : digits.length > 2
        ? digits.slice(0, 2) + "/" + digits.slice(2)
        : digits;
    setRawDate(formatted);
    const iso = parseSlash(formatted);
    if (iso) setDateInput(iso);
  }

  const daysLeft = status.until ? Math.max(0, daysBetween(dateInput, status.until)) : null;
  const icsHref = "data:text/calendar;charset=utf-8," + encodeURIComponent(buildIcs(cycles));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-primary mb-2">
          <CalendarClock size={14} />
          <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
            {modoAtual.label}
          </span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">O que fazer / Calendário</h1>
        <p className="text-muted-foreground mt-1">
          Saiba exatamente qual ação a DAO deve tomar hoje conforme a estratégia de ciclo escolhida.
        </p>
      </div>

      {/* Seletor de ciclo */}
      <div className="bg-card border border-border rounded-xl p-5 space-y-3">
        <Label className="text-sm font-semibold">Estratégia e duração do ciclo</Label>
        <div className="flex flex-wrap gap-2">
          {MODOS.map((m) => (
            <Button
              key={m.id}
              variant={modo === m.id ? "default" : "outline"}
              size="sm"
              onClick={() => setModo(m.id)}
            >
              {m.label}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {modoAtual.hint}
        </p>
      </div>


      {/* Seletor de data */}
      <div className="bg-card border border-border rounded-xl p-5 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarClock size={16} />
          <Label className="text-sm font-medium">Ver status em:</Label>
        </div>
        <Input
          value={rawDate}
          onChange={handleDateChange}
          placeholder="DD/MM/AAAA"
          maxLength={10}
          className="w-40 font-mono"
        />
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!prevTransition(dateInput, cycles)}
            onClick={() => {
              const p = prevTransition(dateInput, cycles);
              if (p) { setDateInput(p); setRawDate(fmtSlash(p)); }
            }}
          >
            ← Fase anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!nextTransition(dateInput, cycles)}
            onClick={() => {
              const n = nextTransition(dateInput, cycles);
              if (n) { setDateInput(n); setRawDate(fmtSlash(n)); }
            }}
          >
            Próxima fase →
          </Button>
        </div>
        {dateInput !== HALVING_TODAY && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDateInput(HALVING_TODAY);
              setRawDate(fmtSlash(HALVING_TODAY));
            }}
          >
            Voltar para hoje
          </Button>
        )}
        <a
          href={icsHref}
          download={`cryptodao-ciclo-${modo}.ics`}
          className="ml-auto inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <Download size={16} />
          Exportar agenda (.ics)
        </a>
      </div>

      {/* Card de status */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center gap-4 mb-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: meta.bg }}
          >
            <Icon size={24} color={meta.color} />
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-wide" style={{ color: meta.color }}>
              {meta.label}
            </div>
            <h2 className="text-xl font-bold">{status.title}</h2>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">{status.desc}</p>

        {progress !== null && status.start && status.until && (
          <div className="space-y-2 mb-4">
            <div className="h-2 bg-card-alt rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${(progress * 100).toFixed(1)}%`, background: meta.color }}
              />
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{fmtSlash(status.start)}</span>
              <span>{(progress * 100).toFixed(0)}% da fase</span>
              <span>{fmtSlash(status.until)}</span>
            </div>
          </div>
        )}

        {status.until && (
          <div className="text-sm text-muted-foreground border-t border-border pt-4">
            Próxima mudança em <span className="font-semibold text-foreground">{fmtPt(status.until)}</span>
            {daysLeft !== null && <> · daqui a {daysLeft} dias</>}
          </div>
        )}
      </div>

      {/* Tabela de ciclos */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-5 border-b border-border">
          <h2 className="font-semibold text-lg">Todas as datas, ciclo a ciclo</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Halvings de 2012, 2016, 2020 e 2024 são datas reais; os seguintes são projeções de +4 anos.
            {typeof modo === "number" ? ` Pausa e recompra de ${modo} meses cada.`
              : " Venda 528 dias após o halving; recompra a partir de 525 dias antes do halving seguinte."}
          </p>

        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card-alt">
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Ciclo</th>
                <th className="px-3 py-3 font-medium">Halving</th>
                <th className="px-3 py-3 font-medium">Vende tudo</th>
                <th className="px-3 py-3 font-medium">Fim da pausa</th>
                <th className="px-3 py-3 font-medium">{modo === "weeks75Lump" ? "Recompra à vista" : "Fim da recompra"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cycles.map((c) => {
                const isCurrent = status.cycle && status.cycle.n === c.n;
                const isPast = c.buybackEnd < dateInput;
                return (
                  <tr
                    key={c.n}
                    className={`
                      ${isCurrent ? "bg-primary/5" : ""}
                      ${isPast ? "opacity-45" : ""}
                    `}
                  >
                    <td className="px-5 py-3 font-mono">{c.n}</td>
                    <td className="px-3 py-3">{c.halving ? fmtSlash(c.halving) : "—"}</td>
                    <td className="px-3 py-3">{fmtSlash(c.trigger)}</td>
                    <td className="px-3 py-3">{fmtSlash(c.pauseEnd)}</td>
                    <td className="px-3 py-3">{fmtSlash(c.buybackEnd)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        Não é recomendação de investimento. A estratégia de ciclo de halving é uma simulação educacional
        baseada em padrões históricos do Bitcoin. O app pode ser integrado a uma API real de preços no futuro.
      </p>
    </div>
  );
}

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}
