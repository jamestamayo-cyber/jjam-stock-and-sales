import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { FileDown, FileSpreadsheet, RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { peso, statusOf, useStore } from "@/lib/store";

export const Route = createFileRoute("/reports")({
  head: () => ({ meta: [{ title: "Reports — JJAM Trading" }, { name: "description", content: "Daily, weekly and monthly sales, best sellers and inventory status." }, { property: "og:title", content: "Reports — JJAM Trading" }, { property: "og:description", content: "Daily, weekly and monthly sales, best sellers and inventory status." }] }),
  component: Reports,
});

function Reports() {
  const { sales, products } = useStore();
  const [stamp, setStamp] = useState(new Date());

  const period = (key: (d: Date) => string) => {
    const m = new Map<string, { tx: number; units: number; amount: number }>();
    [...sales].reverse().forEach((s) => {
      const k = key(new Date(s.date));
      const r = m.get(k) ?? { tx: 0, units: 0, amount: 0 };
      r.tx++; r.units += s.qty; r.amount += s.amount; m.set(k, r);
    });
    return [...m].map(([k, v]) => ({ k, ...v }));
  };
  const daily = useMemo(() => period((d) => d.toLocaleDateString("en-PH", { dateStyle: "medium" })).slice(0, 14), [sales]);
  const weekly = useMemo(() => period((d) => { const s = new Date(d); s.setDate(d.getDate() - d.getDay()); return "Week of " + s.toLocaleDateString("en-PH", { month: "short", day: "numeric" }); }), [sales]);
  const monthly = useMemo(() => period((d) => d.toLocaleDateString("en-PH", { month: "long", year: "numeric" })), [sales]);

  const ranking = useMemo(() => products.map((p) => {
    const ss = sales.filter((s) => s.productId === p.id);
    return { name: p.name, short: p.name.split(" (")[0], category: p.category, units: ss.reduce((a, s) => a + s.qty, 0), amount: ss.reduce((a, s) => a + s.amount, 0) };
  }).sort((a, b) => b.units - a.units), [sales, products]);

  const exp = (kind: string) => toast.success(`${kind} downloaded`, { description: `JJAM-report-${stamp.toISOString().slice(0, 10)}` });

  const PeriodTable = ({ rows, label }: { rows: typeof daily; label: string }) => (
    <Card><CardContent className="p-0"><div className="overflow-x-auto"><Table>
      <TableHeader><TableRow><TableHead>{label}</TableHead><TableHead className="text-right">Transactions</TableHead><TableHead className="text-right">Units sold</TableHead><TableHead className="text-right">Total sales</TableHead></TableRow></TableHeader>
      <TableBody>{rows.map((r) => <TableRow key={r.k}><TableCell className="font-medium">{r.k}</TableCell><TableCell className="text-right">{r.tx}</TableCell><TableCell className="text-right">{r.units}</TableCell><TableCell className="text-right font-medium">{peso(r.amount)}</TableCell></TableRow>)}
        <TableRow className="bg-muted/50 font-bold"><TableCell>Total</TableCell><TableCell className="text-right">{rows.reduce((a, r) => a + r.tx, 0)}</TableCell><TableCell className="text-right">{rows.reduce((a, r) => a + r.units, 0)}</TableCell><TableCell className="text-right">{peso(rows.reduce((a, r) => a + r.amount, 0))}</TableCell></TableRow>
      </TableBody></Table></div></CardContent></Card>
  );

  const RankBlock = ({ rows, title, color }: { rows: typeof ranking; title: string; color: string }) => (
    <Card><CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="h-60"><ResponsiveContainer><BarChart data={rows}><CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="short" fontSize={11} interval={0} angle={-20} textAnchor="end" height={60} /><YAxis fontSize={12} /><Tooltip /><Bar dataKey="units" fill={color} radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>
        <Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="text-right">Units</TableHead><TableHead className="text-right">Sales</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((r) => <TableRow key={r.name}><TableCell className="font-medium">{r.name}</TableCell><TableCell className="text-right">{r.units}</TableCell><TableCell className="text-right">{peso(r.amount)}</TableCell></TableRow>)}</TableBody></Table>
      </CardContent></Card>
  );

  return (
    <AppShell title="Reports" subtitle={`Generated ${stamp.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}`} allow={["owner"]}
      actions={<>
        <Button variant="outline" onClick={() => { setStamp(new Date()); toast.success("Report generated"); }}><RefreshCw className="h-4 w-4" /><span className="hidden md:inline">Generate Report</span></Button>
        <Button variant="outline" onClick={() => exp("PDF")}><FileDown className="h-4 w-4" /><span className="hidden md:inline">Download PDF</span></Button>
        <Button onClick={() => exp("Excel file")}><FileSpreadsheet className="h-4 w-4" /><span className="hidden md:inline">Download Excel</span></Button>
      </>}>
      <Tabs defaultValue="daily">
        <div className="overflow-x-auto"><TabsList><TabsTrigger value="daily">Daily</TabsTrigger><TabsTrigger value="weekly">Weekly</TabsTrigger><TabsTrigger value="monthly">Monthly</TabsTrigger><TabsTrigger value="products">Best / Slow-moving</TabsTrigger><TabsTrigger value="inventory">Inventory Status</TabsTrigger></TabsList></div>
        <TabsContent value="daily" className="mt-4"><PeriodTable rows={daily} label="Date" /></TabsContent>
        <TabsContent value="weekly" className="mt-4"><PeriodTable rows={weekly} label="Week" /></TabsContent>
        <TabsContent value="monthly" className="mt-4"><PeriodTable rows={monthly} label="Month" /></TabsContent>
        <TabsContent value="products" className="mt-4 grid gap-6 xl:grid-cols-2">
          <RankBlock rows={ranking.slice(0, 6)} title="Best-selling products" color="var(--chart-3)" />
          <RankBlock rows={ranking.slice(-6).reverse()} title="Slow-moving products" color="var(--chart-5)" />
        </TabsContent>
        <TabsContent value="inventory" className="mt-4">
          <div className="mb-4 grid grid-cols-3 gap-4">
            {(["In Stock", "Low", "Out of Stock"] as const).map((s) => <Card key={s}><CardContent className="p-4"><p className="text-sm text-muted-foreground">{s}</p><p className="font-display text-2xl font-bold">{products.filter((p) => statusOf(p) === s).length}</p></CardContent></Card>)}
          </div>
          <Card><CardContent className="p-0"><div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead className="text-right">Stock</TableHead><TableHead className="text-right">Low level</TableHead><TableHead className="text-right">Stock value</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{products.map((p) => <TableRow key={p.id}><TableCell className="font-medium">{p.name}</TableCell><TableCell className="text-muted-foreground">{p.category}</TableCell><TableCell className="text-right">{p.stock}</TableCell><TableCell className="text-right">{p.low}</TableCell><TableCell className="text-right">{peso(p.stock * p.price)}</TableCell><TableCell><StatusBadge p={p} /></TableCell></TableRow>)}</TableBody>
          </Table></div></CardContent></Card>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
