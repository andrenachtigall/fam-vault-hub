import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success("Copiado para a área de transferência");
        setTimeout(() => setCopied(false), 1500);
      }}
      className={cn(
        "inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition",
        className,
      )}
      aria-label="Copiar"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}
