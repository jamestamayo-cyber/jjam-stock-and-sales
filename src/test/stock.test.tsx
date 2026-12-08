import { beforeEach, describe, expect, it } from "vitest";
import { statusOf, useStore } from "@/lib/store";

describe("stock rules", () => {
  beforeEach(() => useStore.getState().reset());

  it("saving a sale deducts stock (Sabon 50 → 48)", () => {
    const r = useStore.getState().recordSales([{ productId: "p1", qty: 2 }], "Manual");
    expect(r[0]).toMatchObject({ before: 50, after: 48 });
    expect(useStore.getState().products.find((p) => p.id === "p1")!.stock).toBe(48);
  });
  it("status is Low at the threshold and Out of Stock at zero", () => {
    expect(statusOf({ low: 10, stock: 10 })).toBe("Low Stock");
    expect(statusOf({ low: 10, stock: 0 })).toBe("Out of Stock");
    expect(statusOf({ low: 10, stock: 11 })).toBe("In Stock");
  });

  it("logs delivery stock-outs and audit stock adjustments with their acting roles", () => {
    useStore.getState().login("delivery", "Pedro Cruz");
    useStore.getState().stockOut("p1", 2, { reason: "Customer Delivery", ref: "DR-TEST" });
    useStore.getState().login("audit", "Liza Ramos");
    useStore.getState().adjust("p1", 47, "Physical count discrepancy");

    const logs = useStore.getState().logs;
    expect(logs.find((entry) => entry.action === "Delivery Release")).toMatchObject({
      user: "Pedro Cruz", role: "delivery", record: "JAN-001 Sabon (Bar Soap)",
    });
    expect(logs.find((entry) => entry.action === "Stock Adjustment")).toMatchObject({
      user: "Liza Ramos", role: "audit", note: expect.stringContaining("Physical count discrepancy"),
    });
  });

  it("tracks a delivery through dispatch and sign-off", () => {
    useStore.getState().login("delivery", "Pedro Cruz");
    useStore.getState().scheduleDelivery("p1", 2, "DR-TRACK");
    const delivery = useStore.getState().deliveries[0]!;
    expect(useStore.getState().products.find((p) => p.id === "p1")!.stock).toBe(50);

    useStore.getState().updateDeliveryStatus(delivery.id, "Out for Delivery");
    useStore.getState().updateDeliveryStatus(delivery.id, "Delivered", { recipient: "Customer", signoff: "SIG-01" });

    expect(useStore.getState().deliveries[0]).toMatchObject({
      status: "Delivered", recipient: "Customer", signoff: "SIG-01",
    });
    expect(useStore.getState().products.find((p) => p.id === "p1")!.stock).toBe(48);
    expect(useStore.getState().logs.filter((entry) => entry.action === "Delivery Release").length).toBeGreaterThanOrEqual(4);
  });
});
