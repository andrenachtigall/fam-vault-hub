import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Calculator as CalcIcon,
  Check,
  X,
  Sparkles,
  Share2,
  Copy,
  ChevronDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { fmtBRL, fmtBTC } from "@/lib/format";
import { APORTE_INICIAL, APORTE_MINIMO, APORTE_PASSO, limitarAporte } from "@/lib/calculadora-aporte";
import { retiradaSustentavel, retiradaMeiaRentab, taxaMensalEquivalente } from "@/lib/retirada";
import { compararMarcos, formatarPrazo } from "@/lib/calculadora-marcos";
import { calcularProjecao } from "@/lib/calculadora-projecao";

export const Route = createFileRoute("/calculadora")({
  head: () => ({
    meta: [
      { title: "Calculadora — CryptoDAO Familiar" },
      {
        name: "description",
        content:
          "Calculadora de independência financeira em Bitcoin via DCA. Simule cenários de retorno e descubra quanto aportar.",
      },
      { property: "og:title", content: "Calculadora — CryptoDAO Familiar" },
      { property: "og:description", content: "Simule aportes mensais em Bitcoin e planeje sua independência financeira." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalculadoraPage,
});

// ----- Tipos & cenários -----
type CenarioId = "conservador" | "moderado" | "historico" | "otimista" | "bull" | "custom";

const CENARIOS: Array<{
  id: CenarioId;
  label: string;
  badge: string;
  retorno: number;
  cor: string;
  star?: boolean;
}> = [
  { id: "conservador", label: "Conservador", badge: "30% a.a.", retorno: 0.3, cor: "#3B82F6" },
  { id: "moderado", label: "Moderado", badge: "50% a.a.", retorno: 0.5, cor: "#06B6D4" },
  { id: "historico", label: "Histórico ★", badge: "60% a.a.", retorno: 0.6, cor: "#F7931A", star: true },
  { id: "otimista", label: "Otimista", badge: "80% a.a.", retorno: 0.8, cor: "#10B981" },
  { id: "bull", label: "Bull Market", badge: "120% a.a.", retorno: 1.2, cor: "#8B5CF6" },
  { id: "custom", label: "Personalizado", badge: "Customizar", retorno: 0.4, cor: "#94A3B8" },
];

// ----- Helpers -----
const PRECO_BTC_DEFAULT = 352_000;

function aporteMinimoParaMeta(
  metaBRL: number,
  anos: number,
  precoBTCAtual: number,
  retornoAnual: number,
) {
  const meses = anos * 12;
  const rm = Math.pow(1 + retornoAnual, 1 / 12) - 1;
  // FV de uma série uniforme: FV = P * ((1+r)^n - 1) / r
  if (rm === 0) return metaBRL / meses;
  const fator = (Math.pow(1 + rm, meses) - 1) / rm;
  return metaBRL / fator;
}

function fmtAbrev(v: number) {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(1).replace(".", ",")}M`;
  if (abs >= 1_000) return `R$ ${(v / 1_000).toFixed(0)}K`;
  return `R$ ${v.toFixed(0)}`;
}

function fmtBRLp(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

function parseBRLInput(s: string) {
  const n = Number(s.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

// ----- Página -----
function CalculadoraPage() {
  const navigate = useNavigate();
  const [meta, setMeta] = useState(1_000_000);
  const [aporte, setAporte] = useState(APORTE_INICIAL);
  const [pararAportes, setPararAportes] = useState(false);
  const [limitePatrimonio, setLimitePatrimonio] = useState(100_000);
  const limiteAportes = pararAportes ? limitePatrimonio : undefined;
  const [anos, setAnos] = useState(10);
  const [precoBTC, setPrecoBTC] = useState(PRECO_BTC_DEFAULT);
  const [precoLoading, setPrecoLoading] = useState(false);
  const [precoFonte, setPrecoFonte] = useState<"manual" | "api">("manual");
  const [precoAtualizadoEm, setPrecoAtualizadoEm] = useState<Date | null>(null);

  const buscarPrecoAtual = async () => {
    setPrecoLoading(true);
    try {
      // CoinGecko public API — no key required, CORS-enabled
      const res = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=brl",
      );
      if (!res.ok) throw new Error("Falha na resposta");
      const json = await res.json();
      const valor = json?.bitcoin?.brl;
      if (typeof valor !== "number") throw new Error("Resposta inválida");
      setPrecoBTC(Math.round(valor));
      setPrecoFonte("api");
      setPrecoAtualizadoEm(new Date());
      toast.success(`Preço do BTC atualizado: ${fmtBRL(Math.round(valor))}`);
    } catch (e) {
      toast.error("Não foi possível buscar o preço atual. Tente novamente.");
    } finally {
      setPrecoLoading(false);
    }
  };

  const [agora, setAgora] = useState<Date>(new Date());

  useEffect(() => {
    buscarPrecoAtual();
    const refreshId = setInterval(buscarPrecoAtual, 10 * 60 * 1000); // 10 min
    const tickId = setInterval(() => setAgora(new Date()), 1000);
    return () => {
      clearInterval(refreshId);
      clearInterval(tickId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const segundosRestantes = precoAtualizadoEm
    ? Math.max(0, 600 - Math.floor((agora.getTime() - precoAtualizadoEm.getTime()) / 1000))
    : 600;
  const minRest = Math.floor(segundosRestantes / 60);
  const secRest = segundosRestantes % 60;
  const countdownLabel = `${minRest}:${secRest.toString().padStart(2, "0")}`;
  const [cenarioId, setCenarioId] = useState<CenarioId>("historico");
  const [customRetorno, setCustomRetorno] = useState(40);
  const [modoGrafico, setModoGrafico] = useState<"mensal" | "anual">("anual");
  const [shareOpen, setShareOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [taxaRetirada, setTaxaRetirada] = useState(0.3);

  const cenarioAtual = CENARIOS.find((c) => c.id === cenarioId) ?? CENARIOS[2];
  const retornoAnual =
    cenarioId === "custom" ? customRetorno / 100 : cenarioAtual.retorno;

  const projecao = useMemo(
    () => calcularProjecao(aporte, anos, precoBTC, retornoAnual, limiteAportes),
    [aporte, anos, precoBTC, retornoAnual, limiteAportes],
  );

  const resultadoFinal = projecao[projecao.length - 1];
  const metaIndex = projecao.findIndex((p) => p.patrimonioEstimado >= meta);
  const metaAtingidaNoMes = metaIndex >= 0 ? metaIndex + 1 : -1;
  const multiplicador =
    resultadoFinal.totalAportado > 0
      ? resultadoFinal.patrimonioEstimado / resultadoFinal.totalAportado
      : 0;
  const sats = Math.round((aporte / precoBTC) * 100_000_000);

  const dadosGrafico = useMemo(() => {
    if (modoGrafico === "anual") return projecao.filter((p) => p.mes % 12 === 0);
    return projecao;
  }, [projecao, modoGrafico]);

  const cenariosTabela = useMemo(() => {
    return CENARIOS.filter((c) => c.id !== "custom").map((c) => {
      const proj = calcularProjecao(aporte, anos, precoBTC, c.retorno, limiteAportes);
      const last = proj[proj.length - 1];
      const idx = proj.findIndex((p) => p.patrimonioEstimado >= meta);
      return {
        ...c,
        patrimonio: last.patrimonioEstimado,
        btc: last.btcAcumulado,
        atingiu: idx >= 0,
        mesMeta: idx >= 0 ? idx + 1 : -1,
      };
    });
  }, [aporte, anos, precoBTC, meta, limiteAportes]);

  const aporteSugerido = useMemo(
    () => aporteMinimoParaMeta(meta, anos, precoBTC, retornoAnual),
    [meta, anos, precoBTC, retornoAnual],
  );

  const aportouOK = resultadoFinal.patrimonioEstimado >= meta;
  const marcos = useMemo(() => compararMarcos(aporte, retornoAnual, limiteAportes), [aporte, retornoAnual, limiteAportes]);

  return (
    <div className="p-4 lg:p-8 pb-24 lg:pb-12 max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-primary mb-2">
          <CalcIcon size={14} />
          <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20">
            Baseado em retornos históricos do Bitcoin
          </span>
        </div>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
          Calculadora de Independência Financeira em BTC
        </h1>
        <p className="text-muted-foreground mt-1">
          Descubra quanto aportar mensalmente para atingir sua meta em Bitcoin
        </p>
      </div>

      <div className="grid lg:grid-cols-[420px_minmax(0,1fr)] gap-6">
        {/* INPUTS */}
        <div className="space-y-4">
          {/* Meta */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <Label className="text-sm font-semibold">Qual é a sua meta?</Label>
            <Input
              value={fmtBRLp(meta)}
              onChange={(e) => setMeta(Math.max(100_000, Math.min(10_000_000, parseBRLInput(e.target.value) || 0)))}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  const delta = e.key === "ArrowUp" ? 100_000 : -100_000;
                  setMeta((v) => Math.max(100_000, Math.min(10_000_000, v + delta)));
                }
              }}
              className="font-mono text-lg"
            />
            <Slider
              value={[meta]}
              min={100_000}
              max={10_000_000}
              step={50_000}
              onValueChange={(v) => setMeta(v[0])}
            />
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>R$ 100K</span>
              <span>R$ 10M</span>
            </div>
          </div>

          {/* Aporte */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <Label className="text-sm font-semibold">Quanto você pode aportar por mês?</Label>
            <Input
              aria-label="Aporte mensal"
              value={fmtBRLp(aporte)}
              onChange={(e) => setAporte(limitarAporte(parseBRLInput(e.target.value) || 0))}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  const delta = e.key === "ArrowUp" ? APORTE_PASSO : -APORTE_PASSO;
                  setAporte((v) => limitarAporte(v + delta));
                }
              }}
              className="font-mono text-lg"
            />
            <Slider
              value={[aporte]}
              min={APORTE_MINIMO}
              max={10_000}
              step={APORTE_PASSO}
              onValueChange={(v) => setAporte(v[0])}
            />
            <div className="text-xs text-muted-foreground">
              ≈ <span className="font-mono text-foreground">{sats.toLocaleString("pt-BR")}</span> sats por mês ao preço atual
            </div>
            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="parar-aportes" className="text-sm">Parar aportes ao atingir um patrimônio</Label>
                <Switch id="parar-aportes" checked={pararAportes} onCheckedChange={setPararAportes} />
              </div>
              {pararAportes && (
                <>
                  <Label htmlFor="limite-patrimonio" className="text-xs text-muted-foreground">Patrimônio para encerrar os aportes (R$)</Label>
                  <Input
                    id="limite-patrimonio"
                    inputMode="numeric"
                    value={limitePatrimonio}
                    onChange={(e) => setLimitePatrimonio(Math.max(1, parseBRLInput(e.target.value)))}
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground">Último aporte no mês que atingir {fmtBRL(limitePatrimonio)}. Depois, apenas o rendimento do saldo, sem novos aportes.</p>
                </>
              )}
            </div>
          </div>

          {/* Período */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <Label className="text-sm font-semibold">Por quantos anos?</Label>
            <div className="flex items-end gap-3">
              <span className="font-mono text-4xl font-bold text-primary">{anos}</span>
              <span className="text-muted-foreground pb-1.5">anos</span>
            </div>
            <Slider
              value={[anos]}
              min={1}
              max={30}
              step={1}
              onValueChange={(v) => setAnos(v[0])}
            />
            <div className="text-xs text-muted-foreground">= {anos * 12} meses de simulação</div>
          </div>

          {/* Preço BTC */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-sm font-semibold">Preço atual do BTC (R$)</Label>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={buscarPrecoAtual}
                disabled={precoLoading}
                className="h-7 px-2 text-xs"
              >
                {precoLoading ? "Atualizando…" : "Atualizar"}
              </Button>
            </div>
            <Input
              type="number"
              value={precoBTC}
              onChange={(e) => {
                setPrecoBTC(Math.max(1000, Number(e.target.value) || 0));
                setPrecoFonte("manual");
              }}
              className="font-mono"
            />
            <p className="text-xs text-muted-foreground">
              {precoFonte === "api" && precoAtualizadoEm
                ? `Cotação ao vivo (CoinGecko) — atualizado ${precoAtualizadoEm.toLocaleTimeString("pt-BR")} · próxima em ${countdownLabel}`
                : "Ajuste conforme o preço de mercado atual"}
            </p>
          </div>

          {/* Cenários */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-3">
            <Label className="text-sm font-semibold">Selecione o cenário de retorno:</Label>
            <div className="grid grid-cols-3 gap-2">
              {CENARIOS.map((c) => {
                const ativo = cenarioId === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setCenarioId(c.id)}
                    className={cn(
                      "rounded-lg border p-2.5 text-left transition-all",
                      ativo
                        ? "border-2"
                        : "border-border hover:border-muted-foreground/40",
                    )}
                    style={
                      ativo
                        ? { borderColor: c.cor, backgroundColor: `${c.cor}1a` }
                        : undefined
                    }
                  >
                    <div className="text-[11px] font-semibold" style={{ color: c.cor }}>
                      {c.badge}
                    </div>
                    <div className="text-xs font-medium mt-0.5">{c.label}</div>
                  </button>
                );
              })}
            </div>
            {cenarioId === "historico" && (
              <p className="text-[11px] text-muted-foreground italic">
                Baseado na média histórica de 2014–2023 (fonte: Hashdex)
              </p>
            )}
            {cenarioId === "custom" && (
              <div className="space-y-2 pt-2 border-t border-border">
                <Label className="text-xs">Retorno anual estimado: <span className="font-mono text-primary">{customRetorno}%</span> a.a.</Label>
                <Slider
                  value={[customRetorno]}
                  min={1}
                  max={200}
                  step={1}
                  onValueChange={(v) => setCustomRetorno(v[0])}
                />
              </div>
            )}
          </div>
        </div>

        {/* RESULTADOS */}
        <div className="min-w-0 space-y-5">
          {/* Integração com DAO */}
          <div className="rounded-xl p-5 border-2 border-dashed border-primary/40 bg-primary/5">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/15 text-primary shrink-0">
                <Sparkles size={18} />
              </div>
              <div className="flex-1">
                <div className="font-semibold">Conectar com seu fundo familiar</div>
                <p className="text-sm text-muted-foreground mt-1">
                  O fundo da <strong className="text-foreground">Família Silva DAO</strong> está aportando{" "}
                  <strong className="text-foreground">R$ 1.400/mês</strong>. Com 60% a.a. em 10 anos, vocês teriam:{" "}
                  <strong className="text-primary font-mono">
                    {fmtBRL(
                      calcularProjecao(1400, 10, precoBTC, 0.6)[119].patrimonioEstimado,
                    )}
                  </strong>
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button
                    size="sm"
                    onClick={() => {
                      setAporte(1400);
                      setAnos(10);
                      setCenarioId("historico");
                      toast.success("Valores da DAO aplicados");
                    }}
                  >
                    → Aplicar esses valores
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => navigate({ to: "/contribuicoes" })}>
                    → Ver contribuições da DAO
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Cards 2x2 */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div
              className={cn(
                "bg-card border rounded-xl p-5",
                aportouOK ? "border-emerald-500/50" : "border-rose-500/50",
              )}
            >
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Patrimônio projetado</div>
                {aportouOK ? (
                  <Check className="text-emerald-500" size={18} />
                ) : (
                  <X className="text-rose-500" size={18} />
                )}
              </div>
              <div className="font-mono text-2xl lg:text-3xl font-bold text-primary mt-2 transition-all">
                {fmtBRL(resultadoFinal.patrimonioEstimado)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                em {anos} anos com {(retornoAnual * 100).toFixed(0)}% a.a.
              </div>
              <div className={cn("text-xs font-medium mt-2", aportouOK ? "text-emerald-500" : "text-rose-500")}>
                {aportouOK ? "Meta atingida!" : "Meta não atingida no período"}
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5">
              <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">BTC acumulado</div>
              <div className="font-mono text-2xl lg:text-3xl font-bold mt-2" style={{ color: "#F7931A" }}>
                {fmtBTC(resultadoFinal.btcAcumulado)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                ≈ {Math.round(resultadoFinal.btcAcumulado * 100_000_000).toLocaleString("pt-BR")} sats
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                BTC valendo ≈ <span className="font-mono">{fmtBRL(resultadoFinal.precoBTCNoPeriodo)}</span> no período
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5">
              <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Total investido</div>
              <div className="font-mono text-2xl lg:text-3xl font-bold mt-2">
                {fmtBRL(resultadoFinal.totalAportado)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {resultadoFinal.quantidadeAportes} aportes de {fmtBRL(aporte)}
              </div>
              {pararAportes && (
                <div className="text-xs text-primary mt-2" role="status">
                  {resultadoFinal.quantidadeAportes < anos * 12
                    ? `Aportes encerrados após ${formatarPrazo(resultadoFinal.quantidadeAportes)}`
                    : resultadoFinal.patrimonioEstimado >= limitePatrimonio
                      ? "Último aporte no mês final do período"
                      : "Limite de parada não atingido no período"}
                </div>
              )}
              <div className="text-xs text-muted-foreground mt-1">
                (apenas {((resultadoFinal.totalAportado / resultadoFinal.patrimonioEstimado) * 100).toFixed(1)}% é seu dinheiro)
              </div>
            </div>

            <div className="bg-card border border-border rounded-xl p-5">
              <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Multiplicador</div>
              <div className="font-mono text-2xl lg:text-3xl font-bold text-primary mt-2">
                {multiplicador.toFixed(1)}x
              </div>
              <div className="text-xs text-muted-foreground mt-1 mb-2">seu dinheiro multiplicado</div>
              <Progress value={Math.min(100, (multiplicador / 50) * 100)} />
            </div>
          </div>

          <section aria-label="Tempo até R$ 100 mil, R$ 1 milhão e R$ 2 milhões" className="space-y-4 border-y border-border py-5">
            <div>
              <h2 className="text-base font-semibold">Dos primeiros R$ 100 mil aos R$ 2 milhões</h2>
              <p className="text-xs text-muted-foreground mt-1">
                Aporte de {fmtBRL(aporte)}/mês{pararAportes ? ` até atingir ${fmtBRL(limitePatrimonio)}` : ""} · {(retornoAnual * 100).toLocaleString("pt-BR")}% ao ano
              </p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { titulo: "Do zero aos R$ 100 mil", meses: marcos.ate100Mil, detalhe: "Primeiro marco" },
                { titulo: "De R$ 100 mil a R$ 1 milhão", meses: marcos.de100MilA1Milhao, detalhe: pararAportes ? "Tempo adicional, respeitando a parada" : "Tempo adicional, mantendo os aportes" },
                { titulo: "Do zero ao R$ 1 milhão", meses: marcos.ate1Milhao, detalhe: "Tempo total" },
                { titulo: "De R$ 1 milhão a R$ 2 milhões", meses: marcos.de1MilhoA2Milhoes, detalhe: pararAportes ? "Tempo adicional, respeitando a parada" : "Tempo adicional, mantendo os aportes" },
                { titulo: "Do zero aos R$ 2 milhões", meses: marcos.ate2Milhoes, detalhe: "Tempo total" },
              ].map((marco) => (
                <div key={marco.titulo} className="min-w-0 border border-border rounded-lg bg-card p-4">
                  <div className="text-xs text-muted-foreground">{marco.titulo}</div>
                  <div className="font-mono text-lg font-bold text-primary mt-2 break-words">{formatarPrazo(marco.meses)}</div>
                  <div className="text-xs text-muted-foreground mt-2">{marco.detalhe}</div>
                  {marco.meses !== null && <div className="text-xs text-muted-foreground mt-1">{marco.meses} meses</div>}
                </div>
              ))}
            </div>
            {marcos.ate100Mil !== null && marcos.ate100Mil > 0 && marcos.de100MilA1Milhao !== null && (
              <p className="text-sm">
                O trecho de R$ 100 mil a R$ 1 milhão leva <strong className="text-primary">{(marcos.de100MilA1Milhao / marcos.ate100Mil).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}×</strong> o tempo dos primeiros R$ 100 mil.
              </p>
            )}
            {marcos.ate100Mil !== null && marcos.ate100Mil > 0 && marcos.de1MilhoA2Milhoes !== null && (
              <p className="text-sm">
                O trecho de R$ 1 milhão a R$ 2 milhões leva <strong className="text-primary">{(marcos.de1MilhoA2Milhoes / marcos.ate100Mil).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}×</strong> o tempo dos primeiros R$ 100 mil.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Estimativa com {pararAportes ? `aportes até atingir ${fmtBRL(limitePatrimonio)}, seguidos apenas de rendimento` : "aportes constantes"}, juros compostos e sem retiradas, impostos ou taxas. Os prazos podem ultrapassar os {anos} anos selecionados. Não há garantia de retorno.
            </p>
          </section>

          {/* Retirada mensal */}
          <div className="bg-card border border-border rounded-xl p-5 space-y-4">
            <div>
              <div className="text-sm font-semibold">Quanto você poderia retirar por mês?</div>
              <div className="text-xs text-muted-foreground">
                Sobre o patrimônio projetado de {fmtBRL(resultadoFinal.patrimonioEstimado)}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Taxa de retirada mensal</span>
                <span className="font-mono text-primary font-semibold">
                  {taxaRetirada.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% ao mês
                </span>
              </div>
              <Slider
                value={[taxaRetirada]}
                min={0.05}
                max={2}
                step={0.05}
                onValueChange={(v) => setTaxaRetirada(v[0])}
              />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Retirada fixa</div>
                <div className="font-mono text-lg font-bold text-primary mt-1">
                  {fmtBRL(resultadoFinal.patrimonioEstimado * (taxaRetirada / 100))}
                  <span className="text-xs font-normal text-muted-foreground">/mês</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">
                  {taxaRetirada.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% ao mês do patrimônio
                </div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Sem reduzir o patrimônio</div>
                <div className="font-mono text-lg font-bold text-primary mt-1">
                  {fmtBRL(retiradaSustentavel(resultadoFinal.patrimonioEstimado, retornoAnual))}
                  <span className="text-xs font-normal text-muted-foreground">/mês</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">
                  {(taxaMensalEquivalente(retornoAnual) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% ao mês — retira só o rendimento, mantendo o valor em R$
                </div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Com metade da rentabilidade</div>
                <div className="font-mono text-lg font-bold text-primary mt-1">
                  {fmtBRL(retiradaMeiaRentab(resultadoFinal.patrimonioEstimado, retornoAnual))}
                  <span className="text-xs font-normal text-muted-foreground">/mês</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">
                  {(taxaMensalEquivalente(retornoAnual / 2) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% ao mês — margem de segurança
                </div>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Valores estimados com a rentabilidade do cenário selecionado ({(retornoAnual * 100).toFixed(0)}% a.a.). Rentabilidades passadas não garantem resultados futuros.
            </p>
          </div>

          {/* Quando atinge a meta */}
          {aportouOK ? (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2 text-emerald-500 font-semibold">
                <Check size={18} />
                Você atinge {fmtBRL(meta)} no mês {metaAtingidaNoMes} (Ano {Math.ceil(metaAtingidaNoMes / 12)}, Mês {((metaAtingidaNoMes - 1) % 12) + 1})
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {anos * 12 - metaAtingidaNoMes} meses antes do prazo definido
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4">
              <div className="flex items-center gap-2 text-rose-500 font-semibold">
                <X size={18} />
                Com esses aportes, você atingirá {fmtBRL(resultadoFinal.patrimonioEstimado)} ao final do período
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {pararAportes ? "A meta não foi alcançada com este limite de parada e prazo." : <>Aumente o aporte para <span className="font-mono text-foreground">{fmtBRL(aporteSugerido)}</span>/mês para atingir a meta no prazo</>}
              </div>
            </div>
          )}

          {/* Gráfico */}
          <div className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-sm font-semibold flex items-center gap-2">
                  <TrendingUp size={16} className="text-primary" />
                  Projeção do patrimônio
                </div>
              </div>
              <div className="flex bg-muted rounded-lg p-0.5 text-xs">
                {(["mensal", "anual"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setModoGrafico(m)}
                    className={cn(
                      "px-3 py-1 rounded-md font-medium capitalize transition",
                      modoGrafico === m ? "bg-background text-foreground shadow" : "text-muted-foreground",
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dadosGrafico} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradPatr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F7931A" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#F7931A" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradApor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1F2D45" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="mes"
                    tickFormatter={(m: number) => (m % 12 === 0 ? `Ano ${m / 12}` : "")}
                    tick={{ fill: "#9CA3AF", fontSize: 11 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fill: "#9CA3AF", fontSize: 11 }}
                    tickFormatter={(v: number) => fmtAbrev(v)}
                    width={60}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: "#9CA3AF", fontSize: 11 }}
                    tickFormatter={(v: number) => fmtAbrev(v)}
                    width={60}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload as (typeof projecao)[number];
                      return (
                        <div className="rounded-lg border border-border bg-background p-3 text-xs shadow-xl space-y-1">
                          <div className="font-semibold">
                            📅 Mês {d.mes} (Ano {d.ano})
                          </div>
                          <div>💰 Patrimônio: <span className="font-mono text-primary">{fmtBRL(d.patrimonioEstimado)}</span></div>
                          <div>📥 Total aportado: <span className="font-mono">{fmtBRL(d.totalAportado)}</span></div>
                          <div>₿ BTC estimado: <span className="font-mono">{fmtBTC(d.btcAcumulado)}</span></div>
                          <div>📈 Preço BTC: <span className="font-mono">{fmtBRL(d.precoBTCNoPeriodo)}</span></div>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine
                    yAxisId="left"
                    y={meta}
                    stroke="#9CA3AF"
                    strokeDasharray="4 4"
                    label={{ value: `Meta: ${fmtAbrev(meta)}`, position: "insideTopRight", fill: "#9CA3AF", fontSize: 11 }}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="totalAportado"
                    stroke="#3B82F6"
                    strokeWidth={1.5}
                    strokeDasharray="4 2"
                    fill="url(#gradApor)"
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="patrimonioEstimado"
                    stroke="#F7931A"
                    strokeWidth={2.5}
                    fill="url(#gradPatr)"
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="precoBTCNoPeriodo"
                    stroke="transparent"
                    fill="transparent"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3 justify-center">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-2 rounded" style={{ background: "#F7931A" }} /> Patrimônio
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t border-dashed" style={{ borderColor: "#3B82F6" }} /> Total aportado
              </div>
            </div>
          </div>

          {/* Tabela de cenários */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="p-5 pb-3">
              <div className="text-sm font-semibold">Comparativo de cenários</div>
              <div className="text-xs text-muted-foreground">Para aporte de {fmtBRL(aporte)}/mês em {anos} anos{pararAportes ? `, encerrado ao atingir ${fmtBRL(limitePatrimonio)} em cada cenário` : ""}</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground border-y border-border">
                  <tr>
                    <th className="text-left px-5 py-2 font-medium">Cenário</th>
                    <th className="text-left px-3 py-2 font-medium">Retorno</th>
                    <th className="text-right px-3 py-2 font-medium">Patrimônio Final</th>
                    <th className="text-right px-3 py-2 font-medium">BTC</th>
                    <th className="text-center px-3 py-2 font-medium">Meta?</th>
                    <th className="text-right px-5 py-2 font-medium">Mês da meta</th>
                  </tr>
                </thead>
                <tbody>
                  {cenariosTabela.map((c) => {
                    const ativo = c.id === cenarioId;
                    return (
                      <tr
                        key={c.id}
                        className={cn(
                          "border-b border-border last:border-0 transition",
                          ativo && "bg-[#1C2537]",
                        )}
                        style={ativo ? { boxShadow: "inset 3px 0 0 #F7931A" } : undefined}
                      >
                        <td className="px-5 py-3 font-medium">{c.label}</td>
                        <td className="px-3 py-3" style={{ color: c.cor }}>{c.badge}</td>
                        <td className="px-3 py-3 text-right font-mono">{fmtBRL(c.patrimonio)}</td>
                        <td className="px-3 py-3 text-right font-mono text-xs">{c.btc.toFixed(4)}</td>
                        <td className="px-3 py-3 text-center">
                          {c.atingiu ? (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-medium">✓ Sim</span>
                          ) : (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 font-medium">✗ Não</span>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-muted-foreground">
                          {c.atingiu ? `Ano ${Math.ceil(c.mesMeta / 12)}, Mês ${((c.mesMeta - 1) % 12) + 1}` : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compartilhar */}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setShareOpen(true)}>
              <Share2 size={16} /> Compartilhar simulação
            </Button>
          </div>

          {/* FAQ */}
          <div className="bg-card border border-border rounded-xl divide-y divide-border">
            <div className="p-5 pb-3">
              <div className="text-sm font-semibold">Como funciona o DCA?</div>
            </div>
            {[
              {
                q: "O que é DCA (Dollar Cost Averaging)?",
                a: "Estratégia de comprar um valor fixo em intervalos regulares, independentemente do preço. Reduz o impacto da volatilidade.",
              },
              {
                q: "Por que 60% a.a. é o retorno histórico?",
                a: "Baseado nos dados da Hashdex cobrindo 2014–2023. O Bitcoin teve anos de +200% e anos negativos, resultando nessa média composta.",
              },
              {
                q: "Os retornos futuros são garantidos?",
                a: "Não. Esta calculadora é apenas educacional. Retornos passados não garantem resultados futuros. Invista somente o que pode perder.",
              },
              {
                q: "O preço do BTC sobe na simulação?",
                a: "Sim. A calculadora assume que o preço do BTC cresce proporcionalmente ao retorno anual selecionado ao longo do tempo.",
              },
              {
                q: "Como integrar com o fundo da minha família?",
                a: 'Na aba "Contribuições" do CryptoDAO Familiar, configure o DCA automático e acompanhe a evolução real do fundo coletivo.',
              },
            ].map((item, i) => {
              const open = faqOpen === i;
              return (
                <div key={i}>
                  <button
                    onClick={() => setFaqOpen(open ? null : i)}
                    className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-muted/40 transition"
                  >
                    <span className="text-sm font-medium">{item.q}</span>
                    <ChevronDown
                      size={16}
                      className={cn("transition-transform text-muted-foreground", open && "rotate-180")}
                    />
                  </button>
                  {open && (
                    <div className="px-5 pb-4 text-sm text-muted-foreground">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Aviso */}
          <p className="text-[11px] text-muted-foreground text-center py-4">
            ⚠️ Esta calculadora é apenas educacional. Não constitui aconselhamento financeiro. Rentabilidades passadas não garantem resultados futuros.
          </p>
        </div>
      </div>

      {/* Modal compartilhar */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Compartilhar simulação</DialogTitle>
          </DialogHeader>
          <div className="rounded-xl border-2 border-primary/40 bg-gradient-to-br from-card to-background p-6 space-y-3">
            <div className="text-xs text-primary font-semibold">CryptoDAO Familiar</div>
            <div className="text-sm font-bold">Simulação DCA Bitcoin</div>
            <div className="text-xs space-y-1 pt-2 border-t border-border">
              <div className="flex justify-between"><span className="text-muted-foreground">Aporte:</span><span className="font-mono">{fmtBRL(aporte)}/mês</span></div>
              {pararAportes && <div className="flex justify-between gap-2"><span className="text-muted-foreground">Parar ao atingir:</span><span className="font-mono">{fmtBRL(limitePatrimonio)}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">Período:</span><span className="font-mono">{anos} anos</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Retorno:</span><span className="font-mono">{(retornoAnual * 100).toFixed(0)}% a.a.</span></div>
            </div>
            <div className="pt-3 border-t border-border">
              <div className="text-xs text-muted-foreground">Patrimônio estimado:</div>
              <div className="font-mono text-2xl font-bold text-primary">{fmtBRL(resultadoFinal.patrimonioEstimado)}</div>
              <div className="font-mono text-sm" style={{ color: "#F7931A" }}>{fmtBTC(resultadoFinal.btcAcumulado)}</div>
            </div>
            <div className="text-[10px] text-muted-foreground text-center pt-2 border-t border-border">
              calc.cryptodaofamiliar.app
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const url = `https://calc.cryptodaofamiliar.app?aporte=${aporte}&anos=${anos}&retorno=${Math.round(retornoAnual * 100)}`;
                navigator.clipboard?.writeText(url);
                toast.success("Link copiado!");
              }}
            >
              <Copy size={14} /> Copiar link
            </Button>
            <Button onClick={() => setShareOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
