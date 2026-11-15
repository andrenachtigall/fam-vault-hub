import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Shield, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { fmtBRL, fmtBTC, fmtData, truncate } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import type { Membro } from "@/lib/mock-data";

export const Route = createFileRoute("/membros")({
  head: () => ({
    meta: [
      { title: "Membros — CryptoDAO Familiar" },
      { name: "description", content: "Gerencie os membros da sua DAO familiar." },
      { property: "og:title", content: "Membros — CryptoDAO Familiar" },
      { property: "og:description", content: "Gerencie os membros da sua DAO familiar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MembrosPage,
});

function PapelBadge({ papel }: { papel: Membro["papel"] }) {
  const map = {
    Admin: "bg-primary/15 text-primary",
    Membro: "bg-secondary/15 text-secondary",
    Observador: "bg-muted text-muted-foreground",
  } as const;
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${map[papel]}`}>
      {papel}
    </span>
  );
}

function MembroCard({ membro, totalBTC }: { membro: Membro; totalBTC: number }) {
  const [open, setOpen] = useState(false);
  const pct = (membro.btcAcumulado / totalBTC) * 100;
  return (
    <div className="card-hover bg-card border border-border rounded-xl p-5 hover:border-primary/30">
      <div className="flex items-start gap-4">
        <Avatar iniciais={membro.iniciais} cor={membro.avatarCor} size={56} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold truncate">{membro.nome}</h3>
            <PapelBadge papel={membro.papel} />
            {membro.status === "pendente" && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-warning/20 text-warning">
                Aguardando confirmação
              </span>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-muted-foreground">Contribuição mensal</div>
              <div className="font-mono font-semibold mt-0.5">{fmtBRL(membro.contribuicaoMensal)}</div>
            </div>
            <div>
              <div className="text-muted-foreground">BTC acumulado</div>
              <div className="font-mono font-semibold text-primary mt-0.5">{fmtBTC(membro.btcAcumulado)}</div>
            </div>
          </div>
          <div className="mt-3">
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="text-muted-foreground">Participação no fundo</span>
              <span className="font-mono">{pct.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 bg-card-alt rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="text-xs text-muted-foreground mt-3">
            Membro desde {fmtData(membro.entradaEm)}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? "Ocultar detalhes" : "Ver detalhes"}
          </Button>
          {open && (
            <div className="mt-4 pt-4 border-t border-border space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total contribuído:</span>
                <span className="font-mono">{fmtBRL(membro.totalContribuido)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Email:</span>
                <span>{membro.email}</span>
              </div>
              {membro.chavePublica && (
                <div className="flex justify-between items-center gap-2">
                  <span className="text-muted-foreground">Chave pública:</span>
                  <span className="font-mono text-[11px]">{truncate(membro.chavePublica, 8, 6)}</span>
                  <CopyButton text={membro.chavePublica} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InviteModal() {
  const { addMembro } = useStore();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"form" | "link">("form");
  const [link, setLink] = useState("");
  const [form, setForm] = useState({
    nome: "",
    email: "",
    papel: "Membro" as Membro["papel"],
    contribuicaoMensal: 300,
  });

  function reset() {
    setStep("form");
    setForm({ nome: "", email: "", papel: "Membro", contribuicaoMensal: 300 });
  }

  function gerar() {
    if (!form.nome || !form.email) {
      toast.error("Preencha nome e email");
      return;
    }
    const id = Math.random().toString(36).slice(2, 10);
    setLink(`https://cryptodao.app/convite/${id}`);
    setStep("link");
  }

  function confirmar() {
    addMembro(form);
    toast.success(`Convite enviado para ${form.nome}`);
    setOpen(false);
    setTimeout(reset, 300);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setTimeout(reset, 300); }}>
      <DialogTrigger asChild>
        <Button><Plus className="w-4 h-4 mr-1" /> Convidar membro</Button>
      </DialogTrigger>
      <DialogContent>
        {step === "form" ? (
          <>
            <DialogHeader>
              <DialogTitle>Convidar novo membro</DialogTitle>
              <DialogDescription>
                Envie um convite para que um familiar entre na sua DAO.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <Label>Nome completo</Label>
                <Input
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex: João Silva"
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="joao@email.com"
                  className="mt-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Papel</Label>
                  <Select
                    value={form.papel}
                    onValueChange={(v) => setForm({ ...form, papel: v as Membro["papel"] })}
                  >
                    <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Admin">Admin</SelectItem>
                      <SelectItem value="Membro">Membro</SelectItem>
                      <SelectItem value="Observador">Observador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Contribuição (R$)</Label>
                  <Input
                    type="number"
                    value={form.contribuicaoMensal}
                    onChange={(e) =>
                      setForm({ ...form, contribuicaoMensal: Number(e.target.value) })
                    }
                    className="mt-1.5"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button className="w-full" onClick={gerar}>Gerar link de convite</Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Convite gerado ✓</DialogTitle>
              <DialogDescription>
                Compartilhe este link com {form.nome} para confirmar a entrada.
              </DialogDescription>
            </DialogHeader>
            <div className="my-4 bg-card-alt border border-border rounded-lg p-3 flex items-center gap-2">
              <code className="flex-1 font-mono text-xs text-primary truncate">{link}</code>
              <CopyButton text={link} />
            </div>
            <DialogFooter>
              <Button className="w-full" onClick={confirmar}>
                Confirmar e adicionar à lista
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function MembrosPage() {
  const { membros, dao } = useStore();
  const totalBTC = membros.reduce((s, m) => s + m.btcAcumulado, 0) || dao.totalBTC;
  const signatarios = membros.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl lg:text-3xl font-bold">Membros da DAO</h1>
          <span className="px-2.5 py-1 rounded-full bg-card-alt text-xs font-semibold">
            {membros.length}
          </span>
        </div>
        <InviteModal />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {membros.map((m) => (
          <MembroCard key={m.id} membro={m} totalBTC={totalBTC} />
        ))}
      </div>

      {/* Configuração Multisig */}
      <div className="bg-card border border-border rounded-xl p-5 bg-bitcoin-watermark">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-lg">Configuração Multisig</h2>
            <p className="text-xs text-muted-foreground">
              {dao.multisigConfig === "2-de-3"
                ? "2 de 3 assinaturas necessárias para movimentar fundos"
                : dao.multisigConfig}
            </p>
          </div>
        </div>

        <div className="space-y-3 mb-5">
          {signatarios.map((m) => (
            <div key={m.id} className="flex items-center gap-3 bg-card-alt border border-border rounded-lg p-3">
              <Avatar iniciais={m.iniciais} cor={m.avatarCor} size={36} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{m.nome}</div>
                <div className="text-xs text-muted-foreground font-mono">
                  {m.chavePublica && truncate(m.chavePublica, 10, 6)}
                </div>
              </div>
              <div className="text-xs font-medium text-[oklch(0.78_0.18_160)] inline-flex items-center gap-1">
                <Check size={14} /> Chave registrada
              </div>
            </div>
          ))}
        </div>

        <div className="bg-background border border-border rounded-lg p-3 flex items-center gap-2">
          <span className="text-xs text-muted-foreground shrink-0">Endereço:</span>
          <code className="flex-1 font-mono text-xs truncate text-primary">
            {dao.enderecoMultisig}
          </code>
          <CopyButton text={dao.enderecoMultisig} />
        </div>

        <Button variant="outline" size="sm" className="mt-4" disabled title="Em desenvolvimento">
          Ver no Explorer
        </Button>
      </div>
    </div>
  );
}
