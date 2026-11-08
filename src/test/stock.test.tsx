import { describe, expect, it } from "vitest";
import { statusOf, useStore } from "@/lib/store";

describe("stock rules", () => {
  it("saving a sale deducts stock (Sabon 50 → 48)", () => {
    const r = useStore.getState().recordSales([{ productId: "p1", qty: 2 }], "Manual");
    expect(r[0]).toMatchObject({ before: 50, after: 48 });
    expect(useStore.getState().products.find((p) => p.id === "p1")!.stock).toBe(48);
  });
  it("status is Low at the threshold and Out of Stock at zero", () => {
    expect(statusOf({ id: "x", name: "", category: "", price: 1, low: 10, stock: 10 })).toBe("Low");
    expect(statusOf({ id: "x", name: "", category: "", price: 1, low: 10, stock: 0 })).toBe("Out of Stock");
    expect(statusOf({ id: "x", name: "", category: "", price: 1, low: 10, stock: 11 })).toBe("In Stock");
  });
});
