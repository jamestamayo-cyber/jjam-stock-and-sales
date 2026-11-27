import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AlertOctagon, FileUp, Plus, Trash2, Upload } from "lucide-react";
import { CashierStockAlert, OwnerStockAlert } from "@/components/StockAlert";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { peso, useStore, type Product } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sales")({
  head: () => ({ meta: [{ title: "Record Sales — JJAM Trading" }, { name: "description", content: "Enter POS sales manually or upload a CSV to update stock." }, { property: "og:title", content: "Record Sales — JJAM Trading" }, { property: "og:description", content: "Enter POS sales manually or upload a CSV to update stock." }] }),
  component: Sales,
});

type Line = { productId: string; qty: number };

function notify(results: ReturnType<ReturnType<typeof useStore.getState>["recordSales"]>) {
  results.forEach((r) => {
    toast.success(`Stock updated: ${r.name} ${r.before} → ${r.after}`);
    if (r.after <= 0) toast.error(`${r.name} is now OUT OF STOCK`, { description: "Restock this item as soon as possible." });
    else if (r.after <= r.low) toast.warning(`Low stock: ${r.name}`, { description: `Only ${r.after} left (low-stock level ${r.low}).` });
  });
}

function overdraw(lines: Line[], products: Product[]) {
  const sum = new Map<string, number>();
  lines.forEach((l) => sum.set(l.productId, (sum.get(l.productId) ?? 0) + l.qty));
  return [...sum].map(([id, q]) => ({ p: products.find((x) => x.id === id)!, q })).filter(({ p, q }) => p && q > p.stock);
}

function Sales() {
  const products = useStore((s) => s.products);
  const sales = useStore((s) => s.sales);
  const role = useStore((s) => s.role);
  const recent = [...sales].reverse().slice(0, 8);
  return (
    <AppShell title="Record Sales" subtitle="Bring sales from the counter POS into inventory" allow={["owner", "cashier"]}>
      {role === "owner" ? <OwnerStockAlert /> : <CashierStockAlert />}
      <Tabs defaultValue="manual">
        <TabsList><TabsTrigger value="manual">Manual entry</TabsTrigger><TabsTrigger value="csv"><Upload className="mr-1 h-4 w-4" />Upload Sales CSV</TabsTrigger></TabsList>
        <TabsContent value="manual" className="mt-4"><Manual /></TabsContent>
        <TabsContent value="csv" className="mt-4"><CsvUpload /></TabsContent>
      </Tabs>
      <Card><CardHeader><CardTitle className="text-base">Recently recorded</CardTitle></CardHeader>
        <CardContent className="p-0"><div className="overflow-x-auto"><Table>
          <TableHeader><TableRow><TableHead>Time</TableHead><TableHead>Product</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Source</TableHead></TableRow></TableHeader>
          <TableBody>{recent.map((s) => (
            <TableRow key={s.id}><TableCell className="whitespace-nowrap text-muted-foreground">{new Date(s.date).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</TableCell>
              <TableCell className="font-medium">{products.find((p) => p.id === s.productId)?.name}</TableCell><TableCell className="text-right">{s.qty}</TableCell>
              <TableCell className="text-right">{peso(s.amount)}</TableCell><TableCell><Badge variant="secondary">{s.source}</Badge></TableCell></TableRow>))}</TableBody>
        </Table></div></CardContent></Card>
    </AppShell>
  );
}

function Manual() {
  const products = useStore((s) => s.products);
  const record = useStore((s) => s.recordSales);
  const [lines, setLines] = useState<Line[]>([{ productId: "", qty: 1 }]);
  const valid = lines.filter((l) => l.productId && l.qty > 0);
  const bad = overdraw(valid, products);
  const total = valid.reduce((a, l) => a + l.qty * (products.find((p) => p.id === l.productId)?.price ?? 0), 0);
  const save = () => {
    if (!valid.length) return void toast.error("Add at least one product");
    if (bad.length) return;
    notify(record(valid, "Manual"));
    setLines([{ productId: "", qty: 1 }]);
  };
  return (
    <Card><CardHeader><CardTitle className="text-base">New sale</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {lines.map((l, i) => {
          const p = products.find((x) => x.id === l.productId);
          return (
            <div key={i} className="grid grid-cols-[1fr_90px_40px] items-end gap-3 sm:grid-cols-[1fr_120px_140px_40px]">
              <div className="space-y-2"><Label>Product</Label>
                <Select value={l.productId} onValueChange={(v) => setLines(lines.map((x, j) => (j === i ? { ...x, productId: v } : x)))}>
                  <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                  <SelectContent>{products.map((x) => <SelectItem key={x.id} value={x.id}>{x.name} — {x.stock} in stock</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label>Qty</Label><Input type="number" min={1} value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: +e.target.value } : x)))} /></div>
              <div className="hidden space-y-2 sm:block"><Label>Subtotal</Label><div className="flex h-9 items-center text-sm font-medium">{p ? peso(p.price * l.qty) : "—"}</div></div>
              <Button variant="ghost" size="icon" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></Button>
            </div>
          );
        })}
        <Button variant="outline" size="sm" onClick={() => setLines([...lines, { productId: "", qty: 1 }])}><Plus className="h-4 w-4" />Add line</Button>
        {bad.length > 0 && <Overdraw bad={bad} />}
        <div className="flex items-center justify-between border-t pt-4">
          <div><p className="text-sm text-muted-foreground">Total</p><p className="font-display text-2xl font-bold">{peso(total)}</p></div>
          <Button size="lg" onClick={save} disabled={bad.length > 0}>Save sale</Button>
        </div>
      </CardContent></Card>
  );
}

function Overdraw({ bad }: { bad: { p: Product; q: number }[] }) {
  return (
    <Alert variant="destructive"><AlertOctagon className="h-4 w-4" /><AlertTitle>Not enough stock — sale blocked</AlertTitle>
      <AlertDescription>{bad.map(({ p, q }) => <div key={p.id}>{p.name}: selling {q}, only {p.stock} available.</div>)}</AlertDescription></Alert>
  );
}

const SAMPLE = "product,quantity\nSabon (Bar Soap),2\nBond Paper A4 (Ream),3\nPrinter Ink Black,1\nCCTV Dome Camera 2MP,1";

function CsvUpload() {
  const products = useStore((s) => s.products);
  const record = useStore((s) => s.recordSales);
  const [rows, setRows] = useState<{ name: string; qty: number; p?: Product | undefined }[]>([]);
  const [file, setFile] = useState("");
  const [drag, setDrag] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const parse = (text: string, name: string) => {
    const lines = text.trim().split(/\r?\n/).slice(1);
    setRows(lines.filter(Boolean).map((l) => {
      const i = l.lastIndexOf(",");
      const n = l.slice(0, i).replace(/^"|"$/g, "").trim();
      return { name: n, qty: parseInt(l.slice(i + 1)) || 0, p: products.find((p) => p.name.toLowerCase() === n.toLowerCase() || p.id === n) };
    }));
    setFile(name);
  };
  const read = (f?: File) => f && f.text().then((t) => parse(t, f.name));
  const ok = rows.filter((r) => r.p && r.qty > 0);
  const bad = overdraw(ok.map((r) => ({ productId: r.p!.id, qty: r.qty })), products);
  const save = () => {
    if (bad.length || !ok.length) return;
    notify(record(ok.map((r) => ({ productId: r.p!.id, qty: r.qty })), "CSV"));
    setRows([]); setFile("");
  };

  return (
    <Card><CardHeader><CardTitle className="text-base">Upload Sales CSV from POS</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); read(e.dataTransfer.files[0]); }} onClick={() => ref.current?.click()}
          className={cn("flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-10 text-center transition", drag ? "border-primary bg-accent" : "hover:border-primary/50 hover:bg-muted")}>
          <FileUp className="h-8 w-8 text-primary" />
          <p className="font-medium">{file || "Drag & drop a CSV file here, or click to browse"}</p>
          <p className="text-xs text-muted-foreground">Columns: product, quantity</p>
          <input ref={ref} type="file" accept=".csv" hidden onChange={(e) => read(e.target.files?.[0])} />
        </div>
        <Button variant="link" className="px-0" onClick={() => parse(SAMPLE, "sample-pos-export.csv")}>Use a sample POS export</Button>
        {rows.length > 0 && (
          <>
            <div className="overflow-x-auto rounded-md border"><Table>
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Current stock</TableHead><TableHead className="text-right">After</TableHead><TableHead>Check</TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((r, i) => (
                <TableRow key={i}><TableCell className="font-medium">{r.name}</TableCell><TableCell className="text-right">{r.qty}</TableCell>
                  <TableCell className="text-right">{r.p?.stock ?? "—"}</TableCell><TableCell className="text-right">{r.p ? r.p.stock - r.qty : "—"}</TableCell>
                  <TableCell>{!r.p ? <Badge variant="danger">Unknown product</Badge> : r.p.stock - r.qty < 0 ? <Badge variant="danger">Insufficient</Badge> : r.p.stock - r.qty <= r.p.low ? <Badge variant="warning">Will be low</Badge> : <Badge variant="success">OK</Badge>}</TableCell></TableRow>))}</TableBody>
            </Table></div>
            {bad.length > 0 && <Overdraw bad={bad} />}
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => { setRows([]); setFile(""); }}>Clear</Button>
              <Button onClick={save} disabled={bad.length > 0 || !ok.length}>Import {ok.length} sales</Button></div>
          </>
        )}
      </CardContent></Card>
  );
}
