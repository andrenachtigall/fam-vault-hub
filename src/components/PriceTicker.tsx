import { useEffect, useState } from "react";
import { PRECO_BTC_BRL } from "@/lib/mock-data";
import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function PriceTicker() {
  const [preco, setPreco] = useState(PRECO_BTC_BRL);
  const [delta, setDelta] = useState(0.23);

  useEffect(() => {
    const id = setInterval(() => {
      const pct = (Math.random() - 0.5) * 1; // ±0.5%
      setPreco((p) => Math.round(p * (1 + pct / 100)));
      setDelta(pct);
    }, 8000);
    return () => clearInterval(id);
  }, []);

  const up = delta >= 0;
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border">
      <span className="text-xs text-muted-foreground">BTC</span>
      <span className="font-mono text-sm font-semibold">
        {preco.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
      </span>
      <span
        className={cn(
          "flex items-center gap-0.5 text-xs font-mono font-medium",
          up ? "text-[oklch(0.71_0.16_160)]" : "text-destructive",
        )}
      >
        {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
        {(delta >= 0 ? "+" : "") + delta.toFixed(2)}%
      </span>
    </div>
  );
}
