import { createFileRoute } from "@tanstack/react-router";
import { useState, Fragment } from "react";
import { ChevronDown, ChevronRight, Check, Zap, Loader2, ArrowDownToLine } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useStore, type PixFrequencia } from "@/lib/store";
import { fmtBRL, fmtBTC, fmtData } from "@/lib/format";
import { historicoBTC, PRECO_BTC_BRL } from "@/lib/mock-data";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/contribuicoes")({
  head: () => ({
    meta: [
      { title: "Contribuições — CryptoDAO Familiar" },
      { name: "description", content: "Histórico de aportes mensais e configuração de DCA." },
      { property: "og:title", content: "Contribuições — CryptoDAO Familiar" },
      { property: "og:description", content: "Histórico de aportes mensais e configuração de DCA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContribuicoesPage,
});

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">{label}</div>
      <div className="font-mono text-xl font-bold mt-1">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

function ContribuicoesPage() {
  const {
    membros,
    usuarioLogadoId,
    setContribuicao,
    pixAutos,
    eventosPix,
    setPixAuto,
    simularEntradaPix,
  } = useStore();
  const user = membros.find((m) => m.id === usuarioLogadoId)!;
  const totalAportado = historicoBTC.reduce((s, h) => s + h.brlAportado, 0);
  const totalBTC = historicoBTC.reduce((s, h) => s + h.btcComprado, 0);
  const precoMedio = totalAportado / totalBTC;

  const [expandido, setExpandido] = useState<string | null>(null);
  const [contrib, setContrib] = useState(user.contribuicaoMensal);
  const [dca, setDca] = useState(true);

  // Pix Automático (simulado)
  const cfgInicial = pixAutos[user.id] ?? {
    ativo: false,
    frequencia: "mensal" as PixFrequencia,
    valor: 200,
    chavePix: user.email,
  };
  const [pixAtivo, setPixAtivo] = useState(cfgInicial.ativo);
  const [pixFreq, setPixFreq] = useState<PixFrequencia>(cfgInicial.frequencia);
  const [pixValor, setPixValor] = useState(cfgInicial.valor);
  const [pixChave, setPixChave] = useState(cfgInicial.chavePix);
  const [pixProcessando, setPixProcessando] = useState(false);
  const eventosUser = eventosPix.filter((e) => e.membroId === user.id).slice(0, 5);


  const [simValor, setSimValor] = useState(500);
  const [simMeses, setSimMeses] = useState(12);
  const simBTC = (simValor * simMeses) / PRECO_BTC_BRL;
  const simBRL = simBTC * PRECO_BTC_BRL;
  const simDados = Array.from({ length: simMeses }, (_, i) => ({
    mes: `M${i + 1}`,
    btc: (simValor * (i + 1)) / PRECO_BTC_BRL,
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl lg:text-3xl font-bold">Contribuições</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total aportado" value={fmtBRL(totalAportado)} sub="coletivo · 12 meses" />
        <StatCard label="Total em BTC" value={fmtBTC(totalBTC)} sub="comprado via DCA" />
        <StatCard label="Preço médio" value={fmtBRL(precoMedio)} sub="por BTC" />
        <StatCard label="Próxima compra" value="01/jul" sub="automática" />
      </div>

      {/* Histórico */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-5 border-b border-border">
          <h2 className="font-semibold text-lg">Histórico de aportes mensais</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card-alt">
              <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">Mês</th>
                <th className="px-3 py-3 font-medium">BRL Aportado</th>
                <th className="px-3 py-3 font-medium">BTC Comprado</th>
                <th className="px-3 py-3 font-medium">Preço BTC</th>
                <th className="px-3 py-3 font-medium">Acumulado</th>
                <th className="px-5 py-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {[...historicoBTC].reverse().map((h) => {
                const isOpen = expandido === h.mes;
                return (
                  <Fragment key={h.mes}>
                    <tr
                      className="border-t border-border hover:bg-card-alt/50 cursor-pointer transition"
                      onClick={() => setExpandido(isOpen ? null : h.mes)}
                    >
                      <td className="px-5 py-3 font-medium flex items-center gap-2">
                        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        {h.mes}
                      </td>
                      <td className="px-3 py-3 font-mono">{fmtBRL(h.brlAportado)}</td>
                      <td className="px-3 py-3 font-mono text-primary">{fmtBTC(h.btcComprado)}</td>
                      <td className="px-3 py-3 font-mono text-muted-foreground">{fmtBRL(h.precoBTC)}</td>
                      <td className="px-3 py-3 font-mono">{h.btcTotal.toFixed(6)}</td>
                      <td className="px-5 py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[oklch(0.78_0.18_160)]">
                          <Check size={12} /> Confirmado
                        </span>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-card-alt/50">
                        <td colSpan={6} className="px-5 py-3">
                          <div className="text-xs text-muted-foreground mb-2 font-medium">
                            Detalhamento por membro:
                          </div>
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                            {membros.map((m) => {
                              const totalMes = membros.reduce(
                                (s, mm) => s + mm.contribuicaoMensal,
                                0,
                              );
                              const ratio = m.contribuicaoMensal / totalMes;
                              return (
                                <div key={m.id} className="flex items-center gap-2 bg-background border border-border rounded-lg p-2">
                                  <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={28} />
                                  <div className="text-xs">
                                    <div className="font-medium">{m.nome.split(" ")[0]}</div>
                                    <div className="font-mono text-muted-foreground">
                                      {fmtBRL(h.brlAportado * ratio)}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* DCA */}
      <div className="bg-card border border-border rounded-xl p-5 bg-bitcoin-watermark">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div>
            <h2 className="font-semibold text-lg">Configurar meu DCA</h2>
            <p className="text-xs text-muted-foreground">Compra automática mensal de Bitcoin</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">DCA automático</span>
            <Switch checked={dca} onCheckedChange={setDca} />
          </div>
        </div>
        <div className="flex items-center gap-4 mb-3">
          <Avatar iniciais={user.iniciais} cor={user.avatarCor} size={44} />
          <div>
            <div className="font-semibold">{user.nome}</div>
            <div className="text-xs text-muted-foreground">{user.papel}</div>
          </div>
        </div>
        <div className="mb-4">
          <div className="flex justify-between mb-3">
            <Label className="text-sm">Contribuição mensal</Label>
            <span className="font-mono font-bold text-primary">{fmtBRL(contrib)}</span>
          </div>
          <Slider
            min={50}
            max={2000}
            step={50}
            value={[contrib]}
            onValueChange={(v) => setContrib(v[0])}
          />
          <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5 font-mono">
            <span>R$ 50</span>
            <span>R$ 2.000</span>
          </div>
        </div>
        <div className="bg-background border border-border rounded-lg p-3 text-sm">
          Com <span className="font-mono font-semibold">{fmtBRL(contrib)}</span>/mês, você acumulará
          aproximadamente{" "}
          <span className="font-mono font-semibold text-primary">
            {((contrib * 12) / PRECO_BTC_BRL).toFixed(6)} BTC
          </span>{" "}
          em 12 meses ao preço atual.
        </div>
        <Button
          className="mt-4"
          onClick={() => {
            setContribuicao(user.id, contrib);
            toast.success("Configuração de DCA salva");
          }}
        >
          Salvar configuração
        </Button>
      </div>

      {/* Pix Automático (simulado) */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-1 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-primary" />
            <h2 className="font-semibold text-lg">Pix Automático → Compra de BTC</h2>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-1 rounded bg-card-alt border border-border text-muted-foreground">
            MVP · Simulado
          </span>
        </div>
        <p className="text-xs text-muted-foreground mb-5">
          Configure um Pix recorrente. Quando o PSP detectar a entrada, o app envia ordem de compra
          para a exchange e credita o BTC automaticamente.
        </p>

        <div className="flex items-center justify-between mb-4 p-3 bg-card-alt border border-border rounded-lg">
          <div>
            <div className="text-sm font-medium">Pix recorrente ativo</div>
            <div className="text-xs text-muted-foreground">
              Autoriza débito automático na sua conta
            </div>
          </div>
          <Switch checked={pixAtivo} onCheckedChange={setPixAtivo} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div>
            <Label className="text-xs">Frequência</Label>
            <Select value={pixFreq} onValueChange={(v) => setPixFreq(v as PixFrequencia)}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="diario">Diário</SelectItem>
                <SelectItem value="semanal">Semanal</SelectItem>
                <SelectItem value="mensal">Mensal</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Valor por Pix (R$)</Label>
            <Input
              type="number"
              min={10}
              value={pixValor}
              onChange={(e) => setPixValor(Number(e.target.value) || 0)}
              className="mt-1.5 font-mono"
            />
          </div>
          <div>
            <Label className="text-xs">Chave Pix de origem</Label>
            <Input
              value={pixChave}
              onChange={(e) => setPixChave(e.target.value)}
              className="mt-1.5 font-mono text-xs"
              placeholder="email, CPF ou aleatória"
            />
          </div>
        </div>

        {pixAtivo && (
          <div className="bg-background border border-border rounded-lg p-3 text-xs mb-4 space-y-1">
            <div className="text-muted-foreground">
              Em {pixFreq === "diario" ? "todo dia" : pixFreq === "semanal" ? "toda semana" : "todo mês"}{" "}
              um Pix de{" "}
              <span className="font-mono font-semibold text-foreground">{fmtBRL(pixValor)}</span>{" "}
              será debitado de{" "}
              <span className="font-mono text-foreground">{pixChave}</span> e convertido em ~
              <span className="font-mono font-semibold text-primary">
                {fmtBTC(pixValor / PRECO_BTC_BRL)}
              </span>{" "}
              ao preço atual.
            </div>
            <div className="text-muted-foreground/70 text-[10px]">
              Fluxo real: PSP (Asaas/Stark Bank) → webhook → exchange (Mercado Bitcoin) → carteira
              multisig da DAO.
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              setPixAuto(user.id, {
                ativo: pixAtivo,
                frequencia: pixFreq,
                valor: pixValor,
                chavePix: pixChave,
              });
              toast.success("Pix automático salvo", {
                description: pixAtivo
                  ? `Próximas compras: ${pixFreq} · ${fmtBRL(pixValor)}`
                  : "Recorrência desativada",
              });
            }}
          >
            Salvar Pix
          </Button>
          <Button
            variant="outline"
            disabled={pixProcessando || pixValor < 10}
            onClick={async () => {
              setPixProcessando(true);
              const tid = toast.loading("Pix recebido — processando webhook...");
              // Simulação de latência: PSP → backend → exchange
              await new Promise((r) => setTimeout(r, 700));
              toast.loading("Enviando ordem de compra à exchange...", { id: tid });
              await new Promise((r) => setTimeout(r, 700));
              const ev = simularEntradaPix(user.id, pixValor);
              toast.success("BTC comprado e creditado", {
                id: tid,
                description: `${fmtBTC(ev.btcComprado)} BTC por ${fmtBRL(ev.valorBRL)} @ ${fmtBRL(ev.precoBTC)}`,
              });
              setPixProcessando(false);
            }}
          >
            {pixProcessando ? (
              <>
                <Loader2 size={14} className="mr-1.5 animate-spin" /> Processando
              </>
            ) : (
              <>
                <ArrowDownToLine size={14} className="mr-1.5" /> Simular entrada Pix agora
              </>
            )}
          </Button>
        </div>

        {eventosUser.length > 0 && (
          <div className="mt-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground font-medium mb-2">
              Últimas compras automáticas
            </div>
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-card-alt">
                  <tr className="text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Data</th>
                    <th className="px-3 py-2 font-medium">Pix</th>
                    <th className="px-3 py-2 font-medium">BTC</th>
                    <th className="px-3 py-2 font-medium">Preço</th>
                    <th className="px-3 py-2 font-medium">TxID</th>
                    <th className="px-3 py-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {eventosUser.map((e) => (
                    <tr key={e.id} className="border-t border-border">
                      <td className="px-3 py-2 font-mono text-muted-foreground">
                        {fmtData(e.data)}
                      </td>
                      <td className="px-3 py-2 font-mono">{fmtBRL(e.valorBRL)}</td>
                      <td className="px-3 py-2 font-mono text-primary">{fmtBTC(e.btcComprado)}</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground">
                        {fmtBRL(e.precoBTC)}
                      </td>
                      <td className="px-3 py-2 font-mono text-[10px] text-muted-foreground">
                        {e.txid}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <span className="inline-flex items-center gap-1 font-medium text-[oklch(0.78_0.18_160)]">
                          <Check size={11} /> {e.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Simulador */}

      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="font-semibold text-lg mb-1">Simulador de aporte</h2>
        <p className="text-xs text-muted-foreground mb-5">
          Veja quanto você acumularia ao longo do tempo
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
          <div>
            <Label>Valor mensal (R$)</Label>
            <Input
              type="number"
              value={simValor}
              onChange={(e) => setSimValor(Number(e.target.value) || 0)}
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Período (meses)</Label>
            <Input
              type="number"
              value={simMeses}
              onChange={(e) => setSimMeses(Math.max(1, Math.min(120, Number(e.target.value) || 1)))}
              className="mt-1.5"
            />
          </div>
        </div>
        <div className="bg-card-alt border border-border rounded-lg p-4 mb-4 grid grid-cols-2 gap-3">
          <div>
            <div className="text-xs text-muted-foreground">BTC estimado acumulado</div>
            <div className="font-mono text-xl font-bold text-primary">{simBTC.toFixed(6)}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Valor estimado em BRL</div>
            <div className="font-mono text-xl font-bold">{fmtBRL(simBRL)}</div>
          </div>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={simDados}>
              <CartesianGrid stroke="#1F2D45" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="mes" stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #1F2D45", borderRadius: 8 }}
                formatter={(v: number) => [`${v.toFixed(6)} BTC`, "Acumulado"]}
              />
              <Bar dataKey="btc" fill="#F7931A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
