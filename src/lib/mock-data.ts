// Mock data for CryptoDAO Familiar
// TODO: Replace with real API calls when backend is integrated

export const PRECO_BTC_BRL = 352000;

export type Membro = {
  id: string;
  nome: string;
  papel: "Admin" | "Membro" | "Observador";
  avatarCor: string;
  iniciais: string;
  contribuicaoMensal: number;
  totalContribuido: number;
  btcAcumulado: number;
  status: "ativo" | "pendente";
  entradaEm: string;
  email: string;
  chavePublica?: string;
};

export type Voto = {
  membroId: string;
  voto: "sim" | "nao" | "abstenção";
  assinatura: string;
};

export type Proposta = {
  id: string;
  titulo: string;
  descricao: string;
  valor: number;
  valorBRL: number;
  proponente: string;
  status: "ativa" | "aprovada" | "rejeitada";
  criadaEm: string;
  prazoVotacao: string;
  votos: Voto[];
  tipo?: string;
};

export type Transacao = {
  id: string;
  tipo: "entrada" | "saida";
  descricao: string;
  btc: number;
  brl: number;
  data: string;
  hash: string;
};

export const daoInicial = {
  nome: "Família Silva DAO",
  criadaEm: "2024-01-15",
  multisigConfig: "2-de-3",
  enderecoMultisig: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
  totalBTC: 0.847293,
  totalBRL: 298450.0,
  rendimentoPercentual: 127.4,
  proximoAporte: "2025-07-01",
};

export const membrosIniciais: Membro[] = [
  {
    id: "1",
    nome: "Carlos Silva",
    papel: "Admin",
    avatarCor: "#F7931A",
    iniciais: "CS",
    contribuicaoMensal: 500,
    totalContribuido: 6000,
    btcAcumulado: 0.31,
    status: "ativo",
    entradaEm: "2024-01-15",
    email: "carlos@email.com",
    chavePublica: "02a3b4c5d6e7f8091a2b3c4d5e6f7081",
  },
  {
    id: "2",
    nome: "Maria Silva",
    papel: "Membro",
    avatarCor: "#3B82F6",
    iniciais: "MS",
    contribuicaoMensal: 400,
    totalContribuido: 4800,
    btcAcumulado: 0.248,
    status: "ativo",
    entradaEm: "2024-01-15",
    email: "maria@email.com",
    chavePublica: "03b4c5d6e7f8091a2b3c4d5e6f70819a",
  },
  {
    id: "3",
    nome: "Pedro Silva",
    papel: "Membro",
    avatarCor: "#10B981",
    iniciais: "PS",
    contribuicaoMensal: 300,
    totalContribuido: 3600,
    btcAcumulado: 0.186,
    status: "ativo",
    entradaEm: "2024-02-01",
    email: "pedro@email.com",
    chavePublica: "04c5d6e7f8091a2b3c4d5e6f70819ab2",
  },
  {
    id: "4",
    nome: "Ana Souza",
    papel: "Observador",
    avatarCor: "#8B5CF6",
    iniciais: "AS",
    contribuicaoMensal: 200,
    totalContribuido: 2400,
    btcAcumulado: 0.103,
    status: "ativo",
    entradaEm: "2024-03-10",
    email: "ana@email.com",
  },
];

export const historicoBTC = [
  { mes: "Jan/24", btcTotal: 0.045, brlAportado: 1200, btcComprado: 0.045, precoBTC: 26666 },
  { mes: "Fev/24", btcTotal: 0.098, brlAportado: 1400, btcComprado: 0.053, precoBTC: 26415 },
  { mes: "Mar/24", btcTotal: 0.162, brlAportado: 1400, btcComprado: 0.064, precoBTC: 21875 },
  { mes: "Abr/24", btcTotal: 0.231, brlAportado: 1400, btcComprado: 0.069, precoBTC: 20289 },
  { mes: "Mai/24", btcTotal: 0.308, brlAportado: 1400, btcComprado: 0.077, precoBTC: 18181 },
  { mes: "Jun/24", btcTotal: 0.396, brlAportado: 1400, btcComprado: 0.088, precoBTC: 15909 },
  { mes: "Jul/24", btcTotal: 0.492, brlAportado: 1400, btcComprado: 0.096, precoBTC: 14583 },
  { mes: "Ago/24", btcTotal: 0.581, brlAportado: 1400, btcComprado: 0.089, precoBTC: 15730 },
  { mes: "Set/24", btcTotal: 0.654, brlAportado: 1400, btcComprado: 0.073, precoBTC: 19178 },
  { mes: "Out/24", btcTotal: 0.718, brlAportado: 1400, btcComprado: 0.064, precoBTC: 21875 },
  { mes: "Nov/24", btcTotal: 0.779, brlAportado: 1400, btcComprado: 0.061, precoBTC: 22950 },
  { mes: "Dez/24", btcTotal: 0.847, brlAportado: 1400, btcComprado: 0.068, precoBTC: 20588 },
];

export const propostasIniciais: Proposta[] = [
  {
    id: "1",
    titulo: "Retirada para reforma da casa",
    descricao:
      "Proposta para retirar R$ 20.000 em BTC para custear a reforma da sala e cozinha da casa da família.",
    valor: 0.058,
    valorBRL: 20440,
    proponente: "Carlos Silva",
    status: "ativa",
    criadaEm: "2024-12-20",
    prazoVotacao: "2025-01-05",
    votos: [
      { membroId: "1", voto: "sim", assinatura: "0x7f3a8b9c..." },
      { membroId: "2", voto: "sim", assinatura: "0x9b2c1d4e..." },
      { membroId: "3", voto: "nao", assinatura: "0x4d1e2f3a..." },
    ],
  },
  {
    id: "2",
    titulo: "Aumentar aporte mensal para R$ 2.000",
    descricao:
      "Proposta de aumentar o aporte coletivo mensal de R$ 1.400 para R$ 2.000 a partir de fevereiro de 2025, distribuído proporcionalmente.",
    valor: 0,
    valorBRL: 0,
    proponente: "Maria Silva",
    status: "ativa",
    criadaEm: "2024-12-22",
    prazoVotacao: "2025-01-08",
    votos: [{ membroId: "2", voto: "sim", assinatura: "0x3c8f1a2b..." }],
  },
  {
    id: "3",
    titulo: "Compra de notebook para Pedro (faculdade)",
    descricao:
      "Pedro vai iniciar a faculdade e precisamos de um notebook. Proposta de retirar R$ 5.000 do fundo para essa finalidade.",
    valor: 0.0142,
    valorBRL: 5000,
    proponente: "Carlos Silva",
    status: "aprovada",
    criadaEm: "2024-11-10",
    prazoVotacao: "2024-11-20",
    votos: [
      { membroId: "1", voto: "sim", assinatura: "0x1a2b3c4d..." },
      { membroId: "2", voto: "sim", assinatura: "0x3c4d5e6f..." },
      { membroId: "3", voto: "sim", assinatura: "0x5e6f7081..." },
      { membroId: "4", voto: "abstenção", assinatura: "0x70819ab2..." },
    ],
  },
  {
    id: "4",
    titulo: "Viagem de férias em família — julho 2025",
    descricao:
      "Proposta de usar R$ 15.000 do fundo para viagem familiar a Fernando de Noronha em julho de 2025.",
    valor: 0.043,
    valorBRL: 15000,
    proponente: "Ana Souza",
    status: "rejeitada",
    criadaEm: "2024-10-05",
    prazoVotacao: "2024-10-15",
    votos: [
      { membroId: "1", voto: "nao", assinatura: "0x9i0j1k2l..." },
      { membroId: "2", voto: "nao", assinatura: "0x1k2l3m4n..." },
      { membroId: "3", voto: "sim", assinatura: "0x3m4n5o6p..." },
      { membroId: "4", voto: "sim", assinatura: "0x5o6p7q8r..." },
    ],
  },
];

export const transacoesIniciais: Transacao[] = [
  {
    id: "t1",
    tipo: "entrada",
    descricao: "DCA mensal — Dezembro 2024",
    btc: 0.068,
    brl: 1400,
    data: "2024-12-01",
    hash: "3a1b2c3d4e5f6789abcdef0123456789",
  },
  {
    id: "t2",
    tipo: "saida",
    descricao: "Notebook Pedro (proposta aprovada)",
    btc: 0.0142,
    brl: 5000,
    data: "2024-11-25",
    hash: "7g8h9i0j1k2l3456abcdef0123456789",
  },
  {
    id: "t3",
    tipo: "entrada",
    descricao: "DCA mensal — Novembro 2024",
    btc: 0.061,
    brl: 1400,
    data: "2024-11-01",
    hash: "9m0n1o2p3q4r5678abcdef0123456789",
  },
  {
    id: "t4",
    tipo: "entrada",
    descricao: "DCA mensal — Outubro 2024",
    btc: 0.064,
    brl: 1400,
    data: "2024-10-01",
    hash: "5s6t7u8v9w0x1234abcdef0123456789",
  },
  {
    id: "t5",
    tipo: "entrada",
    descricao: "DCA mensal — Setembro 2024",
    btc: 0.073,
    brl: 1400,
    data: "2024-09-01",
    hash: "1a2b3c4d5e6f7890abcdef0123456789",
  },
  {
    id: "t6",
    tipo: "entrada",
    descricao: "DCA mensal — Agosto 2024",
    btc: 0.089,
    brl: 1400,
    data: "2024-08-01",
    hash: "2b3c4d5e6f70912abcdef0123456789a",
  },
];
