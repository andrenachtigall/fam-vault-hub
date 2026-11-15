import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Shield, ArrowUpRight, ArrowDownRight, TrendingUp, Wallet, Users, Calendar } from "lucide-react";
import { useStore } from "@/lib/store";
import { fmtBRL, fmtBTC, fmtPct, fmtData } from "@/lib/format";
import { historicoBTC, PRECO_BTC_BRL } from "@/lib/mock-data";
import { Avatar } from "@/components/Avatar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — CryptoDAO Familiar" },
      { name: "description", content: "Visão geral da sua DAO familiar em Bitcoin." },
      { property: "og:title", content: "Dashboard — CryptoDAO Familiar" },
      { property: "og:description", content: "Visão geral da sua DAO familiar em Bitcoin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function MetricCard({
  icon: Icon,
  label,
  value,
  subtitle,
  valueClass = "",
}: {
  icon: React.ComponentType<{ className?: string; size?: number }>;
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  valueClass?: string;
}) {
  return (
    <div className="card-hover bg-card border border-border rounded-xl p-5 hover:[box-shadow:var(--shadow-glow)] hover:border-primary/40 bg-bitcoin-watermark">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className={`font-mono text-2xl lg:text-3xl font-bold ${valueClass}`}>{value}</div>
      {subtitle && <div className="text-xs text-muted-foreground mt-1.5">{subtitle}</div>}
    </div>
  );
}

function Dashboard() {
  const { dao, membros, transacoes } = useStore();
  const [periodo, setPeriodo] = useState<"6M" | "12M">("12M");
  const dados = periodo === "6M" ? historicoBTC.slice(-6) : historicoBTC;
  const totalBTC = membros.reduce((s, m) => s + m.btcAcumulado, 0) || dao.totalBTC;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">{dao.nome}</h1>
              <p className="text-sm text-muted-foreground">
                Multisig {dao.multisigConfig} · {membros.length} membros · Ativa desde jan/2024
              </p>
            </div>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[oklch(0.71_0.16_160)]/15 text-[oklch(0.78_0.18_160)] text-sm font-medium">
          <span className="w-2 h-2 rounded-full bg-[oklch(0.71_0.16_160)] pulse-dot" /> Ativa
        </div>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <MetricCard
          icon={Wallet}
          label="Saldo total em BTC"
          value={<span className="text-primary">{totalBTC.toFixed(6)}</span>}
          subtitle={`≈ ${fmtBRL(totalBTC * PRECO_BTC_BRL)}`}
        />
        <MetricCard
          icon={TrendingUp}
          label="Rentabilidade"
          value={<span className="text-[oklch(0.78_0.18_160)]">{fmtPct(dao.rendimentoPercentual)}</span>}
          subtitle="desde o primeiro aporte"
        />
        <MetricCard
          icon={Calendar}
          label="Aporte mensal"
          value={fmtBRL(1400)}
          subtitle={`próximo em ${fmtData(dao.proximoAporte)}`}
        />
        <MetricCard
          icon={Users}
          label="Membros ativos"
          value={`${membros.length} membros`}
          subtitle="1 admin · 2 membros · 1 observador"
        />
      </div>

      {/* Gráfico */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div>
            <h2 className="font-semibold text-lg">Crescimento do patrimônio em BTC</h2>
            <p className="text-xs text-muted-foreground">Evolução do saldo coletivo da DAO</p>
          </div>
          <div className="inline-flex rounded-lg bg-card-alt p-1 text-xs font-medium">
            {(["6M", "12M"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriodo(p)}
                className={`px-3 py-1.5 rounded-md transition ${
                  periodo === p ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dados} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F7931A" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#F7931A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1F2D45" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="mes" stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#111827",
                  border: "1px solid #1F2D45",
                  borderRadius: 8,
                }}
                labelStyle={{ color: "#F9FAFB", fontWeight: 600 }}
                formatter={(_, __, p: any) => {
                  const d = p.payload;
                  return [
                    `${d.btcTotal.toFixed(6)} BTC · ${fmtBRL(d.brlAportado)} · preço médio ${fmtBRL(d.precoBTC)}`,
                    "Saldo",
                  ];
                }}
              />
              <Area
                type="monotone"
                dataKey="btcTotal"
                stroke="#F7931A"
                strokeWidth={2}
                fill="url(#grad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Distribuição por membro */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="font-semibold text-lg mb-1">Participação por membro</h2>
        <p className="text-xs text-muted-foreground mb-5">Distribuição proporcional do fundo</p>
        <div className="space-y-4">
          {membros.map((m) => {
            const pct = (m.btcAcumulado / totalBTC) * 100;
            return (
              <div key={m.id} className="flex items-center gap-3">
                <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={36} />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium truncate">{m.nome}</span>
                    <span className="font-mono text-muted-foreground">{pct.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 bg-card-alt rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Atividade recente */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="font-semibold text-lg mb-4">Últimas movimentações</h2>
        <div className="divide-y divide-border">
          {transacoes.slice(0, 4).map((t) => (
            <div key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  t.tipo === "entrada"
                    ? "bg-[oklch(0.71_0.16_160)]/15 text-[oklch(0.78_0.18_160)]"
                    : "bg-destructive/15 text-destructive"
                }`}
              >
                {t.tipo === "entrada" ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{t.descricao}</div>
                <div className="text-xs text-muted-foreground">{fmtData(t.data)}</div>
              </div>
              <div className="text-right">
                <div
                  className={`font-mono text-sm font-semibold ${
                    t.tipo === "entrada" ? "text-[oklch(0.78_0.18_160)]" : "text-destructive"
                  }`}
                >
                  {t.tipo === "entrada" ? "+" : "-"}
                  {fmtBTC(t.btc)}
                </div>
                <div className="text-xs text-muted-foreground font-mono">{fmtBRL(t.brl)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
