import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Store, ShieldCheck, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useStore, type Role } from "@/lib/store";
import { useHydratedStore } from "@/components/AppShell";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — JJAM Trading Inventory & Sales" },
      { name: "description", content: "Sign in to JJAM Trading's integrated inventory and sales monitoring system." },
      { property: "og:title", content: "JJAM Trading Inventory & Sales" },
      { property: "og:description", content: "Inventory and sales monitoring for JJAM Trading General Merchandise." },
    ],
  }),
  component: Login,
});

function Login() {
  useHydratedStore();
  const login = useStore((s) => s.login);
  const nav = useNavigate();
  const [role, setRole] = useState<Role>("owner");
  const [username, setUsername] = useState("owner");
  const [password, setPassword] = useState("demo123");

  const pick = (r: Role) => { setRole(r); setUsername(r === "owner" ? "owner" : "cashier1"); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    login(role, role === "owner" ? "Juan Tamayo" : "Maria Santos");
    nav({ to: role === "owner" ? "/dashboard" : "/sales" });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground"><Store /></div>
          <span className="font-display text-lg font-bold text-sidebar-accent-foreground">JJAM Trading General Merchandise</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-bold leading-tight text-sidebar-accent-foreground">Integrated Inventory & Sales Monitoring</h2>
          <p className="mt-4 max-w-md opacity-80">Bring in sales from the counter POS, keep stock levels accurate, and see what's selling — janitorial, office supplies, computers and CCTV.</p>
        </div>
        <p className="text-xs opacity-60">Prototype · mock data only</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Sign in</h1>
            <p className="text-sm text-muted-foreground">Choose a role to explore the demo.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {([["owner", "Owner / Admin", ShieldCheck], ["cashier", "Cashier", ShoppingCart]] as const).map(([r, l, I]) => (
              <button type="button" key={r} onClick={() => pick(r)}
                className={cn("flex flex-col items-start gap-2 rounded-lg border bg-card p-4 text-left text-sm font-medium transition", role === r ? "border-primary ring-2 ring-primary/20" : "hover:border-primary/40")}>
                <I className={cn("h-5 w-5", role === r ? "text-primary" : "text-muted-foreground")} />{l}
              </button>
            ))}
          </div>
          <div className="space-y-2"><Label htmlFor="u">Username</Label><Input id="u" value={username} onChange={(e) => setUsername(e.target.value)} /></div>
          <div className="space-y-2"><Label htmlFor="p">Password</Label><Input id="p" type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          <Button type="submit" className="w-full" size="lg">Sign in as {role === "owner" ? "Owner" : "Cashier"}</Button>
        </form>
      </div>
    </div>
  );
}
