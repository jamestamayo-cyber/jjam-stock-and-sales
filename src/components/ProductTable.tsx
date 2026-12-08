import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/AppShell";
import { LOCATIONS, peso, useStore, type Product } from "@/lib/store";

export function ProductTable({ action }: { action?: (p: Product) => ReactNode }) {
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [loc, setLoc] = useState("all");
  const t = q.toLowerCase();
  const rows = products.filter((p) => (p.name.toLowerCase().includes(t) || p.code.toLowerCase().includes(t) || (p.barcode ?? "").includes(t)) && (cat === "all" || p.category === cat) && (loc === "all" || p.location === loc));
  return (
    <div className="rounded-lg border bg-card">
      <div className="flex flex-col gap-3 border-b p-4 md:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search name, code or barcode…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={cat} onValueChange={setCat}><SelectTrigger className="md:w-48" aria-label="Category"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
        <Select value={loc} onValueChange={setLoc}><SelectTrigger className="md:w-56" aria-label="Location"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All locations</SelectItem>{LOCATIONS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead>Unit</TableHead><TableHead>Location</TableHead><TableHead>Barcode</TableHead><TableHead>Expiry</TableHead><TableHead className="text-right">Price</TableHead><TableHead className="text-right">Stock</TableHead><TableHead className="text-right">Low level</TableHead><TableHead>Status</TableHead>{action && <TableHead />}</TableRow></TableHeader>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="whitespace-nowrap font-mono text-xs">{p.code}</TableCell>
              <TableCell className="font-medium">{p.name}</TableCell><TableCell className="whitespace-nowrap text-muted-foreground">{p.category}</TableCell>
              <TableCell className="text-muted-foreground">{p.unit}</TableCell><TableCell className="whitespace-nowrap text-muted-foreground">{p.location}</TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">{p.barcode ?? "—"}</TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{p.expiry ?? "—"}</TableCell>
              <TableCell className="text-right">{peso(p.price)}</TableCell><TableCell className="text-right font-display font-bold">{p.stock}</TableCell>
              <TableCell className="text-right text-muted-foreground">{p.low}</TableCell><TableCell><StatusBadge p={p} /></TableCell>
              {action && <TableCell className="text-right">{action(p)}</TableCell>}
            </TableRow>
          ))}
          {rows.length === 0 && <TableRow><TableCell colSpan={12} className="py-8 text-center text-muted-foreground">No products found.</TableCell></TableRow>}
        </TableBody>
      </Table></div>
    </div>
  );
}
