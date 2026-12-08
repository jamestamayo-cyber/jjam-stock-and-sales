import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { AlertTriangle, Boxes, PackageX, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { OwnerStockAlert } from "@/components/StockAlert";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { peso, statusOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — JJAM Trading" }, { name: "description", content: "Today's sales, stock alerts and best sellers." }, { property: "og:title", content: "Dashboard — JJAM Trading" }, { property: "og:description", content: "Today's sales, stock alerts and best sellers." }] }),
  component: Dashboard,
});

export function Stat({ label, value, icon: I, tone }: { label: string; value: string | number; icon: typeof Boxes; tone: string }) {
  return (
    <Card><CardContent className="flex items-center justify-between p-5">
      <div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 font-display text-2xl font-bold">{value}</p></div>
      <div className={`grid h-11 w-11 place-items-center rounded-lg ${tone}`}><I className="h-5 w-5" /></div>
    </CardContent></Card>
  );
}

export function Dashboard() {
  const role = useStore((s) => s.role);
  const products = useStore((s) => s.products);
  const sales = useStore((s) => s.sales);
  const today = new Date().toDateString();
  const todaySales = sales.filter((s) => new Date(s.date).toDateString() === today).reduce((a, s) => a + s.amount, 0);
  const low = products.filter((p) => statusOf(p) === "Low Stock");
  const out = products.filter((p) => statusOf(p) === "Out of Stock");

  const best = useMemo(() => {
    const m = new Map<string, number>();
    sales.forEach((s) => m.set(s.productId, (m.get(s.productId) ?? 0) + s.qty));
    return [...m].map(([id, qty]) => ({ name: products.find((p) => p.id === id)?.name.split(" (")[0] ?? id, qty })).sort((a, b) => b.qty - a.qty).slice(0, 6);
  }, [sales, products]);

  const monthly = useMemo(() => {
    const now = new Date();
    const days = now.getDate();
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), i + 1).toDateString();
      return { day: i + 1, sales: sales.filter((s) => new Date(s.date).toDateString() === d).reduce((a, s) => a + s.amount, 0) };
    });
  }, [sales]);

  return (
    <AppShell
      title="Dashboard"
      subtitle={new Date().toLocaleDateString("en-PH", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })}
      allow={["owner", "audit"]}
      actions={
        role === "owner" ? (
          <Button asChild>
            <Link to="/sales">Record sale</Link>
          </Button>
        ) : undefined
      }
    >
      <OwnerStockAlert />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Today's sales" value={peso(todaySales)} icon={TrendingUp} tone="bg-accent text-primary" />
        <Stat label="Low on stock" value={low.length} icon={AlertTriangle} tone="bg-warning-soft text-warning-foreground" />
        <Stat label="Out of stock" value={out.length} icon={PackageX} tone="bg-danger-soft text-destructive" />
        <Stat label="Total products" value={products.length} icon={Boxes} tone="bg-success-soft text-success" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card><CardHeader><CardTitle className="text-base">Best-selling products (units)</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer><BarChart data={best} layout="vertical" margin={{ left: 20 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" /><XAxis type="number" fontSize={12} /><YAxis type="category" dataKey="name" width={130} fontSize={12} />
            <Tooltip /><Bar dataKey="qty" fill="var(--chart-1)" radius={[0, 4, 4, 0]} />
          </BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Sales this month</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer><LineChart data={monthly}>
            <CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="day" fontSize={12} /><YAxis fontSize={12} tickFormatter={(v) => `₱${v / 1000}k`} />
            <Tooltip formatter={(v: number) => peso(v)} /><Line type="monotone" dataKey="sales" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} />
          </LineChart></ResponsiveContainer></CardContent></Card>
      </div>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Low stock alerts</CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link to={role === "audit" ? "/stock" : "/inventory"}>
              {role === "audit" ? "View Stock" : "Restock"}
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="divide-y p-0">
          {[...out, ...low].map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-4 px-6 py-3">
              <div><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{p.category} · low-stock level {p.low}</p></div>
              <div className="flex items-center gap-4"><span className="font-display font-bold">{p.stock}</span><StatusBadge p={p} /></div>
            </div>
          ))}
          {out.length + low.length === 0 && <p className="px-6 py-6 text-sm text-muted-foreground">All products are well stocked.</p>}
        </CardContent></Card>
    </AppShell>
  );
}
