import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, QrCode, Shield, AlertTriangle, Download } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { fmtBRL, fmtBTC, fmtData, truncate } from "@/lib/format";
import { PRECO_BTC_BRL } from "@/lib/mock-data";
import { Avatar } from "@/components/Avatar";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/carteira")({
  head: () => ({
    meta: [
      { title: "Carteira — CryptoDAO Familiar" },
      { name: "description", content: "Saldo, endereço multisig e histórico de transações." },
      { property: "og:title", content: "Carteira — CryptoDAO Familiar" },
      { property: "og:description", content: "Saldo, endereço multisig e histórico de transações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CarteiraPage,
});

function FakeQR() {
  // Generate a deterministic-looking QR placeholder
  const cells = Array.from({ length: 21 * 21 }, (_, i) => (i * 7919) % 3 === 0);
  return (
    <div className="bg-white p-4 rounded-xl inline-block">
      <div className="grid grid-cols-21" style={{ gridTemplateColumns: "repeat(21,1fr)" }}>
        {cells.map((on, i) => (
          <div
            key={i}
            className="w-3 h-3"
            style={{ backgroundColor: on ? "#0A0E1A" : "#fff" }}
          />
        ))}
      </div>
    </div>
  );
}

function CarteiraPage() {
  const { dao, membros, transacoes } = useStore();
  const totalBTC = membros.reduce((s, m) => s + m.btcAcumulado, 0) || dao.totalBTC;
  const totalInvestido = membros.reduce((s, m) => s + m.totalContribuido, 0) || 16800;
  const valorAtual = totalBTC * PRECO_BTC_BRL;
  const lucro = valorAtual - totalInvestido;
  const lucroPct = (lucro / totalInvestido) * 100;
  const precoMedio = totalInvestido / totalBTC;
  const signatarios = membros.slice(0, 3);

  const [filtroTipo, setFiltroTipo] = useState<"todas" | "entrada" | "saida">("todas");
  const [pagina, setPagina] = useState(0);
  const POR_PAGINA = 10;
  const txFiltradas = transacoes.filter((t) => filtroTipo === "todas" || t.tipo === filtroTipo);
  const txPagina = txFiltradas.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA);
  const totalPaginas = Math.max(1, Math.ceil(txFiltradas.length / POR_PAGINA));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl lg:text-3xl font-bold">Carteira Multisig</h1>

      {/* Saldo principal */}
      <div className="bg-gradient-to-br from-card via-card to-card-alt border border-border rounded-2xl p-6 lg:p-8 bg-bitcoin-watermark relative overflow-hidden">
        <div className="flex items-center gap-2 mb-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-primary/15 text-primary">
            <Shield className="w-3 h-3" /> Multisig {dao.multisigConfig} · Segurança máxima
          </span>
        </div>
        <div className="font-mono text-4xl lg:text-5xl font-bold text-primary mt-3">
          {totalBTC.toFixed(6)} <span className="text-xl">BTC</span>
        </div>
        <div className="text-lg text-muted-foreground font-mono mt-1">≈ {fmtBRL(valorAtual)}</div>

        <div className="mt-6 bg-background border border-border rounded-lg p-3 flex items-center gap-2">
          <span className="text-xs text-muted-foreground shrink-0">Endereço:</span>
          <code className="flex-1 font-mono text-xs lg:text-sm truncate text-primary">
            {dao.enderecoMultisig}
          </code>
          <CopyButton text={dao.enderecoMultisig} />
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline">
                <QrCode className="w-4 h-4 mr-1" /> QR Code
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Endereço da carteira</DialogTitle>
                <DialogDescription>
                  Escaneie para enviar Bitcoin à carteira multisig da família.
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col items-center py-4 gap-3">
                <FakeQR />
                <code className="font-mono text-xs text-muted-foreground break-all text-center max-w-xs">
                  {dao.enderecoMultisig}
                </code>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Investido</div>
          <div className="font-mono text-lg font-bold mt-1">{fmtBRL(totalInvestido)}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Lucro</div>
          <div className="font-mono text-lg font-bold text-[oklch(0.78_0.18_160)] mt-1">
            {fmtBRL(lucro)}
          </div>
          <div className="text-xs text-[oklch(0.78_0.18_160)] font-mono">+{lucroPct.toFixed(0)}%</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">BTC total</div>
          <div className="font-mono text-lg font-bold text-primary mt-1">{totalBTC.toFixed(6)}</div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4">
          <div className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Preço médio</div>
          <div className="font-mono text-lg font-bold mt-1">{fmtBRL(precoMedio)}</div>
        </div>
      </div>

      {/* Histórico de transações */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between flex-wrap gap-3">
          <h2 className="font-semibold text-lg">Histórico de transações</h2>
          <div className="inline-flex rounded-lg bg-card-alt p-1 text-xs font-medium">
            {(["todas", "entrada", "saida"] as const).map((f) => (
              <button
                key={f}
                onClick={() => { setFiltroTipo(f); setPagina(0); }}
                className={`px-3 py-1.5 rounded-md transition capitalize ${
                  filtroTipo === f ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {f === "todas" ? "Todas" : f === "entrada" ? "Entradas" : "Saídas"}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card-alt text-xs uppercase tracking-wide text-muted-foreground">
              <tr className="text-left">
                <th className="px-5 py-3 font-medium">Tipo</th>
                <th className="px-3 py-3 font-medium">Descrição</th>
                <th className="px-3 py-3 font-medium">Data</th>
                <th className="px-3 py-3 font-medium text-right">BTC</th>
                <th className="px-3 py-3 font-medium text-right">BRL</th>
                <th className="px-5 py-3 font-medium">Hash</th>
              </tr>
            </thead>
            <tbody>
              {txPagina.map((t) => (
                <tr key={t.id} className="border-t border-border hover:bg-card-alt/50">
                  <td className="px-5 py-3">
                    <div
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        t.tipo === "entrada"
                          ? "text-[oklch(0.78_0.18_160)]"
                          : "text-destructive"
                      }`}
                    >
                      {t.tipo === "entrada" ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                      {t.tipo === "entrada" ? "Entrada" : "Saída"}
                    </div>
                  </td>
                  <td className="px-3 py-3">{t.descricao}</td>
                  <td className="px-3 py-3 text-muted-foreground">{fmtData(t.data)}</td>
                  <td className="px-3 py-3 font-mono text-right">
                    {t.tipo === "entrada" ? "+" : "-"}
                    {t.btc.toFixed(6)}
                  </td>
                  <td className="px-3 py-3 font-mono text-right">{fmtBRL(t.brl)}</td>
                  <td className="px-5 py-3">
                    <div className="inline-flex items-center gap-1.5">
                      <code className="font-mono text-[11px] text-muted-foreground">
                        {truncate(t.hash, 6, 4)}
                      </code>
                      <CopyButton text={t.hash} />
                    </div>
                  </td>
                </tr>
              ))}
              {txPagina.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground">
                    Nenhuma transação nesta categoria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {totalPaginas > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-border text-xs">
            <span className="text-muted-foreground">
              Página {pagina + 1} de {totalPaginas}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => p - 1)}
              >
                Anterior
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={pagina >= totalPaginas - 1}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Segurança Multisig */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="w-6 h-6 text-primary" />
          <div>
            <h2 className="font-semibold text-lg">Segurança Multisig</h2>
            <p className="text-xs text-muted-foreground">
              Para mover qualquer valor, 2 das 3 chaves abaixo precisam assinar
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6 my-6">
          {signatarios.map((m, i) => (
            <div key={m.id} className="flex flex-col items-center gap-2">
              <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={56} />
              <div className="text-xs font-medium">{m.nome.split(" ")[0]}</div>
              <div className="text-[10px] text-[oklch(0.78_0.18_160)] font-medium">
                ✓ Verificada
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          {signatarios.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-3 bg-card-alt border border-border rounded-lg p-3 text-sm"
            >
              <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={32} />
              <div className="flex-1 min-w-0">
                <div className="font-medium">{m.nome}</div>
                <div className="text-[11px] text-muted-foreground font-mono truncate">
                  {m.chavePublica}
                </div>
              </div>
              <CopyButton text={m.chavePublica || ""} />
            </div>
          ))}
        </div>

        <div className="mt-5 bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-start gap-2 text-xs">
          <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
          <p>
            <strong className="text-destructive">Nunca compartilhe sua chave privada.</strong> O app
            nunca solicitará isso. Mantenha sua seed em local seguro e offline.
          </p>
        </div>
      </div>

      {/* Export */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h2 className="font-semibold text-lg mb-3">Exportar dados</h2>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant="outline"
            onClick={() => toast.info("Em desenvolvimento")}
          >
            <Download className="w-4 h-4 mr-1" /> Extrato CSV
          </Button>
          <Button
            variant="outline"
            onClick={() => toast.info("Em desenvolvimento")}
          >
            <Download className="w-4 h-4 mr-1" /> Relatório PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
