import { create } from "zustand";
import {
  daoInicial,
  membrosIniciais,
  propostasIniciais,
  transacoesIniciais,
  PRECO_BTC_BRL,
  type Membro,
  type Proposta,
  type Transacao,
  type Voto,
} from "./mock-data";

export type PixFrequencia = "diario" | "semanal" | "mensal";

export type PixAutoConfig = {
  ativo: boolean;
  frequencia: PixFrequencia;
  valor: number;
  chavePix: string;
};

export type PixEvento = {
  id: string;
  membroId: string;
  data: string;
  valorBRL: number;
  btcComprado: number;
  precoBTC: number;
  exchange: string;
  txid: string;
  hash: string;
  status: "processando" | "confirmado" | "falhou";
};

type State = {
  dao: typeof daoInicial;
  membros: Membro[];
  propostas: Proposta[];
  transacoes: Transacao[];
  usuarioLogadoId: string;
  pixAutos: Record<string, PixAutoConfig>;
  eventosPix: PixEvento[];
  addMembro: (m: Omit<Membro, "id" | "totalContribuido" | "btcAcumulado" | "status" | "entradaEm" | "iniciais" | "avatarCor"> & { iniciais?: string; avatarCor?: string }) => void;
  addProposta: (p: Omit<Proposta, "id" | "criadaEm" | "votos" | "status" | "prazoVotacao"> & { prazoDias?: number }) => void;
  votar: (propostaId: string, voto: Voto["voto"]) => void;
  setContribuicao: (membroId: string, valor: number) => void;
  setPixAuto: (membroId: string, cfg: PixAutoConfig) => void;
  simularEntradaPix: (membroId: string, valor?: number) => PixEvento;
};

const CORES = ["#F7931A", "#3B82F6", "#10B981", "#8B5CF6", "#EC4899", "#F59E0B"];

function randomHash(prefix = "0x") {
  return (
    prefix +
    Array.from({ length: 8 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join("") +
    "..."
  );
}

export const useStore = create<State>((set, get) => ({
  dao: daoInicial,
  membros: membrosIniciais,
  propostas: propostasIniciais,
  transacoes: transacoesIniciais,
  usuarioLogadoId: "1",

  addMembro: (m) => {
    const iniciais =
      m.iniciais ||
      m.nome
        .split(" ")
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase() ?? "")
        .join("");
    const cor = m.avatarCor || CORES[get().membros.length % CORES.length];
    const novo: Membro = {
      id: String(Date.now()),
      nome: m.nome,
      email: m.email,
      papel: m.papel,
      contribuicaoMensal: m.contribuicaoMensal,
      iniciais,
      avatarCor: cor,
      totalContribuido: 0,
      btcAcumulado: 0,
      status: "pendente",
      entradaEm: new Date().toISOString().slice(0, 10),
    };
    set({ membros: [...get().membros, novo] });
  },

  addProposta: (p) => {
    const dias = p.prazoDias ?? 7;
    const prazo = new Date();
    prazo.setDate(prazo.getDate() + dias);
    const proposta: Proposta = {
      id: String(Date.now()),
      titulo: p.titulo,
      descricao: p.descricao,
      valor: p.valor,
      valorBRL: p.valorBRL,
      proponente: p.proponente,
      status: "ativa",
      criadaEm: new Date().toISOString().slice(0, 10),
      prazoVotacao: prazo.toISOString().slice(0, 10),
      votos: [],
      tipo: p.tipo,
    };
    set({ propostas: [proposta, ...get().propostas] });
  },

  votar: (propostaId, voto) => {
    const uid = get().usuarioLogadoId;
    set({
      propostas: get().propostas.map((p) => {
        if (p.id !== propostaId) return p;
        const jaVotou = p.votos.find((v) => v.membroId === uid);
        if (jaVotou) return p;
        const novos = [...p.votos, { membroId: uid, voto, assinatura: randomHash() }];
        // 2-of-3 assinantes (membros admin + ativos com chave): id 1,2,3
        const sims = novos.filter((v) => v.voto === "sim" && ["1", "2", "3"].includes(v.membroId)).length;
        const naos = novos.filter((v) => v.voto === "nao" && ["1", "2", "3"].includes(v.membroId)).length;
        let status = p.status;
        if (sims >= 2) status = "aprovada";
        else if (naos >= 2) status = "rejeitada";
        return { ...p, votos: novos, status };
      }),
    });
  },

  setContribuicao: (membroId, valor) => {
    set({
      membros: get().membros.map((m) =>
        m.id === membroId ? { ...m, contribuicaoMensal: valor } : m,
      ),
    });
  },
}));
