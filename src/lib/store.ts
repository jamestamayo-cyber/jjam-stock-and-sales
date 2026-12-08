import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "owner" | "cashier" | "delivery" | "audit";
export const ROLE_LABEL: Record<Role, string> = { owner: "Owner / Admin", cashier: "Cashier", delivery: "Delivery Staff", audit: "Audit Team" };
export const homeOf = (r: Role) => (r === "cashier" ? "/sales" : r === "delivery" ? "/deliveries" : "/dashboard");

export const LOCATIONS = ["Tagaytay Branch", "San Francisco Warehouse"] as const;
export type Location = (typeof LOCATIONS)[number];
export const UNITS = ["Piece", "Pack", "Ream", "Box", "Gallon", "Set"] as const;
export const CATEGORIES = ["Janitorial", "Office Supplies", "Packaging", "ICT & CCTV"];
export const CODE_PREFIX: Record<string, string> = { Janitorial: "JAN", "Office Supplies": "OFF", Packaging: "PKG", "ICT & CCTV": "ICT" };
export const OUT_REASONS = ["Customer Delivery", "Damaged", "Internal Use", "Supplier Return"] as const;
export const ADJ_REASONS = ["Counting Error", "Damaged / Spoiled", "Theft / Loss", "Expired", "Found Stock", "Encoding Error"] as const;

export type Product = { id: string; code: string; name: string; category: string; unit: string; location: Location; barcode?: string; expiry?: string; stock: number; low: number; price: number; cost?: number };
export type Sale = { id: string; date: string; productId: string; qty: number; amount: number; source: "Manual" | "CSV"; ref: string; location: Location };
export type History = { id: string; date: string; productId: string; type: "Stock In" | "Sale" | "Stock Out" | "Adjustment"; qty: number; before: number; after: number; by: string; ref?: string; note?: string };
export type DeliveryStatus = "Scheduled" | "Out for Delivery" | "Delivered" | "Returned";
export type Delivery = { id: string; date: string; productId: string; qty: number; ref: string; status: DeliveryStatus; recipient?: string; signoff?: string };
export type User = { id: string; name: string; username: string; role: Role; active: boolean };
export type Supplier = { id: string; name: string; contact: string; phone: string; supplies: string };
export type ActionType = "Login" | "Sale Recorded" | "Stock-In" | "Delivery Release" | "Price Change" | "Stock Adjustment" | "Product Added";
export type Activity = { id: string; date: string; user: string; role: Role; action: ActionType; record: string; note: string };

const day = 86400000;
const inDays = (n: number) => new Date(Date.now() + n * day).toISOString().slice(0, 10);
const T: Location = "Tagaytay Branch", S: Location = "San Francisco Warehouse";
const P = (id: string, code: string, name: string, category: string, unit: string, location: Location, stock: number, low: number, price: number, extra: Partial<Product> = {}): Product =>
  ({ id, code, name, category, unit, location, stock, low, price, ...extra });

const seedProducts: Product[] = [
  P("p1", "JAN-001", "Sabon (Bar Soap)", "Janitorial", "Piece", T, 50, 15, 35, { barcode: "4800011122233", expiry: inDays(20) }),
  P("p2", "JAN-002", "Liquid Detergent 1L", "Janitorial", "Piece", T, 32, 10, 120, { expiry: inDays(150) }),
  P("p3", "JAN-003", "Floor Mop", "Janitorial", "Piece", T, 8, 10, 250),
  P("p4", "JAN-004", "Trash Bags (Pack of 50)", "Janitorial", "Pack", S, 0, 10, 180),
  P("p5", "JAN-005", "Bleach 1 Gallon", "Janitorial", "Gallon", S, 24, 8, 210, { expiry: inDays(12) }),
  P("p6", "OFF-001", "Bond Paper A4", "Office Supplies", "Ream", T, 60, 20, 260, { barcode: "4806500012345" }),
  P("p7", "OFF-002", "Ballpen Black", "Office Supplies", "Box", T, 14, 15, 95),
  P("p8", "OFF-003", "Stapler Heavy Duty", "Office Supplies", "Piece", S, 18, 5, 340),
  P("p9", "OFF-004", "Printer Ink Black", "Office Supplies", "Piece", T, 4, 6, 450, { expiry: inDays(25) }),
  P("p10", "OFF-005", "Folder Long", "Office Supplies", "Pack", S, 40, 10, 150),
  P("p11", "PKG-001", "Packing Tape 2\"", "Packaging", "Piece", T, 70, 20, 45),
  P("p12", "PKG-002", "Corrugated Box Medium", "Packaging", "Piece", S, 120, 30, 38),
  P("p13", "PKG-003", "Bubble Wrap Roll", "Packaging", "Piece", S, 6, 5, 520),
  P("p14", "ICT-001", "Desktop PC Core i5", "ICT & CCTV", "Set", S, 6, 3, 32500),
  P("p15", "ICT-002", "Laptop 15.6\" Ryzen 5", "ICT & CCTV", "Piece", T, 2, 3, 38900),
  P("p16", "ICT-003", "USB Keyboard & Mouse", "ICT & CCTV", "Set", T, 22, 8, 690),
  P("p17", "ICT-004", "CCTV Dome Camera 2MP", "ICT & CCTV", "Piece", T, 15, 5, 1850),
  P("p18", "ICT-005", "8-Channel DVR", "ICT & CCTV", "Piece", S, 0, 2, 5400),
];

function seedSales(): Sale[] {
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const out: Sale[] = [];
  const weights = [9, 6, 3, 4, 3, 7, 5, 1, 2, 3, 4, 3, 0.5, 0.4, 0.3, 2, 1.2, 0.2];
  const total = weights.reduce((a, b) => a + b, 0);
  const now = new Date();
  let inv = 1000;
  for (let d = 40; d >= 0; d--) {
    const dt = new Date(now);
    dt.setDate(now.getDate() - d);
    const n = 4 + Math.floor(rnd() * 6);
    for (let i = 0; i < n; i++) {
      let r = rnd() * total;
      let idx = 0;
      while (idx < weights.length - 1 && r > (weights[idx] ?? 0)) { r -= weights[idx] ?? 0; idx++; }
      const p = seedProducts[idx] ?? seedProducts[0]!;
      const qty = p.price > 5000 ? 1 : 1 + Math.floor(rnd() * 4);
      dt.setHours(d === 0 ? 8 : 8 + Math.floor(rnd() * 10), Math.floor(rnd() * 60));
      out.push({ id: `s${d}-${i}`, date: dt.toISOString(), productId: p.id, qty, amount: qty * p.price, source: "Manual", ref: `SI-${inv++}`, location: p.location });
    }
  }
  return out;
}

const ago = (d: number) => new Date(Date.now() - d * day).toISOString();
const seedHistory: History[] = [
  { id: "h1", date: ago(3), productId: "p1", type: "Stock In", qty: 40, before: 10, after: 50, by: "Juan Tamayo", ref: "PO-2024-118", note: "Unilever Distributor PH" },
  { id: "h2", date: ago(5), productId: "p6", type: "Stock In", qty: 50, before: 10, after: 60, by: "Juan Tamayo", ref: "DR-55021", note: "Paper One Trading" },
  { id: "h3", date: ago(2), productId: "p14", type: "Stock Out", qty: 1, before: 7, after: 6, by: "Pedro Cruz", ref: "DR-3301", note: "Customer Delivery" },
];
const seedLogs: Activity[] = [
  { id: "a1", date: ago(5), user: "Juan Tamayo", role: "owner", action: "Stock-In", record: "OFF-001 Bond Paper A4", note: "+50 · DR-55021" },
  { id: "a2", date: ago(3), user: "Juan Tamayo", role: "owner", action: "Stock-In", record: "JAN-001 Sabon (Bar Soap)", note: "+40 · PO-2024-118" },
  { id: "a3", date: ago(2), user: "Pedro Cruz", role: "delivery", action: "Delivery Release", record: "ICT-001 Desktop PC Core i5", note: "−1 · DR-3301 · Customer Delivery" },
  { id: "a4", date: ago(1), user: "Juan Tamayo", role: "owner", action: "Price Change", record: "JAN-002 Liquid Detergent 1L", note: "₱115 → ₱120" },
];

type State = {
  role: Role | null; userName: string;
  products: Product[]; categories: string[]; sales: Sale[]; history: History[]; deliveries: Delivery[]; users: User[]; suppliers: Supplier[]; logs: Activity[];
  login: (role: Role, name: string) => void;
  logout: () => void;
  upsertProduct: (p: Product) => void;
  addCategory: (c: string) => void;
  removeCategory: (c: string) => void;
  stockIn: (productId: string, qty: number, info: { supplier: string; ref: string }) => void;
  stockOut: (productId: string, qty: number, info: { reason: string; ref: string }) => void;
  scheduleDelivery: (productId: string, qty: number, ref: string) => void;
  updateDeliveryStatus: (deliveryId: string, status: DeliveryStatus, info?: { recipient: string; signoff: string }) => void;
  adjust: (productId: string, physical: number, reason: string) => void;
  recordSales: (items: { productId: string; qty: number }[], source: Sale["source"], ref?: string) => { name: string; before: number; after: number; low: number; qty: number; price: number }[];
  setLow: (productId: string, low: number) => void;
  upsertUser: (u: User) => void;
  addSupplier: (s: Supplier) => void;
  reset: () => void;
};

const uid = () => Math.random().toString(36).slice(2, 10);
const initial = () => ({
  products: seedProducts, categories: CATEGORIES, sales: seedSales(), history: seedHistory, deliveries: [], logs: seedLogs,
  users: [
    { id: "u1", name: "Juan Tamayo", username: "owner", role: "owner" as Role, active: true },
    { id: "u2", name: "Maria Santos", username: "cashier1", role: "cashier" as Role, active: true },
    { id: "u3", name: "Pedro Cruz", username: "delivery1", role: "delivery" as Role, active: true },
    { id: "u4", name: "Liza Ramos", username: "audit1", role: "audit" as Role, active: true },
    { id: "u5", name: "Ana Reyes", username: "cashier2", role: "cashier" as Role, active: false },
  ],
  suppliers: [
    { id: "sp1", name: "Unilever Distributor PH", contact: "Carlo Lim", phone: "0917 555 0101", supplies: "Janitorial" },
    { id: "sp2", name: "Paper One Trading", contact: "Grace Uy", phone: "0918 555 0202", supplies: "Office Supplies" },
    { id: "sp3", name: "BoxPro Packaging Corp.", contact: "Mark Sy", phone: "0919 555 0303", supplies: "Packaging" },
    { id: "sp4", name: "Octagon Computer Supply", contact: "Rey Tan", phone: "0920 555 0404", supplies: "ICT & CCTV" },
  ],
});

const label = (p: Product) => `${p.code} ${p.name}`;

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const log = (action: ActionType, record: string, note: string) => {
        const { userName, role } = get();
        set((s) => ({ logs: [{ id: uid(), date: new Date().toISOString(), user: userName || "System", role: role ?? "owner", action, record, note }, ...s.logs] }));
      };
      const find = (id: string) => {
        const p = get().products.find((x) => x.id === id);
        if (!p) throw new Error("Product not found");
        return p;
      };
      const move = (p: Product, after: number, h: Omit<History, "id" | "date" | "productId" | "before" | "after" | "by">) =>
        set((s) => ({
          products: s.products.map((x) => (x.id === p.id ? { ...x, stock: after } : x)),
          history: [{ id: uid(), date: new Date().toISOString(), productId: p.id, before: p.stock, after, by: s.userName, ...h }, ...s.history],
        }));
      return {
        role: null, userName: "", ...initial(),
        login: (role, name) => { set({ role, userName: name }); log("Login", "Session", `Signed in as ${ROLE_LABEL[role]}`); },
        logout: () => set({ role: null, userName: "" }),
        upsertProduct: (p) => {
          const old = get().products.find((x) => x.id === p.id);
          set((s) => ({ products: old ? s.products.map((x) => (x.id === p.id ? p : x)) : [...s.products, p] }));
          if (!old) log("Product Added", label(p), `${p.location} · opening stock ${p.stock}`);
          else if (old.price !== p.price) log("Price Change", label(p), `₱${old.price} → ₱${p.price}`);
        },
        addCategory: (c) => set((s) => ({ categories: s.categories.includes(c) ? s.categories : [...s.categories, c] })),
        removeCategory: (c) => set((s) => ({ categories: s.categories.filter((x) => x !== c) })),
        stockIn: (id, qty, { supplier, ref }) => {
          if (qty < 1) throw new Error("Quantity must be at least 1");
          const p = find(id);
          move(p, p.stock + qty, { type: "Stock In", qty, ref, note: supplier });
          log("Stock-In", label(p), `+${qty} · ${ref} · ${supplier} → ${p.location}`);
        },
        stockOut: (id, qty, { reason, ref }) => {
          const p = find(id);
          if (!reason) throw new Error("Reason is required");
          if (qty < 1) throw new Error("Quantity must be at least 1");
          if (qty > p.stock) throw new Error(`Only ${p.stock} available — cannot release ${qty}`);
          move(p, p.stock - qty, { type: "Stock Out", qty, ref, note: reason });
          log("Delivery Release", label(p), `−${qty} · ${ref || "no ref"} · ${reason}`);
        },
        scheduleDelivery: (productId, qty, ref) => {
          if (qty < 1) throw new Error("Quantity must be at least 1");
          const p = find(productId);
          const reserved = get().deliveries
            .filter((d) => d.productId === productId && d.status === "Scheduled")
            .reduce((sum, d) => sum + d.qty, 0);
          if (qty + reserved > p.stock) throw new Error(`Only ${Math.max(0, p.stock - reserved)} available to schedule`);
          const delivery: Delivery = { id: uid(), date: new Date().toISOString(), productId, qty, ref, status: "Scheduled" };
          set((s) => ({ deliveries: [delivery, ...s.deliveries] }));
          log("Delivery Release", label(p), `Scheduled · ${qty} · ${ref || "no ref"}`);
        },
        updateDeliveryStatus: (deliveryId, status, info) => {
          const delivery = get().deliveries.find((d) => d.id === deliveryId);
          if (!delivery) throw new Error("Delivery not found");
          const validTransition =
            (delivery.status === "Scheduled" && status === "Out for Delivery") ||
            (delivery.status === "Out for Delivery" && (status === "Delivered" || status === "Returned"));
          if (!validTransition) throw new Error(`Cannot change delivery from ${delivery.status} to ${status}`);
          const p = find(delivery.productId);
          if (status === "Out for Delivery") {
            get().stockOut(delivery.productId, delivery.qty, { reason: "Customer Delivery", ref: delivery.ref });
          }
          if (status === "Delivered" && (!info || !info.recipient.trim() || !info.signoff.trim())) {
            throw new Error("Recipient name and sign-off reference are required");
          }
          if (status === "Returned") {
            move(p, p.stock + delivery.qty, {
              type: "Stock In", qty: delivery.qty, ref: delivery.ref, note: "Returned delivery",
            });
            log("Stock-In", label(p), `+${delivery.qty} · ${delivery.ref || "no ref"} · Returned delivery`);
          }
          set((s) => ({
            deliveries: s.deliveries.map((d) => d.id === deliveryId
              ? { ...d, status, ...(status === "Delivered" ? { recipient: info.recipient.trim(), signoff: info.signoff.trim() } : {}) }
              : d),
          }));
          log("Delivery Release", label(p), `${delivery.status} → ${status}${status === "Delivered" ? ` · ${info.recipient.trim()} · ${info.signoff.trim()}` : ""}`);
        },
        adjust: (id, physical, reason) => {
          const p = find(id);
          if (!reason) throw new Error("Reason code is required");
          if (physical < 0) throw new Error("Physical count cannot be negative");
          move(p, physical, { type: "Adjustment", qty: physical - p.stock, note: reason });
          log("Stock Adjustment", label(p), `System ${p.stock} → Physical ${physical} (variance ${physical - p.stock >= 0 ? "+" : ""}${physical - p.stock}) · ${reason}`);
        },
        recordSales: (items, source, ref = "") => {
          const products = get().products.map((p) => ({ ...p }));
          const need = new Map<string, number>();
          items.forEach((it) => need.set(it.productId, (need.get(it.productId) ?? 0) + it.qty));
          for (const [id, q] of need) {
            const p = products.find((x) => x.id === id);
            if (!p) throw new Error("Product not found");
            if (q < 1 || q > p.stock) throw new Error(`Not enough stock for ${p.name}: selling ${q}, only ${p.stock} available`);
          }
          const results: ReturnType<State["recordSales"]> = [];
          const sales: Sale[] = [];
          const hist: History[] = [];
          const now = new Date().toISOString();
          const by = get().userName;
          for (const it of items) {
            const p = products.find((x) => x.id === it.productId)!;
            const before = p.stock;
            p.stock -= it.qty;
            results.push({ name: p.name, before, after: p.stock, low: p.low, qty: it.qty, price: p.price });
            sales.push({ id: uid(), date: now, productId: p.id, qty: it.qty, amount: it.qty * p.price, source, ref, location: p.location });
            hist.push({ id: uid(), date: now, productId: p.id, type: "Sale", qty: it.qty, before, after: p.stock, by, ref, ...(source === "CSV" ? { note: "CSV upload" } : {}) });
          }
          set((s) => ({ products, sales: [...s.sales, ...sales], history: [...hist, ...s.history] }));
          log("Sale Recorded", ref || "No SI/DR", `${results.length} item(s) · ₱${sales.reduce((a, x) => a + x.amount, 0).toLocaleString()} · ${source}`);
          return results;
        },
        setLow: (id, low) => set((s) => ({ products: s.products.map((x) => (x.id === id ? { ...x, low } : x)) })),
        upsertUser: (u) => set((s) => ({ users: s.users.some((x) => x.id === u.id) ? s.users.map((x) => (x.id === u.id ? u : x)) : [...s.users, u] })),
        addSupplier: (sp) => set((s) => ({ suppliers: [...s.suppliers, sp] })),
        reset: () => set(initial()),
      };
    },
    { name: "jjam-ims-v2", skipHydration: true, version: 2 },
  ),
);

export type Status = "In Stock" | "Low Stock" | "Out of Stock";
export const statusOf = (p: Pick<Product, "stock" | "low">): Status => (p.stock <= 0 ? "Out of Stock" : p.stock <= p.low ? "Low Stock" : "In Stock");
export const NEAR_EXPIRY_DAYS = 30;
export const isNearExpiry = (p: Pick<Product, "expiry">, now = Date.now()) => !!p.expiry && new Date(p.expiry).getTime() - now <= NEAR_EXPIRY_DAYS * day;
export const peso = (n: number) => "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 0 });
export const fmtDate = (d: string) => new Date(d).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
export const newId = uid;
