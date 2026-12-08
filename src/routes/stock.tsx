import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { CashierStockAlert } from "@/components/StockAlert";
import { AppShell } from "@/components/AppShell";
import { ProductTable } from "@/components/ProductTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/stock")({
  head: () => ({ meta: [{ title: "Available Stock — JJAM Trading" }, { name: "description", content: "Check available stock for every product." }, { property: "og:title", content: "Available Stock — JJAM Trading" }, { property: "og:description", content: "Check available stock for every product." }] }),
  component: Stock,
});

function Stock() {
  const role = useStore((s) => s.role);
  return (
    <AppShell title="Available Stock" subtitle={role === "audit" ? "Current stock and physical-count reconciliation" : "Read-only view of current stock levels"} allow={["cashier", "delivery", "audit"]}>
      {role === "cashier" && <CashierStockAlert />}
      {role === "audit" && <AuditAdjustment />}
      <ProductTable />
    </AppShell>
  );
}

function AuditAdjustment() {
  const products = useStore((s) => s.products);
  const adjust = useStore((s) => s.adjust);
  const [productId, setProductId] = useState("");
  const [physical, setPhysical] = useState("");
  const [reason, setReason] = useState("");
  const selected = products.find((p) => p.id === productId);

  const submit = () => {
    const count = Number(physical);
    if (!selected || !reason.trim() || physical.trim() === "" || !Number.isInteger(count)) {
      toast.error("Select a product, enter a whole-number physical count, and provide a reason");
      return;
    }
    try {
      adjust(productId, count, reason.trim());
      toast.success(`Stock adjusted for ${selected.name}`);
      setReason("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save stock adjustment");
    }
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader><CardTitle className="text-base">Log inventory variance</CardTitle></CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2"><Label>Product</Label>
          <Select value={productId} onValueChange={setProductId}><SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
            <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id}>{p.code} {p.name} — system stock {p.stock}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-2"><Label>Physical count</Label><Input type="number" min={0} step={1} value={physical} onChange={(e) => setPhysical(e.target.value)} /></div>
        <div className="space-y-2"><Label>Reason / note</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain the variance" /></div>
        <Button onClick={submit} className="justify-self-start sm:col-span-2">Save stock adjustment</Button>
      </CardContent>
    </Card>
  );
}
