import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { PackagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { OwnerStockAlert } from "@/components/StockAlert";
import { AppShell } from "@/components/AppShell";
import { ProductTable } from "@/components/ProductTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { newId, useStore, type Product } from "@/lib/store";

export const Route = createFileRoute("/inventory")({
  head: () => ({ meta: [{ title: "Inventory — JJAM Trading" }, { name: "description", content: "Manage products, categories and stock-in." }, { property: "og:title", content: "Inventory — JJAM Trading" }, { property: "og:description", content: "Manage products, categories and stock-in." }] }),
  component: Inventory,
});

const empty: Product = { id: "", code: "", name: "", category: "Janitorial", unit: "Piece", location: "Tagaytay Branch", stock: 0, low: 5, price: 0 };

function Inventory() {
  const [editing, setEditing] = useState<Product | null>(null);
  return (
    <AppShell title="Inventory" subtitle="Products, categories and stock movements" allow={["owner"]}
      actions={<Button onClick={() => setEditing({ ...empty })}><Plus className="h-4 w-4" /><span className="hidden sm:inline">Add product</span></Button>}>
      <OwnerStockAlert />
      <Tabs defaultValue="products">
        <TabsList><TabsTrigger value="products">Products</TabsTrigger><TabsTrigger value="stockin">Stock-in</TabsTrigger><TabsTrigger value="categories">Categories</TabsTrigger><TabsTrigger value="history">History</TabsTrigger></TabsList>
        <TabsContent value="products" className="mt-4">
          <ProductTable action={(p) => <Button variant="ghost" size="sm" onClick={() => setEditing(p)}><Pencil className="h-4 w-4" />Edit</Button>} />
        </TabsContent>
        <TabsContent value="stockin" className="mt-4"><StockIn /></TabsContent>
        <TabsContent value="categories" className="mt-4"><Categories /></TabsContent>
        <TabsContent value="history" className="mt-4"><HistoryTab /></TabsContent>
      </Tabs>
      {editing && <ProductDialog p={editing} onClose={() => setEditing(null)} />}
    </AppShell>
  );
}

function ProductDialog({ p, onClose }: { p: Product; onClose: () => void }) {
  const categories = useStore((s) => s.categories);
  const upsert = useStore((s) => s.upsertProduct);
  const [f, setF] = useState(p);
  const save = () => {
    if (!f.name.trim()) return void toast.error("Product name is required");
    upsert({ ...f, id: f.id || newId() });
    toast.success(p.id ? `Updated ${f.name}` : `Added ${f.name}`);
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>{p.id ? "Edit product" : "Add product"}</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          <div className="space-y-2"><Label>Product name</Label><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="space-y-2"><Label>Category</Label>
            <Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}><SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="space-y-2"><Label>Cost price (₱)</Label><Input type="number" min={0} step="0.01" value={f.cost ?? ""} onChange={(e) => setF({ ...f, cost: e.target.value === "" ? undefined : +e.target.value })} /></div>
            <div className="space-y-2"><Label>Price (₱)</Label><Input type="number" value={f.price} onChange={(e) => setF({ ...f, price: +e.target.value })} /></div>
            <div className="space-y-2"><Label>Stock</Label><Input type="number" value={f.stock} disabled={!!p.id} onChange={(e) => setF({ ...f, stock: +e.target.value })} /></div>
            <div className="space-y-2"><Label>Low-stock level</Label><Input type="number" value={f.low} onChange={(e) => setF({ ...f, low: +e.target.value })} /></div>
          </div>
          <p className="text-xs text-muted-foreground">Cost price is optional until the purchase cost is known; it is not inferred from the selling price.</p>
          {p.id && <p className="text-xs text-muted-foreground">Use Stock-in to add stock to existing products.</p>}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StockIn() {
  const products = useStore((s) => s.products);
  const stockIn = useStore((s) => s.stockIn);
  const [pid, setPid] = useState("");
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const p = products.find((x) => x.id === pid);
  const submit = () => {
    if (!p || qty < 1) return void toast.error("Select a product and quantity");
    stockIn(pid, qty, { supplier: note || "Unspecified", ref: "" });
    toast.success(`Stock updated: ${p.name} ${p.stock} → ${p.stock + qty}`);
    setQty(1); setNote("");
  };
  return (
    <Card className="max-w-xl"><CardHeader><CardTitle className="text-base">Receive stock</CardTitle></CardHeader>
      <CardContent className="grid gap-4">
        <div className="space-y-2"><Label>Product</Label>
          <Select value={pid} onValueChange={setPid}><SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
            <SelectContent>{products.map((x) => <SelectItem key={x.id} value={x.id}>{x.name} ({x.stock})</SelectItem>)}</SelectContent></Select></div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label>Quantity received</Label><Input type="number" min={1} value={qty} onChange={(e) => setQty(+e.target.value)} /></div>
          <div className="space-y-2"><Label>New stock</Label><Input disabled value={p ? p.stock + qty : "—"} /></div>
        </div>
        <div className="space-y-2"><Label>Note / supplier</Label><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Delivery DR #1023" /></div>
        <Button onClick={submit} className="justify-self-start"><PackagePlus className="h-4 w-4" />Save stock-in</Button>
      </CardContent></Card>
  );
}

function Categories() {
  const { categories, products, addCategory, removeCategory } = useStore();
  const [name, setName] = useState("");
  return (
    <Card className="max-w-xl"><CardHeader><CardTitle className="text-base">Categories</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2"><Input placeholder="New category" value={name} onChange={(e) => setName(e.target.value)} />
          <Button onClick={() => { if (name.trim()) { addCategory(name.trim()); toast.success(`Added ${name}`); setName(""); } }}>Add</Button></div>
        <div className="divide-y rounded-md border">
          {categories.map((c) => {
            const n = products.filter((p) => p.category === c).length;
            return (
              <div key={c} className="flex items-center justify-between px-4 py-3">
                <span className="font-medium">{c} <span className="text-sm font-normal text-muted-foreground">· {n} products</span></span>
                <Button variant="ghost" size="icon" disabled={n > 0} onClick={() => removeCategory(c)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
              </div>
            );
          })}
        </div>
      </CardContent></Card>
  );
}

function HistoryTab() {
  const { history, products } = useStore();
  return (
    <div className="overflow-x-auto rounded-lg border bg-card"><Table>
      <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Product</TableHead><TableHead>Type</TableHead><TableHead className="text-right">Qty</TableHead><TableHead className="text-right">Before → After</TableHead><TableHead>By</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
      <TableBody>{history.slice(0, 100).map((h) => (
        <TableRow key={h.id}>
          <TableCell className="whitespace-nowrap text-muted-foreground">{new Date(h.date).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</TableCell>
          <TableCell className="font-medium">{products.find((p) => p.id === h.productId)?.name}</TableCell>
          <TableCell><Badge variant={h.type === "Stock In" ? "success" : "secondary"}>{h.type}</Badge></TableCell>
          <TableCell className="text-right">{h.type === "Sale" ? "−" : "+"}{h.qty}</TableCell>
          <TableCell className="text-right">{h.before} → {h.after}</TableCell><TableCell>{h.by}</TableCell><TableCell className="text-muted-foreground">{h.note ?? "—"}</TableCell>
        </TableRow>))}</TableBody>
    </Table></div>
  );
}
