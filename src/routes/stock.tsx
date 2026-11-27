import { createFileRoute } from "@tanstack/react-router";
import { CashierStockAlert } from "@/components/StockAlert";
import { AppShell } from "@/components/AppShell";
import { ProductTable } from "@/components/ProductTable";

export const Route = createFileRoute("/stock")({
  head: () => ({ meta: [{ title: "Available Stock — JJAM Trading" }, { name: "description", content: "Check available stock for every product." }, { property: "og:title", content: "Available Stock — JJAM Trading" }, { property: "og:description", content: "Check available stock for every product." }] }),
  component: () => (
    <AppShell title="Available Stock" subtitle="Read-only view of current stock levels" allow={["cashier"]}>
      <CashierStockAlert />
      <ProductTable />
    </AppShell>
  ),
});
