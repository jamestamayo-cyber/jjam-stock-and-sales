import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OUT_REASONS, useStore } from "@/lib/store";

export const Route = createFileRoute("/deliveries")({
  head: () => ({ meta: [{ title: "Deliveries & Stock-Out — JJAM Trading" }, { name: "description", content: "Record customer deliveries and non-sale stock deductions." }, { property: "og:title", content: "Deliveries & Stock-Out — JJAM Trading" }, { property: "og:description", content: "Record customer deliveries and non-sale stock deductions." }] }),
  component: Deliveries,
});

function Deliveries() {
  const { products, deliveries, stockOut, scheduleDelivery, updateDeliveryStatus } = useStore();
  const [pid, setPid] = useState("");
  const [qty, setQty] = useState(1);
  const [ref, setRef] = useState("");
  const [reason, setReason] = useState("");
  const [completingId, setCompletingId] = useState<string | null>(null);
  const [recipient, setRecipient] = useState("");
  const [signoff, setSignoff] = useState("");
  const selectedProduct = products.find((p) => p.id === pid);

  const submit = () => {
    try {
      if (reason === "Customer Delivery") {
        scheduleDelivery(pid, qty, ref);
        toast.success("Delivery scheduled");
      } else {
        stockOut(pid, qty, { reason, ref });
        toast.success("Stock-out recorded");
      }
      setQty(1);
      setRef("");
      setReason("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save");
    }
  };

  const changeStatus = (id: string, status: "Out for Delivery" | "Returned") => {
    try {
      updateDeliveryStatus(id, status);
      toast.success(`Delivery marked ${status.toLocaleLowerCase()}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update delivery");
    }
  };

  const completeDelivery = () => {
    if (!completingId) return;
    try {
      updateDeliveryStatus(completingId, "Delivered", { recipient, signoff });
      toast.success("Delivery marked delivered");
      setCompletingId(null);
      setRecipient("");
      setSignoff("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not complete delivery");
    }
  };

  return (
    <AppShell title="Deliveries & Stock-Out" subtitle="Schedule customer deliveries, track fulfillment, and record other stock deductions" allow={["owner", "delivery"]}>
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
          <Button onClick={submit} disabled={!selectedProduct || !reason} className="justify-self-start"><Truck className="h-4 w-4" />{reason === "Customer Delivery" ? "Schedule delivery" : "Save stock-out"}</Button>
        </CardContent>
      </Card>

      <Card><CardHeader><CardTitle className="text-base">Delivery tracking</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow><TableHead>Scheduled</TableHead><TableHead>SI / DR No.</TableHead><TableHead>Product</TableHead><TableHead className="text-right">Qty</TableHead><TableHead>Status</TableHead><TableHead>Recipient / Sign-off</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {deliveries.map((delivery) => {
                const product = products.find((p) => p.id === delivery.productId);
                return (
                  <TableRow key={delivery.id}>
                    <TableCell className="whitespace-nowrap">{new Date(delivery.date).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</TableCell>
                    <TableCell>{delivery.ref || "—"}</TableCell>
                    <TableCell className="font-medium">{product ? `${product.code} ${product.name}` : "Unknown product"}</TableCell>
                    <TableCell className="text-right">{delivery.qty}</TableCell>
                    <TableCell><Badge variant={delivery.status === "Delivered" ? "success" : delivery.status === "Returned" ? "warning" : "secondary"}>{delivery.status}</Badge></TableCell>
                    <TableCell className="text-muted-foreground">{delivery.recipient ? `${delivery.recipient} · ${delivery.signoff}` : "—"}</TableCell>
                    <TableCell>
                      {delivery.status === "Scheduled" && <Button size="sm" onClick={() => changeStatus(delivery.id, "Out for Delivery")}>Dispatch</Button>}
                      {delivery.status === "Out for Delivery" && <div className="flex gap-2">
                        <Button size="sm" onClick={() => setCompletingId(delivery.id)}>Mark delivered</Button>
                        <Button size="sm" variant="outline" onClick={() => changeStatus(delivery.id, "Returned")}>Return</Button>
                      </div>}
                    </TableCell>
                  </TableRow>
                );
              })}
              {deliveries.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No deliveries scheduled yet.</TableCell></TableRow>}
            </TableBody>
          </Table></div>
        </CardContent>
      </Card>

      <Dialog open={completingId !== null} onOpenChange={(open) => { if (!open) setCompletingId(null); }}>
        <DialogContent><DialogHeader><DialogTitle>Confirm delivery</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2"><Label>Recipient name</Label><Input value={recipient} onChange={(e) => setRecipient(e.target.value)} /></div>
            <div className="space-y-2"><Label>Sign-off reference</Label><Input value={signoff} onChange={(e) => setSignoff(e.target.value)} placeholder="Signature, receipt, or confirmation reference" /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setCompletingId(null)}>Cancel</Button><Button onClick={completeDelivery} disabled={!recipient.trim() || !signoff.trim()}>Confirm delivered</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
