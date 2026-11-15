import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Vote, Clock, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { fmtBRL, fmtBTC, fmtData, diasAte, truncate } from "@/lib/format";
import { PRECO_BTC_BRL, type Proposta } from "@/lib/mock-data";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/propostas")({
  head: () => ({
    meta: [
      { title: "Propostas — CryptoDAO Familiar" },
      { name: "description", content: "Propostas e votações da DAO." },
      { property: "og:title", content: "Propostas — CryptoDAO Familiar" },
      { property: "og:description", content: "Propostas e votações da DAO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PropostasPage,
});

function StatusBadge({ status }: { status: Proposta["status"] }) {
  if (status === "ativa")
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md bg-warning/20 text-warning">
        <span className="w-1.5 h-1.5 rounded-full bg-warning pulse-dot" /> Votação aberta
      </span>
    );
  if (status === "aprovada")
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-[oklch(0.71_0.16_160)]/15 text-[oklch(0.78_0.18_160)]">
        <Check size={12} /> Aprovada
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-destructive/15 text-destructive">
      <X size={12} /> Rejeitada
    </span>
  );
}

function ConfirmVoteModal({
  open,
  onClose,
  voto,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  voto: "sim" | "nao" | "abstenção" | null;
  onConfirm: () => void;
}) {
  const [txt, setTxt] = useState("");
  const label =
    voto === "sim" ? "SIM" : voto === "nao" ? "NÃO" : voto === "abstenção" ? "ABSTER-ME" : "";
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar voto: {label}</DialogTitle>
          <DialogDescription>
            Sua assinatura digital será registrada na blockchain. Esta ação é irreversível.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <Label>Digite CONFIRMAR para prosseguir</Label>
          <Input
            value={txt}
            onChange={(e) => setTxt(e.target.value)}
            placeholder="CONFIRMAR"
            className="mt-1.5 font-mono"
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            disabled={txt !== "CONFIRMAR"}
            onClick={() => {
              onConfirm();
              setTxt("");
            }}
          >
            Assinar e votar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PropostaCard({ proposta }: { proposta: Proposta }) {
  const { membros, usuarioLogadoId, votar } = useStore();
  const [expandida, setExpandida] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [votoPendente, setVotoPendente] = useState<"sim" | "nao" | "abstenção" | null>(null);

  const sims = proposta.votos.filter((v) => v.voto === "sim").length;
  const naos = proposta.votos.filter((v) => v.voto === "nao").length;
  const abs = proposta.votos.filter((v) => v.voto === "abstenção").length;
  const total = Math.max(1, proposta.votos.length);
  const meuVoto = proposta.votos.find((v) => v.membroId === usuarioLogadoId);
  const naoVotaram = membros.filter((m) => !proposta.votos.find((v) => v.membroId === m.id));
  const dias = diasAte(proposta.prazoVotacao);
  const aprovacaoAtingida = sims >= 2;
  const proponenteData = membros.find((m) => m.nome === proposta.proponente);

  return (
    <div className="card-hover bg-card border border-border rounded-xl p-5 hover:border-primary/30">
      <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
        <StatusBadge status={proposta.status} />
        <span className="text-xs text-muted-foreground">{fmtData(proposta.criadaEm)}</span>
      </div>
      <h3 className="text-lg font-semibold mb-2">{proposta.titulo}</h3>
      <p className="text-sm text-muted-foreground">
        {expandida || proposta.descricao.length < 140
          ? proposta.descricao
          : proposta.descricao.slice(0, 140) + "..."}{" "}
        {proposta.descricao.length >= 140 && (
          <button
            onClick={() => setExpandida((e) => !e)}
            className="text-primary hover:underline text-sm font-medium"
          >
            {expandida ? "ver menos" : "ver mais"}
          </button>
        )}
      </p>

      <div className="flex items-center gap-2 mt-4">
        {proponenteData ? (
          <Avatar iniciais={proponenteData.iniciais} cor={proponenteData.avatarCor} size={28} />
        ) : null}
        <div className="text-xs text-muted-foreground">
          <span className="text-foreground font-medium">{proposta.proponente}</span> propôs em{" "}
          {fmtData(proposta.criadaEm)}
        </div>
      </div>

      {proposta.valor > 0 && (
        <div className="mt-4 bg-card-alt border border-border rounded-lg p-3">
          <div className="text-xs text-muted-foreground">Valor solicitado</div>
          <div className="font-mono font-bold text-primary text-lg">
            {fmtBTC(proposta.valor)}{" "}
            <span className="text-muted-foreground text-sm font-normal">
              ≈ {fmtBRL(proposta.valorBRL)}
            </span>
          </div>
        </div>
      )}

      {proposta.status === "ativa" && (
        <div className="mt-4 bg-card-alt border border-border rounded-lg p-3 flex items-center gap-2">
          <Clock className="w-4 h-4 text-warning" />
          <span className="text-xs flex-1">
            Votação encerra em <strong>{dias} dias</strong> ({fmtData(proposta.prazoVotacao)})
          </span>
          <div className="w-24 h-1.5 bg-border rounded-full overflow-hidden">
            <div
              className="h-full bg-warning rounded-full"
              style={{ width: `${Math.max(5, Math.min(100, (dias / 14) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Painel de votos */}
      <div className="mt-5">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-muted-foreground font-medium">Votos</span>
          <span className="font-mono">{proposta.votos.length}/{membros.length}</span>
        </div>
        <div className="flex h-2.5 rounded-full overflow-hidden bg-card-alt">
          <div className="bg-[oklch(0.71_0.16_160)]" style={{ width: `${(sims / total) * 100}%` }} />
          <div className="bg-destructive" style={{ width: `${(naos / total) * 100}%` }} />
          <div className="bg-muted-foreground/40" style={{ width: `${(abs / total) * 100}%` }} />
        </div>
        <div className="flex gap-4 mt-2 text-xs font-mono">
          <span className="text-[oklch(0.78_0.18_160)]">SIM {sims}</span>
          <span className="text-destructive">NÃO {naos}</span>
          <span className="text-muted-foreground">ABS {abs}</span>
        </div>

        <div className="mt-4 space-y-2">
          {proposta.votos.map((v) => {
            const m = membros.find((mm) => mm.id === v.membroId);
            if (!m) return null;
            const cor =
              v.voto === "sim"
                ? "text-[oklch(0.78_0.18_160)]"
                : v.voto === "nao"
                  ? "text-destructive"
                  : "text-muted-foreground";
            return (
              <div key={v.membroId} className="flex items-center gap-3 text-sm">
                <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={28} />
                <span className="flex-1 truncate">{m.nome}</span>
                <span className={`text-xs font-bold uppercase ${cor}`}>{v.voto}</span>
                <span className="text-[10px] font-mono text-muted-foreground">{truncate(v.assinatura, 6, 4)}</span>
              </div>
            );
          })}
          {proposta.status === "ativa" &&
            naoVotaram.map((m) => (
              <div key={m.id} className="flex items-center gap-3 text-sm opacity-60">
                <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={28} />
                <span className="flex-1 truncate">{m.nome}</span>
                <span className="text-[10px] font-semibold uppercase text-muted-foreground px-2 py-0.5 rounded bg-card-alt">
                  Pendente
                </span>
              </div>
            ))}
        </div>

        {aprovacaoAtingida && proposta.status === "ativa" && (
          <div className="mt-4 bg-[oklch(0.71_0.16_160)]/10 border border-[oklch(0.71_0.16_160)]/30 text-[oklch(0.78_0.18_160)] text-xs font-medium rounded-lg p-3 inline-flex items-center gap-2 w-full">
            <Check size={14} /> Aprovação atingida — aguardando execução
          </div>
        )}

        {proposta.status === "ativa" && !meuVoto && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            <Button
              className="bg-[oklch(0.71_0.16_160)] hover:bg-[oklch(0.71_0.16_160)]/90 text-white"
              onClick={() => { setVotoPendente("sim"); setConfirmOpen(true); }}
            >
              <Check className="w-4 h-4 mr-1" /> Votar SIM
            </Button>
            <Button
              variant="destructive"
              onClick={() => { setVotoPendente("nao"); setConfirmOpen(true); }}
            >
              <X className="w-4 h-4 mr-1" /> Votar NÃO
            </Button>
            <Button
              variant="outline"
              onClick={() => { setVotoPendente("abstenção"); setConfirmOpen(true); }}
            >
              Abster-me
            </Button>
          </div>
        )}

        {meuVoto && (
          <div className="mt-4 bg-card-alt border border-border rounded-lg p-3 text-sm">
            <div className="font-medium">✓ Você votou: {meuVoto.voto.toUpperCase()}</div>
            <div className="font-mono text-[11px] text-muted-foreground mt-1">
              assinatura: {meuVoto.assinatura}
            </div>
          </div>
        )}

        {proposta.status === "aprovada" && (
          <div className="mt-4 bg-card-alt border border-border rounded-lg p-3 space-y-2">
            <div className="text-xs font-semibold uppercase text-muted-foreground">
              Execução multisig
            </div>
            <div className="text-xs">
              {proposta.votos.filter((v) => v.voto === "sim").length} assinaturas coletadas · 2 requeridas
            </div>
            <div className="font-mono text-[11px] text-primary">
              tx hash: 0x{Math.random().toString(16).slice(2, 18)}...
            </div>
          </div>
        )}
      </div>

      <ConfirmVoteModal
        open={confirmOpen}
        voto={votoPendente}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          if (votoPendente) {
            votar(proposta.id, votoPendente);
            toast.success(`Voto ${votoPendente.toUpperCase()} registrado`);
          }
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}

function NovaPropostaModal() {
  const { addProposta, membros, usuarioLogadoId } = useStore();
  const user = membros.find((m) => m.id === usuarioLogadoId)!;
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    titulo: "",
    descricao: "",
    tipo: "Retirada de fundos",
    valorBRL: 0,
    prazoDias: 7,
  });

  function submit() {
    if (!form.titulo || !form.descricao) {
      toast.error("Preencha título e descrição");
      return;
    }
    const isRetirada = form.tipo === "Retirada de fundos";
    addProposta({
      titulo: form.titulo,
      descricao: form.descricao,
      valor: isRetirada ? form.valorBRL / PRECO_BTC_BRL : 0,
      valorBRL: isRetirada ? form.valorBRL : 0,
      proponente: user.nome,
      tipo: form.tipo,
      prazoDias: form.prazoDias,
    });
    toast.success("Proposta publicada");
    setOpen(false);
    setForm({ titulo: "", descricao: "", tipo: "Retirada de fundos", valorBRL: 0, prazoDias: 7 });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="w-4 h-4 mr-1" /> Nova proposta</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova proposta</DialogTitle>
          <DialogDescription>Submeta uma proposta para votação da DAO.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Título</Label>
            <Input
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              placeholder="Ex: Comprar mesa nova"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label>Descrição detalhada</Label>
            <Textarea
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              placeholder="Explique a proposta..."
              rows={4}
              className="mt-1.5"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tipo</Label>
              <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v })}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Retirada de fundos">Retirada de fundos</SelectItem>
                  <SelectItem value="Mudança de regra">Mudança de regra</SelectItem>
                  <SelectItem value="Convite de membro">Convite de membro</SelectItem>
                  <SelectItem value="Outro">Outro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Prazo de votação</Label>
              <Select
                value={String(form.prazoDias)}
                onValueChange={(v) => setForm({ ...form, prazoDias: Number(v) })}
              >
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="3">3 dias</SelectItem>
                  <SelectItem value="5">5 dias</SelectItem>
                  <SelectItem value="7">7 dias</SelectItem>
                  <SelectItem value="14">14 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {form.tipo === "Retirada de fundos" && (
            <div>
              <Label>Valor (R$)</Label>
              <Input
                type="number"
                value={form.valorBRL}
                onChange={(e) => setForm({ ...form, valorBRL: Number(e.target.value) || 0 })}
                className="mt-1.5"
              />
              <p className="text-xs text-muted-foreground mt-1.5 font-mono">
                ≈ {(form.valorBRL / PRECO_BTC_BRL).toFixed(6)} BTC
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button className="w-full" onClick={submit}>Publicar proposta</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PropostasPage() {
  const { propostas } = useStore();
  const [filtro, setFiltro] = useState<"todas" | "ativa" | "aprovada" | "rejeitada">("todas");
  const filtradas = filtro === "todas" ? propostas : propostas.filter((p) => p.status === filtro);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Vote className="w-7 h-7 text-primary" />
          <h1 className="text-2xl lg:text-3xl font-bold">Propostas e Votações</h1>
        </div>
        <NovaPropostaModal />
      </div>

      <Tabs value={filtro} onValueChange={(v) => setFiltro(v as any)}>
        <TabsList className="bg-card border border-border">
          <TabsTrigger value="todas">Todas</TabsTrigger>
          <TabsTrigger value="ativa">Ativas</TabsTrigger>
          <TabsTrigger value="aprovada">Aprovadas</TabsTrigger>
          <TabsTrigger value="rejeitada">Rejeitadas</TabsTrigger>
        </TabsList>
        <TabsContent value={filtro} className="mt-5 space-y-4">
          {filtradas.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <Vote className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Nenhuma proposta nesta categoria.</p>
            </div>
          ) : (
            filtradas.map((p) => <PropostaCard key={p.id} proposta={p} />)
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
