import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OUT_REASONS, useStore } from "@/lib/store";

export const Route = createFileRoute("/deliveries")({
  head: () => ({ meta: [{ title: "Deliveries & Stock-Out — JJAM Trading" }, { name: "description", content: "Record customer deliveries and non-sale stock deductions." }, { property: "og:title", content: "Deliveries & Stock-Out — JJAM Trading" }, { property: "og:description", content: "Record customer deliveries and non-sale stock deductions." }] }),
  component: Deliveries,
});

function Deliveries() {
  const products = useStore((s) => s.products);
  const stockOut = useStore((s) => s.stockOut);
  const [pid, setPid] = useState("");
  const [qty, setQty] = useState(1);
  const [ref, setRef] = useState("");
  const [reason, setReason] = useState("");
  const submit = () => {
    try {
      stockOut(pid, qty, { reason, ref });
      toast.success("Stock-out recorded");
      setQty(1); setRef("");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save"); }
  };
  return (
    <AppShell title="Deliveries & Stock-Out" subtitle="Customer deliveries, damaged, internal use and supplier returns" allow={["owner", "delivery"]}>
      <Card className="max-w-xl"><CardHeader><CardTitle className="text-base">Release stock</CardTitle></CardHeader>
        <CardContent className="grid gap-4">
          <div className="space-y-2"><Label>Product</Label>
            <Select value={pid} onValueChange={setPid}><SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
              <SelectContent>{products.map((p) => <SelectItem key={p.id} value={p.id} disabled={p.stock <= 0}>{p.code} {p.name} — {p.stock} at {p.location}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Quantity</Label><Input type="number" min={1} value={qty} onChange={(e) => setQty(+e.target.value)} /></div>
            <div className="space-y-2"><Label>SI / DR No.</Label><Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="DR-3302" /></div>
          </div>
          <div className="space-y-2"><Label>Reason (required)</Label>
            <Select value={reason} onValueChange={setReason}><SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
              <SelectContent>{OUT_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
          <Button onClick={submit} className="justify-self-start"><Truck className="h-4 w-4" />Save stock-out</Button>
        </CardContent></Card>
    </AppShell>
  );
}
