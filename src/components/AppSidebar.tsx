import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  Vote,
  Wallet,
  Shield,
  Settings,
  Calculator,
  CalendarClock,
  History,
} from "lucide-react";
import { Avatar } from "./Avatar";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/membros", label: "Membros", icon: Users },
  { to: "/contribuicoes", label: "Contribuições", icon: TrendingUp },
  { to: "/calculadora", label: "Calculadora", icon: Calculator },
  { to: "/propostas", label: "Propostas", icon: Vote },
  { to: "/carteira", label: "Carteira", icon: Wallet },
  { to: "/calendario", label: "O que fazer", icon: CalendarClock },
  { to: "/simulacao-historica", label: "Simulação histórica", icon: History },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { membros, usuarioLogadoId } = useStore();
  const user = membros.find((m) => m.id === usuarioLogadoId);

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-sidebar border-r border-sidebar-border z-30">
      <div className="px-6 py-6 flex items-center gap-2.5">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/15 text-primary">
          <Shield className="w-5 h-5" />
        </div>
        <div className="leading-tight">
          <div className="font-bold text-foreground">CryptoDAO</div>
          <div className="text-xs font-semibold text-primary">Familiar</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-2 space-y-1">
        {nav.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
              )}
            >
              <Icon className="w-4.5 h-4.5" size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {user && (
        <div className="border-t border-sidebar-border p-4 flex items-center gap-3">
          <Avatar iniciais={user.iniciais} cor={user.avatarCor} size={40} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold truncate">{user.nome}</div>
            <div className="text-xs text-muted-foreground">{user.papel}</div>
          </div>
          <button className="text-muted-foreground hover:text-foreground transition">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      )}
    </aside>
  );
}

const bottomNav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/contribuicoes", label: "Contribuições", icon: TrendingUp },
  { to: "/calculadora", label: "Calculadora", icon: Calculator },
  { to: "/propostas", label: "Propostas", icon: Vote },
  { to: "/carteira", label: "Carteira", icon: Wallet },
  { to: "/calendario", label: "Calendário", icon: CalendarClock },
  { to: "/simulacao-historica", label: "Histórico", icon: History },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-sidebar border-t border-sidebar-border">
      <div className="grid grid-cols-7">
        {bottomNav.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          const isCenter = item.to === "/calculadora";
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition",
                active ? "text-primary" : "text-muted-foreground",
                isCenter && !active && "text-foreground",
              )}
            >
              <Icon size={isCenter ? 22 : 20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
