export const fmtBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export const fmtBRLp = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });

export const fmtBTC = (v: number) => `${v.toFixed(6)} BTC`;

export const fmtPct = (v: number) =>
  `${v >= 0 ? "+" : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

export const truncate = (s: string, head = 8, tail = 6) =>
  s.length <= head + tail ? s : `${s.slice(0, head)}...${s.slice(-tail)}`;

export const fmtData = (s: string) => {
  const [y, m, d] = s.split("-");
  const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  return `${d} de ${meses[Number(m) - 1]}. de ${y}`;
};

export const diasAte = (s: string) => {
  const ms = new Date(s).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
};
