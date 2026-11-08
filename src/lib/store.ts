import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "owner" | "cashier";
export type Product = { id: string; name: string; category: string; stock: number; low: number; price: number };
export type Sale = { id: string; date: string; productId: string; qty: number; amount: number; source: "Manual" | "CSV" };
export type History = { id: string; date: string; productId: string; type: "Stock In" | "Sale" | "Adjustment"; qty: number; before: number; after: number; by: string; note?: string | undefined };
export type User = { id: string; name: string; username: string; role: Role; active: boolean };

const P = (id: string, name: string, category: string, stock: number, low: number, price: number): Product => ({ id, name, category, stock, low, price });

const seedProducts: Product[] = [
  P("p1", "Sabon (Bar Soap)", "Janitorial", 50, 15, 35),
  P("p2", "Liquid Detergent 1L", "Janitorial", 32, 10, 120),
  P("p3", "Floor Mop", "Janitorial", 8, 10, 250),
  P("p4", "Trash Bags (Pack of 50)", "Janitorial", 0, 10, 180),
  P("p5", "Bleach 1Gal", "Janitorial", 24, 8, 210),
  P("p6", "Bond Paper A4 (Ream)", "Office Supplies", 60, 20, 260),
  P("p7", "Ballpen Black (Box)", "Office Supplies", 14, 15, 95),
  P("p8", "Stapler Heavy Duty", "Office Supplies", 18, 5, 340),
  P("p9", "Printer Ink Black", "Office Supplies", 4, 6, 450),
  P("p10", "Folder Long (Pack)", "Office Supplies", 40, 10, 150),
  P("p11", "Desktop PC Core i5", "Computers", 6, 3, 32500),
  P("p12", "Laptop 15.6\" Ryzen 5", "Computers", 2, 3, 38900),
  P("p13", "USB Keyboard & Mouse", "Computers", 22, 8, 690),
  P("p14", "24\" LED Monitor", "Computers", 9, 4, 7800),
  P("p15", "CCTV Dome Camera 2MP", "CCTV", 15, 5, 1850),
  P("p16", "CCTV Bullet Camera 5MP", "CCTV", 3, 5, 2950),
  P("p17", "8-Channel DVR", "CCTV", 0, 2, 5400),
  P("p18", "CCTV Cable 100m", "CCTV", 11, 4, 1200),
];

function seedSales(): Sale[] {
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const out: Sale[] = [];
  const weights = [9, 6, 3, 4, 3, 7, 5, 1, 2, 3, 0.4, 0.3, 2, 0.6, 1.2, 0.7, 0.2, 0.6];
  const now = new Date();
  for (let d = 40; d >= 0; d--) {
    const day = new Date(now);
    day.setDate(now.getDate() - d);
    const n = 4 + Math.floor(rnd() * 6);
    for (let i = 0; i < n; i++) {
      let r = rnd() * weights.reduce((a, b) => a + b, 0);
      let idx = 0;
      while (r > weights[idx]!) { r -= weights[idx]!; idx++; }
      const p = seedProducts[Math.min(idx, seedProducts.length - 1)]!;
      const qty = p.price > 5000 ? 1 : 1 + Math.floor(rnd() * 4);
      day.setHours(d === 0 ? 8 : 8 + Math.floor(rnd() * 10), Math.floor(rnd() * 60));
      out.push({ id: `s${d}-${i}`, date: day.toISOString(), productId: p.id, qty, amount: qty * p.price, source: "Manual" });
    }
  }
  return out;
}

const seedHistory: History[] = [
  { id: "h1", date: new Date(Date.now() - 86400000 * 3).toISOString(), productId: "p1", type: "Stock In", qty: 40, before: 10, after: 50, by: "Owner", note: "Supplier delivery" },
  { id: "h2", date: new Date(Date.now() - 86400000 * 5).toISOString(), productId: "p6", type: "Stock In", qty: 50, before: 10, after: 60, by: "Owner" },
  { id: "h3", date: new Date(Date.now() - 86400000 * 2).toISOString(), productId: "p11", type: "Sale", qty: 1, before: 7, after: 6, by: "Cashier" },
];

type State = {
  role: Role | null;
  userName: string;
  products: Product[];
  categories: string[];
  sales: Sale[];
  history: History[];
  users: User[];
  login: (role: Role, name: string) => void;
  logout: () => void;
  upsertProduct: (p: Product) => void;
  addCategory: (c: string) => void;
  removeCategory: (c: string) => void;
  stockIn: (productId: string, qty: number, note?: string) => void;
  recordSales: (items: { productId: string; qty: number }[], source: Sale["source"]) => { name: string; before: number; after: number; low: number }[];
  setLow: (productId: string, low: number) => void;
  upsertUser: (u: User) => void;
  reset: () => void;
};

const uid = () => Math.random().toString(36).slice(2, 10);

const initial = {
  products: seedProducts,
  categories: ["Janitorial", "Office Supplies", "Computers", "CCTV"],
  sales: seedSales(),
  history: seedHistory,
  users: [
    { id: "u1", name: "Juan Tamayo", username: "owner", role: "owner" as Role, active: true },
    { id: "u2", name: "Maria Santos", username: "cashier1", role: "cashier" as Role, active: true },
    { id: "u3", name: "Ana Reyes", username: "cashier2", role: "cashier" as Role, active: false },
  ],
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      role: null,
      userName: "",
      ...initial,
      login: (role, name) => set({ role, userName: name }),
      logout: () => set({ role: null, userName: "" }),
      upsertProduct: (p) =>
        set((s) => ({ products: s.products.some((x) => x.id === p.id) ? s.products.map((x) => (x.id === p.id ? p : x)) : [...s.products, p] })),
      addCategory: (c) => set((s) => ({ categories: s.categories.includes(c) ? s.categories : [...s.categories, c] })),
      removeCategory: (c) => set((s) => ({ categories: s.categories.filter((x) => x !== c) })),
      stockIn: (productId, qty, note) => {
        const p = get().products.find((x) => x.id === productId)!;
        set((s) => ({
          products: s.products.map((x) => (x.id === productId ? { ...x, stock: x.stock + qty } : x)),
          history: [{ id: uid(), date: new Date().toISOString(), productId, type: "Stock In" as const, qty, before: p.stock, after: p.stock + qty, by: s.userName, note }, ...s.history],
        }));
      },
      recordSales: (items, source) => {
        const results: { name: string; before: number; after: number; low: number }[] = [];
        const products = get().products.map((p) => ({ ...p }));
        const sales: Sale[] = [];
        const hist: History[] = [];
        const now = new Date().toISOString();
        for (const it of items) {
          const p = products.find((x) => x.id === it.productId)!;
          const before = p.stock;
          p.stock -= it.qty;
          results.push({ name: p.name, before, after: p.stock, low: p.low });
          sales.push({ id: uid(), date: now, productId: p.id, qty: it.qty, amount: it.qty * p.price, source });
          hist.push({ id: uid(), date: now, productId: p.id, type: "Sale", qty: it.qty, before, after: p.stock, by: get().userName, note: source === "CSV" ? "CSV upload" : undefined });
        }
        set((s) => ({ products, sales: [...s.sales, ...sales], history: [...hist, ...s.history] }));
        return results;
      },
      setLow: (productId, low) => set((s) => ({ products: s.products.map((x) => (x.id === productId ? { ...x, low } : x)) })),
      upsertUser: (u) => set((s) => ({ users: s.users.some((x) => x.id === u.id) ? s.users.map((x) => (x.id === u.id ? u : x)) : [...s.users, u] })),
      reset: () => set({ ...initial, sales: seedSales() }),
    }),
    { name: "jjam-ims", skipHydration: true },
  ),
);

export type Status = "In Stock" | "Low" | "Out of Stock";
export const statusOf = (p: Product): Status => (p.stock <= 0 ? "Out of Stock" : p.stock <= p.low ? "Low" : "In Stock");
export const peso = (n: number) => "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 0 });
export const newId = uid;
