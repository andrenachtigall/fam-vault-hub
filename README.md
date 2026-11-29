# Family Vault DAO

# Prompt para o Lovable — CryptoDAO Familiar

Cole o texto abaixo diretamente no Lovable:

---

## PROMPT COMPLETO:

Crie um aplicativo web completo chamado **CryptoDAO Familiar** — uma plataforma de poupança coletiva em Bitcoin para famílias. O app simula (com dados mockados/locais) todas as funcionalidades reais de uma DAO familiar com multisig Bitcoin, DCA automático e governança por votação. É um MVP funcional com UI/UX polida e profissional.

---

## STACK TÉCNICA

- React + TypeScript + Vite
- Tailwind CSS para estilos
- shadcn/ui para componentes base
- Recharts para gráficos
- React Router para navegação entre páginas
- Zustand para gerenciamento de estado global
- Lucide React para ícones
- date-fns para formatação de datas
- Todos os dados são mockados em memória (sem backend real) — simule tudo com useState/Zustand + dados fictícios

---

## IDENTIDADE VISUAL

**Nome do app:** CryptoDAO Familiar  
**Tagline:** "O futuro da família começa hoje, em Bitcoin."

**Paleta de cores:**
- Fundo principal: `#0A0E1A` (azul escuro profundo, quase preto)
- Fundo de cards: `#111827`
- Fundo de cards secundários: `#1C2537`
- Acento primário: `#F7931A` (laranja Bitcoin)
- Acento secundário: `#3B82F6` (azul elétrico)
- Verde sucesso: `#10B981`
- Vermelho perigo: `#EF4444`
- Texto principal: `#F9FAFB`
- Texto secundário: `#9CA3AF`
- Bordas: `#1F2D45`

**Tipografia:**
- Fonte principal: `Inter` (via Google Fonts)
- Fonte de números/valores financeiros: `JetBrains Mono` (via Google Fonts)
- Headings: peso 700, texto branco
- Labels: peso 500, texto secundário

**Estética geral:**
- Dark mode exclusivo (sem toggle de tema)
- Cards com borda `1px solid #1F2D45` e `border-radius: 12px`
- Efeito de brilho sutil laranja no hover de elementos clicáveis (`box-shadow: 0 0 12px rgba(247, 147, 26, 0.15)`)
- Ícone Bitcoin (₿) decorativo em backgrounds com `opacity: 0.03` em tamanho grande
- Animações suaves (transition 200ms ease) em todos os elementos interativos
- Avatar de membro: círculo colorido com iniciais do nome

---

## ESTRUTURA DE PÁGINAS E NAVEGAÇÃO

O app tem **5 páginas principais** acessadas por uma sidebar lateral fixa no desktop (e bottom navigation no mobile):

1. **Dashboard** (`/`) — visão geral da DAO
2. **Membros** (`/membros`) — gerenciar membros da família
3. **Contribuições** (`/contribuicoes`) — histórico e DCA
4. **Propostas** (`/propostas`) — votações e governança
5. **Carteira** (`/carteira`) — saldo, endereço multisig e transações

---

## DADOS MOCKADOS INICIAIS

Use estes dados fixos como estado inicial do Zustand:

```typescript
// DAO
const dao = {
  nome: "Família Silva DAO",
  criadaEm: "2024-01-15",
  multisigConfig: "2-de-3",
  enderecoMultisig: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
  totalBTC: 0.847293,
  totalBRL: 298450.00,
  rendimentoPercentual: 127.4,
  proximoAporte: "2025-07-01"
}

// Membros
const membros = [
  { id: "1", nome: "Carlos Silva", papel: "Admin", avatarCor: "#F7931A", iniciais: "CS", contribuicaoMensal: 500, totalContribuido: 6000, btcAcumulado: 0.31, status: "ativo", entradaEm: "2024-01-15", email: "carlos@email.com" },
  { id: "2", nome: "Maria Silva", papel: "Membro", avatarCor: "#3B82F6", iniciais: "MS", contribuicaoMensal: 400, totalContribuido: 4800, btcAcumulado: 0.248, status: "ativo", entradaEm: "2024-01-15", email: "maria@email.com" },
  { id: "3", nome: "Pedro Silva", papel: "Membro", avatarCor: "#10B981", iniciais: "PS", contribuicaoMensal: 300, totalContribuido: 3600, btcAcumulado: 0.186, status: "ativo", entradaEm: "2024-02-01", email: "pedro@email.com" },
  { id: "4", nome: "Ana Souza", papel: "Observador", avatarCor: "#8B5CF6", iniciais: "AS", contribuicaoMensal: 200, totalContribuido: 2400, btcAcumulado: 0.103, status: "ativo", entradaEm: "2024-03-10", email: "ana@email.com" }
]

// Histórico de aportes mensais (últimos 12 meses)
const historicoBTC = [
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
]

// Propostas
const propostas = [
  {
    id: "1", titulo: "Retirada para reforma da casa", descricao: "Proposta para retirar R$ 20.000 em BTC para custear a reforma da sala e cozinha da casa da família.", valor: 0.058, valorBRL: 20440, proponente: "Carlos Silva", status: "ativa", criadaEm: "2024-12-20", prazoVotacao: "2025-01-05",
    votos: [
      { membroId: "1", voto: "sim", assinatura: "0x7f3a..." },
      { membroId: "2", voto: "sim", assinatura: "0x9b2c..." },
      { membroId: "3", voto: "nao", assinatura: "0x4d1e..." },
    ]
  },
  {
    id: "2", titulo: "Aumentar aporte mensal para R$ 2.000", descricao: "Proposta de aumentar o aporte coletivo mensal de R$ 1.400 para R$ 2.000 a partir de fevereiro de 2025, distribuído proporcionalmente.", valor: 0, valorBRL: 0, proponente: "Maria Silva", status: "ativa", criadaEm: "2024-12-22", prazoVotacao: "2025-01-08",
    votos: [
      { membroId: "2", voto: "sim", assinatura: "0x3c8f..." },
    ]
  },
  {
    id: "3", titulo: "Compra de notebook para Pedro (faculdade)", descricao: "Pedro vai iniciar a faculdade e precisamos de um notebook. Proposta de retirar R$ 5.000 do fundo para essa finalidade.", valor: 0.0142, valorBRL: 5000, proponente: "Carlos Silva", status: "aprovada", criadaEm: "2024-11-10", prazoVotacao: "2024-11-20",
    votos: [
      { membroId: "1", voto: "sim", assinatura: "0x1a2b..." },
      { membroId: "2", voto: "sim", assinatura: "0x3c4d..." },
      { membroId: "3", voto: "sim", assinatura: "0x5e6f..." },
      { membroId: "4", voto: "abstenção", assinatura: "0x7g8h..." },
    ]
  },
  {
    id: "4", titulo: "Viagem de férias em família — julho 2025", descricao: "Proposta de usar R$ 15.000 do fundo para viagem familiar a Fernando de Noronha em julho de 2025.", valor: 0.043, valorBRL: 15000, proponente: "Ana Souza", status: "rejeitada", criadaEm: "2024-10-05", prazoVotacao: "2024-10-15",
    votos: [
      { membroId: "1", voto: "nao", assinatura: "0x9i0j..." },
      { membroId: "2", voto: "nao", assinatura: "0x1k2l..." },
      { membroId: "3", voto: "sim", assinatura: "0x3m4n..." },
      { membroId: "4", voto: "sim", assinatura: "0x5o6p..." },
    ]
  }
]

// Transações na carteira
const transacoes = [
  { id: "t1", tipo: "entrada", descricao: "DCA mensal — Dezembro 2024", btc: 0.068, brl: 1400, data: "2024-12-01", hash: "3a1b2c3d4e5f..." },
  { id: "t2", tipo: "saida", descricao: "Notebook Pedro (proposta aprovada)", btc: 0.0142, brl: 5000, data: "2024-11-25", hash: "7g8h9i0j1k2l..." },
  { id: "t3", tipo: "entrada", descricao: "DCA mensal — Novembro 2024", btc: 0.061, brl: 1400, data: "2024-11-01", hash: "9m0n1o2p3q4r..." },
  { id: "t4", tipo: "entrada", descricao: "DCA mensal — Outubro 2024", btc: 0.064, brl: 1400, data: "2024-10-01", hash: "5s6t7u8v9w0x..." },
]
```

---

## PÁGINA 1 — DASHBOARD (`/`)

**Layout:** Topo com saudação + nome da DAO. Abaixo, grid de métricas. Depois gráfico. Depois atividade recente.

**Componentes:**

**Header da DAO:**
- Nome da DAO em destaque: "Família Silva DAO" com ícone de escudo
- Subtítulo: "Multisig 2-de-3 · 4 membros · Ativa desde jan/2024"
- Badge verde pulsante: "● Ativa"

**Cards de métricas (grid 2x2):**
1. **Saldo Total em BTC** — valor em fonte mono laranja grande (`0.847293 BTC`), abaixo em cinza: `≈ R$ 298.450`
2. **Rentabilidade** — `+127,4%` em verde, subtítulo: "desde o primeiro aporte"
3. **Aporte Mensal** — `R$ 1.400 / mês`, subtítulo: "próximo em 01/jul"
4. **Membros Ativos** — `4 membros`, subtítulo: "2 admins · 2 membros"

**Gráfico de evolução:**
- Título: "Crescimento do patrimônio em BTC"
- Gráfico de área (Recharts AreaChart) com os 12 meses do histórico
- Eixo X: meses, Eixo Y: BTC acumulado
- Cor da área: laranja (`#F7931A`) com fill opacity 0.15
- Linha da área: `#F7931A` stroke 2px
- Tooltip customizado mostrando: BTC total, valor em BRL, preço médio de compra naquele mês
- Toggle de período: "6M" / "12M" (filtra os dados do gráfico)

**Distribuição por membro (mini seção):**
- Título: "Participação por membro"
- Lista horizontal com avatar + nome + barra de progresso proporcional + % de participação
- Calcule o % de cada membro baseado no btcAcumulado

**Atividade recente:**
- Título: "Últimas movimentações"
- Lista das últimas 4 transações (das transacoes mockadas)
- Cada item: ícone (seta verde pra cima = entrada, seta vermelha pra baixo = saída) + descrição + data + valor em BTC e BRL

---

## PÁGINA 2 — MEMBROS (`/membros`)

**Header:**
- Título "Membros da DAO" + contador badge
- Botão primário "Convidar membro" (abre modal)

**Lista de membros (cards):**
Para cada membro, card com:
- Avatar circular colorido com iniciais (cor do membro nos dados)
- Nome + papel (badge: Admin = laranja, Membro = azul, Observador = cinza)
- Linha: "Contribuição mensal: R$ X"
- Linha: "BTC acumulado: X.XXX BTC"
- Linha: "Membro desde: mês/ano"
- Mini barra de progresso mostrando participação relativa no fundo total
- Botão secundário "Ver detalhes" que expande o card mostrando:
  - Total contribuído em BRL
  - Total de meses contribuindo
  - Email
  - Hash da chave pública (mockado): `02a3b4c5...` com botão copiar

**Modal "Convidar membro":**
- Campos: Nome completo, Email, Papel (select: Admin / Membro / Observador), Contribuição mensal (R$)
- Botão "Gerar link de convite"
- Após submit: mostra um link falso `https://cryptodao.app/convite/xK9mP2qR` com botão copiar e mensagem de sucesso
- Ao "confirmar", adiciona o membro ao estado com status "pendente" e badge amarelo "Aguardando confirmação"

**Seção "Configuração Multisig":**
- Card separado explicando a configuração atual: "2 de 3 assinaturas necessárias para movimentar fundos"
- Mostra os 3 membros com permissão de assinatura com avatar + nome + status de chave ("✓ Chave registrada")
- Endereço multisig completo com botão copiar
- Botão "Ver no Explorer" (link falso/desabilitado com tooltip "Em desenvolvimento")

---

## PÁGINA 3 — CONTRIBUIÇÕES (`/contribuicoes`)

**Header com resumo:**
- Cards: Total aportado coletivo (R$ 16.800), Total em BTC (0.847 BTC), Preço médio de compra (R$ até agora), Próxima compra automática (01/jul)

**Tabela de histórico de aportes:**
- Colunas: Mês, BRL Aportado, BTC Comprado, Preço BTC no momento, BTC Acumulado, Ação
- Cada linha tem um chevron para expandir mostrando o detalhamento por membro naquele mês (distribua proporcionalmente pelos membros)
- Última coluna: badge "Confirmado ✓" em verde para todos os meses passados

**Seção "Configurar meu DCA":**
- Card por membro logado (simule que é o Carlos Silva)
- Slider para ajustar contribuição mensal: mínimo R$ 50, máximo R$ 2.000, step R$ 50
- Preview: "Com R$ X/mês, você acumulará ≈ Y BTC em 12 meses ao preço atual"
- Toggle: "DCA automático ativado" (on/off visual, sem backend)
- Botão "Salvar configuração" com toast de sucesso

**Seção "Simulador de aporte":**
- Dois inputs: "Valor mensal (R$)" e "Período (meses)"
- Resultado dinâmico: BTC estimado acumulado, valor estimado em BRL (assumindo preço atual de BTC = R$ 352.000)
- Gráfico de barras simples mostrando evolução mês a mês da simulação

---

## PÁGINA 4 — PROPOSTAS (`/propostas`)

**Header:**
- Título "Propostas e Votações"
- Botão "Nova proposta" (abre modal)

**Filtros:**
- Tabs: "Todas" | "Ativas" | "Aprovadas" | "Rejeitadas"

**Cards de propostas:**
Para cada proposta, card com:

*Se status = "ativa":*
- Badge pulsante amarelo "● Votação aberta"
- Título da proposta em destaque
- Descrição truncada com "ver mais"
- Proponente: avatar + nome + "propôs em DD/MM/YYYY"
- Se houver valor: "Valor solicitado: X.XXX BTC (≈ R$ X.XXX)"
- Prazo: "Votação encerra em X dias" com countdown visual (barra de progresso do tempo)
- **Painel de votação:**
  - Barra de votos: seção verde (sim) + seção vermelha (não) + seção cinza (abstenção), proporcional
  - Lista de quem votou: avatar + nome + voto (sem revelar voto de quem não votou ainda)
  - Membros que ainda não votaram: avatar com badge "Pendente"
  - **Botões de voto para o usuário logado (Carlos Silva):** "✓ Votar SIM" (verde) | "✗ Votar NÃO" (vermelho) | "— Abster-me" (cinza)
  - Ao clicar, mostra modal de confirmação: "Sua assinatura digital será registrada. Esta ação é irreversível."
  - Após votar: substitui os botões por "✓ Você votou: SIM" e mostra hash de assinatura mockada
- Regra: se votos SIM ≥ 2 (maioria de 2-de-3), mostrar badge "✓ Aprovação atingida — aguardando execução"

*Se status = "aprovada":*
- Badge verde "✓ Aprovada"
- Mesmo layout mas sem botões de voto
- Seção adicional: "Execução multisig" mostrando as assinaturas coletadas e hash da transação mockada

*Se status = "rejeitada":*
- Badge vermelho "✗ Rejeitada"
- Resultado final dos votos

**Modal "Nova proposta":**
- Campos:
  - Título (text input)
  - Descrição detalhada (textarea)
  - Tipo: select "Retirada de fundos" | "Mudança de regra" | "Convite de membro" | "Outro"
  - Se "Retirada": campo de valor em BRL (converte automaticamente para BTC abaixo do campo)
  - Prazo de votação: select "3 dias" | "5 dias" | "7 dias" | "14 dias"
- Botão "Publicar proposta"
- Ao submeter: adiciona proposta ao estado com status "ativa" e mostra toast de sucesso

---

## PÁGINA 5 — CARTEIRA (`/carteira`)

**Card principal — Saldo:**
- Saldo em BTC em fonte mono laranja grande: `0.847293 BTC`
- Equivalente em BRL: `≈ R$ 298.450`
- Endereço multisig com truncamento e botão copiar: `bc1qxy2k...h0wlh`
- Botão "Gerar QR Code" — abre modal com QR code falso (use um placeholder colorido quadrado simulando QR)
- Badge de configuração: "Multisig 2-de-3 · Segurança máxima"

**Cards de estatísticas da carteira:**
- Total investido: R$ 16.800
- Lucro não realizado: R$ 281.650 (+1.676%)
- BTC acumulado: 0.847293 BTC
- Preço médio de compra: R$ 19.834/BTC

**Histórico de transações (tabela completa):**
- Colunas: Tipo (ícone + label), Descrição, Data, Valor BTC, Valor BRL, Hash (truncado + copiar)
- Filtro por tipo: "Todas" | "Entradas" | "Saídas"
- Paginação simples (mostrar 10 por vez)

**Seção "Segurança multisig":**
- Explicação visual de como funciona a multisig:
  - 3 avatares dos signatários lado a lado
  - Texto: "Para mover qualquer valor, 2 das 3 chaves abaixo precisam assinar"
  - Cada signatário: avatar + nome + chave pública truncada + status "✓ Chave verificada"
- Card de aviso: "⚠️ Nunca compartilhe sua chave privada. O app nunca solicitará isso."

**Seção "Exportar dados":**
- Botões: "Exportar extrato CSV" | "Exportar relatório PDF" (ambos com toast "Em desenvolvimento" ao clicar)

---

## COMPONENTES GLOBAIS

**Sidebar (desktop):**
- Logo: ícone de escudo laranja + "CryptoDAO" em branco + "Familiar" em laranja
- Links de navegação com ícone + label, item ativo com fundo laranja/10 e texto laranja
- Na parte inferior: avatar do usuário logado (Carlos Silva) + nome + papel + ícone de configurações

**Bottom navigation (mobile — telas < 768px):**
- 5 ícones centralizados com label abaixo
- Item ativo com cor laranja

**Toast notifications:**
- Canto superior direito
- Variantes: sucesso (verde), erro (vermelho), info (azul)
- Auto-dismiss em 3 segundos

**Loading states:**
- Skeleton loaders nos cards enquanto simula carregamento inicial (500ms de delay com setTimeout)

**Empty states:**
- Ilustração simples + texto quando lista está vazia (ex: "Nenhuma proposta ativa no momento")

---

## DETALHES DE UX OBRIGATÓRIOS

1. **Formatação de números:** Todos os valores BRL com `toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })`. Todos os valores BTC com 6 casas decimais em fonte mono.

2. **Responsividade:** Layout de sidebar no desktop (≥ 1024px), bottom nav no mobile. Cards em grid 1 coluna no mobile, 2-3 no desktop.

3. **Micro-interações:** Hover em cards escurece ligeiramente + borda laranja sutil. Botões com scale(0.98) no active.

4. **Tempo real simulado:** No dashboard, mostre um ticker de preço do BTC "ao vivo" que oscila aleatoriamente ±0.5% a cada 8 segundos (use setInterval). Formato: `BTC R$ 352.180 ▲ +0.23%` em verde ou vermelho.

5. **Onboarding:** Na primeira visita (detectado por localStorage), mostre um modal de boas-vindas com 3 slides explicando o app: "O que é o CryptoDAO Familiar", "Como funciona o DCA coletivo", "Como funciona a votação". Com botões "Anterior" / "Próximo" / "Começar".

6. **Confirmações críticas:** Toda ação destrutiva (voto, proposta) exige modal de confirmação com campo de digitação livre: "Digite CONFIRMAR para prosseguir" como verificação adicional.

7. **Tooltips informativos:** Em termos técnicos (multisig, DCA, BTC, hash) mostrar tooltip de definição ao hover no ícone de interrogação ao lado do termo.

8. **Página 404:** Rota não encontrada redireciona para página simples com botão "Voltar ao início".

---

## OBSERVAÇÕES FINAIS

- O app é 100% frontend, sem chamadas a APIs externas reais
- O preço do BTC é fixo em R$ 352.000 (mais a oscilação simulada do ticker)
- Simule latência de 300-600ms com loading states antes de mostrar dados nas páginas
- Mantenha consistência visual absoluta entre todas as páginas
- Todos os textos em português brasileiro
- Use comentários no código para identificar onde uma API real seria integrada futuramente

---

*Prompt gerado por Claude para uso no Lovable.dev — CryptoDAO Familiar MVP*

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/63449d7e-32f7-4efe-8aed-46a7e855493d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
