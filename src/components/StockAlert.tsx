import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, PackagePlus, PackageX, X } from "lucide-react";
import { statusOf, useStore, type Product } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

function useAlerts() {
  const products = useStore((s) => s.products);
  const out = products.filter((p) => statusOf(p) === "Out of Stock");
  const low = products.filter((p) => statusOf(p) === "Low Stock");
  // pulse briefly whenever the alert counts change
  const key = `${out.length}-${low.length}`;
  const prev = useRef(key);
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    if (prev.current === key) return;
    prev.current = key;
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 1600);
    return () => clearTimeout(t);
  }, [key]);
  return { out, low, pulse };
}

function Chip({ p }: { p: Product }) {
  const isOut = p.stock <= 0;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
      isOut ? "border-destructive/30 bg-danger-soft text-destructive" : "border-warning/40 bg-warning-soft text-warning-foreground")}>
      {p.name}<span className="font-display font-bold">{p.stock}/{p.low}</span>
    </span>
  );
}

function Healthy() {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success-soft px-4 py-2.5 text-sm font-medium text-success">
      <CheckCircle2 className="h-4 w-4 shrink-0" />All inventory levels healthy
    </div>
  );
}

export function OwnerStockAlert() {
  const role = useStore((s) => s.role);
  const { out, low, pulse } = useAlerts();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const stockLink = role === "audit" ? "/stock" : "/inventory";
  const stockLinkLabel = role === "audit" ? "Review stock" : "Restock items";
  if (out.length + low.length === 0) return <Healthy />;
  if (hidden) return (
    <button onClick={() => setHidden(false)} className="inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-danger-soft px-3 py-1.5 text-xs font-semibold text-destructive">
      <AlertTriangle className="h-3.5 w-3.5" />{out.length + low.length} stock alerts
    </button>
  );
  return (
    <section role="alert" className={cn("rounded-lg border border-l-4 border-l-destructive bg-card shadow-sm transition-shadow", pulse && "animate-pulse ring-2 ring-destructive/40")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 md:flex">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-destructive px-2.5 py-1 text-xs font-semibold text-destructive-foreground">
            <PackageX className="h-3.5 w-3.5" />{out.length} out of stock
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-warning px-2.5 py-1 text-xs font-semibold text-warning-foreground">
            <AlertTriangle className="h-3.5 w-3.5" />{low.length} low on stock
          </span>
          <span className="hidden text-sm text-muted-foreground sm:inline">Restock these items soon.</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button size="sm" asChild className="hidden sm:inline-flex">
            <Link to={stockLink}>
              <PackagePlus className="h-4 w-4" />
              {stockLinkLabel}
            </Link>
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setOpen(!open)} aria-expanded={open}>
            <span className="hidden sm:inline">{open ? "Hide" : "View details"}</span><ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </Button>
          <Button size="icon" variant="ghost" onClick={() => setHidden(true)} aria-label="Collapse alert"><X className="h-4 w-4" /></Button>
        </div>
      </div>
      {open && (
        <div className="flex flex-wrap gap-2 border-t px-4 py-3">
          {[...out, ...low].map((p) => <Chip key={p.id} p={p} />)}
          <Button size="sm" asChild className="sm:hidden">
            <Link to={stockLink}>
              <PackagePlus className="h-4 w-4" />
              {stockLinkLabel}
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

export function CashierStockAlert() {
  const { out, low, pulse } = useAlerts();
  const [open, setOpen] = useState(false);
  if (out.length + low.length === 0) return <Healthy />;
  const names = out.map((p) => p.name).join(", ");
  return (
    <>
      <button role="alert" onClick={() => setOpen(true)}
        className={cn("flex w-full items-center gap-3 rounded-lg border border-warning/50 bg-warning-soft px-4 py-2.5 text-left text-sm text-warning-foreground transition hover:brightness-95", pulse && "animate-pulse ring-2 ring-warning")}>
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">
          <strong>Sales alert:</strong>{" "}
          {out.length > 0 ? <>{out.length} out of stock — cannot sell: {names}.</> : null}
          {low.length > 0 ? <> {low.length} running low.</> : null}
        </span>
        <span className="shrink-0 text-xs font-semibold underline">See list</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Items to watch</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Don't promise these to customers without checking.</p>
          <div className="divide-y rounded-md border">
            {[...out, ...low].map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 truncate font-medium">{p.name}</span>
                <span className={cn("shrink-0 font-display font-bold", p.stock <= 0 ? "text-destructive" : "text-warning-foreground")}>
                  {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
