import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/AppShell";
import { peso, useStore, type Product } from "@/lib/store";

export function ProductTable({ action }: { action?: (p: Product) => ReactNode }) {
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const rows = products.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) && (cat === "all" || p.category === cat));
  return (
    <div className="rounded-lg border bg-card">
      <div className="flex flex-col gap-3 border-b p-4 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input placeholder="Search products…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={cat} onValueChange={setCat}><SelectTrigger className="sm:w-52"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Category</TableHead><TableHead className="text-right">Price</TableHead><TableHead className="text-right">Stock</TableHead><TableHead className="text-right">Low-stock level</TableHead><TableHead>Status</TableHead>{action && <TableHead />}</TableRow></TableHeader>
        <TableBody>
          {rows.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium">{p.name}</TableCell><TableCell className="text-muted-foreground">{p.category}</TableCell>
              <TableCell className="text-right">{peso(p.price)}</TableCell><TableCell className="text-right font-display font-bold">{p.stock}</TableCell>
              <TableCell className="text-right text-muted-foreground">{p.low}</TableCell><TableCell><StatusBadge p={p} /></TableCell>
              {action && <TableCell className="text-right">{action(p)}</TableCell>}
            </TableRow>
          ))}
          {rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No products found.</TableCell></TableRow>}
        </TableBody>
      </Table></div>
    </div>
  );
}
