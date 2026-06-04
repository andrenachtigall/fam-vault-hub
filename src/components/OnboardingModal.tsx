import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Shield, TrendingUp, Vote } from "lucide-react";

const slides = [
  {
    icon: Shield,
    title: "Bem-vindo ao CryptoDAO Familiar",
    text: "Uma plataforma para sua família poupar coletivamente em Bitcoin, com segurança multisig 2-de-3 e total transparência.",
  },
  {
    icon: TrendingUp,
    title: "DCA coletivo automático",
    text: "Cada membro contribui mensalmente. O sistema compra Bitcoin de forma escalonada (DCA), reduzindo o risco da volatilidade.",
  },
  {
    icon: Vote,
    title: "Governança por votação",
    text: "Toda movimentação importante passa por proposta e voto. Você assina digitalmente, e a maioria decide.",
  },
];

export function OnboardingModal() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const seen = window.localStorage.getItem("cryptodao_onboarded");
    if (!seen) setOpen(true);
  }, []);

  function close() {
    window.localStorage.setItem("cryptodao_onboarded", "1");
    setOpen(false);
  }

  const s = slides[step];
  const Icon = s.icon;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
              <Icon className="w-8 h-8" />
            </div>
          </div>
          <DialogTitle className="text-center text-xl">{s.title}</DialogTitle>
          <DialogDescription className="text-center text-base pt-2">
            {s.text}
          </DialogDescription>
        </DialogHeader>

        <div className="flex justify-center gap-2 my-4">
          {slides.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === step ? "w-8 bg-primary" : "w-1.5 bg-border"
              }`}
            />
          ))}
        </div>

        <div className="flex gap-2">
          {step > 0 && (
            <Button variant="outline" className="flex-1" onClick={() => setStep((s) => s - 1)}>
              Anterior
            </Button>
          )}
          {step < slides.length - 1 ? (
            <Button className="flex-1" onClick={() => setStep((s) => s + 1)}>
              Próximo
            </Button>
          ) : (
            <Button className="flex-1" onClick={close}>
              Começar
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
