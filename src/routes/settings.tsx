import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { RotateCcw, UserPlus } from "lucide-react";
import { AppShell, StatusBadge } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { newId, useStore, type Role } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — JJAM Trading" }, { name: "description", content: "Low-stock levels and user accounts." }, { property: "og:title", content: "Settings — JJAM Trading" }, { property: "og:description", content: "Low-stock levels and user accounts." }] }),
  component: Settings,
});

function Settings() {
  const { products, setLow, users, upsertUser, reset } = useStore();
  const [adding, setAdding] = useState(false);
  return (
    <AppShell title="Settings" subtitle="Stock thresholds and user accounts" allow={["owner"]}
      actions={<Button variant="outline" onClick={() => { reset(); toast.success("Demo data reset"); }}><RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset demo data</span></Button>}>
      <Tabs defaultValue="levels">
        <TabsList><TabsTrigger value="levels">Low-stock levels</TabsTrigger><TabsTrigger value="users">User accounts</TabsTrigger></TabsList>
        <TabsContent value="levels" className="mt-4">
          <Card><CardHeader><CardTitle className="text-base">Low-stock level per product</CardTitle><p className="text-sm text-muted-foreground">An alert shows when stock reaches this number or below.</p></CardHeader>
            <CardContent className="p-0"><div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="text-right">Current stock</TableHead><TableHead className="w-36">Low-stock level</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{products.map((p) => (
                <TableRow key={p.id}><TableCell className="font-medium">{p.name}</TableCell><TableCell className="text-right">{p.stock}</TableCell>
                  <TableCell><Input type="number" min={0} defaultValue={p.low} className="h-8 w-24"
                    onBlur={(e) => { const v = +e.target.value; if (v !== p.low) { setLow(p.id, v); toast.success(`${p.name}: low-stock level set to ${v}`); } }} /></TableCell>
                  <TableCell><StatusBadge p={p} /></TableCell></TableRow>))}</TableBody>
            </Table></div></CardContent></Card>
        </TabsContent>
        <TabsContent value="users" className="mt-4">
          <Card><CardHeader className="flex-row items-center justify-between"><CardTitle className="text-base">Users</CardTitle><Button size="sm" onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" />Add user</Button></CardHeader>
            <CardContent className="p-0"><div className="overflow-x-auto"><Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Username</TableHead><TableHead>Role</TableHead><TableHead>Active</TableHead></TableRow></TableHeader>
              <TableBody>{users.map((u) => (
                <TableRow key={u.id}><TableCell className="font-medium">{u.name}</TableCell><TableCell className="text-muted-foreground">{u.username}</TableCell>
                  <TableCell><Badge variant={u.role === "owner" ? "default" : "secondary"}>{u.role === "owner" ? "Owner / Admin" : "Cashier"}</Badge></TableCell>
                  <TableCell><Switch checked={u.active} disabled={u.role === "owner"} onCheckedChange={(v) => { upsertUser({ ...u, active: v }); toast.success(`${u.name} ${v ? "activated" : "deactivated"}`); }} /></TableCell></TableRow>))}</TableBody>
            </Table></div></CardContent></Card>
        </TabsContent>
      </Tabs>
      {adding && <AddUser onClose={() => setAdding(false)} />}
    </AppShell>
  );
}

function AddUser({ onClose }: { onClose: () => void }) {
  const upsertUser = useStore((s) => s.upsertUser);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<Role>("cashier");
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>Add user</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          <div className="space-y-2"><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="space-y-2"><Label>Username</Label><Input value={username} onChange={(e) => setUsername(e.target.value)} /></div>
          <div className="space-y-2"><Label>Role</Label><Select value={role} onValueChange={(v) => setRole(v as Role)}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="cashier">Cashier</SelectItem><SelectItem value="owner">Owner / Admin</SelectItem></SelectContent></Select></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => { if (!name || !username) return void toast.error("Name and username are required"); upsertUser({ id: newId(), name, username, role, active: true }); toast.success(`Added ${name}`); onClose(); }}>Save</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
