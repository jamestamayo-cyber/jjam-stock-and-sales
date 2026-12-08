import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, Boxes, ClipboardList, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingCart, Store, Truck, X } from "lucide-react";
import { useStore, type Role, type Product, statusOf, isNearExpiry, homeOf, ROLE_LABEL } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV: { to: string; label: string; icon: typeof Boxes; roles: Role[] }[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["owner", "audit"] },
  { to: "/inventory", label: "Inventory", icon: Boxes, roles: ["owner"] },
  { to: "/sales", label: "Record Sales", icon: ShoppingCart, roles: ["owner", "cashier"] },
  { to: "/deliveries", label: "Deliveries & Stock-Out", icon: Truck, roles: ["delivery"] },
  { to: "/stock", label: "Available Stock", icon: Package, roles: ["cashier", "delivery", "audit"] },
  { to: "/reports", label: "Reports", icon: BarChart3, roles: ["owner", "audit"] },
  { to: "/logs", label: "Activity Logs", icon: ClipboardList, roles: ["owner", "audit"] },
  { to: "/settings", label: "Settings", icon: Settings, roles: ["owner"] },
];

export function useHydratedStore() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (useStore.persist && !useStore.persist.hasHydrated()) useStore.persist.rehydrate();
    setReady(true);
  }, []);
  return ready;
}

export function StatusBadge({ p }: { p: Product }) {
  const s = statusOf(p);
  return (
    <span className="inline-flex flex-wrap gap-1">
      <Badge variant={s === "In Stock" ? "success" : s === "Low Stock" ? "warning" : "danger"}>{s}</Badge>
      {isNearExpiry(p) && <Badge variant="outline" className="border-warning text-warning-foreground">Near Expiry</Badge>}
    </span>
  );
}

export function AppShell({ title, subtitle, allow, actions, children }: { title: string; subtitle?: string; allow: Role[]; actions?: ReactNode; children: ReactNode }) {
  const ready = useHydratedStore();
  const role = useStore((s) => s.role);
  const userName = useStore((s) => s.userName);
  const logout = useStore((s) => s.logout);
  const nav = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!role) nav({ to: "/" });
    else if (!allow.includes(role)) nav({ to: homeOf(role) });
  }, [ready, role, allow, nav]);

  if (!ready || !role || !allow.includes(role)) return <div className="min-h-screen bg-background" />;

  const items = NAV.filter((n) => n.roles.includes(role));
  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><Store className="h-5 w-5" /></div>
        <div>
          <div className="font-display text-sm font-bold text-sidebar-accent-foreground">JJAM Trading</div>
          <div className="text-xs opacity-70">Inventory & Sales</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {items.map((n) => (
          <Link key={n.to} to={n.to} onClick={() => setOpen(false)}
            className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              path === n.to && "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary")}>
            <n.icon className="h-4 w-4" />{n.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-4">
        <div className="text-sm font-medium text-sidebar-accent-foreground">{userName}</div>
        <div className="mb-3 text-xs opacity-70">{ROLE_LABEL[role]}</div>
        <button onClick={() => { logout(); nav({ to: "/" }); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-sidebar-accent">
          <LogOut className="h-4 w-4" />Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      <div className="sticky top-0 hidden h-screen lg:block">{sidebar}</div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          {sidebar}
          <button aria-label="Close menu" className="flex-1 bg-foreground/40" onClick={() => setOpen(false)}><X className="ml-auto mr-4 mt-4 h-6 w-6 text-background" /></button>
        </div>
      )}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-card/90 px-4 py-4 backdrop-blur md:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold md:text-2xl">{title}</h1>
            {subtitle && <p className="truncate text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 gap-2">{actions}</div>
        </header>
        <main className="space-y-6 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
