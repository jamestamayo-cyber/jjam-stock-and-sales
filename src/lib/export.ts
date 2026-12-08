export type Report = { title: string; columns: string[]; rows: (string | number)[][] };

const esc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const fileName = (r: Report, ext: string) => `JJAM-${r.title.replace(/[^a-z0-9]+/gi, "-")}-${new Date().toISOString().slice(0, 10)}.${ext}`;

function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function exportExcel(r: Report) {
  const html = `<html><head><meta charset="utf-8"></head><body><h3>JJAM Trading — ${esc(r.title)}</h3><table border="1"><tr>${r.columns.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${r.rows.map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
  download(new Blob([html], { type: "application/vnd.ms-excel" }), fileName(r, "xls"));
}

export function exportCsv(r: Report) {
  const cell = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const csv = [r.columns, ...r.rows].map((row) => row.map(cell).join(",")).join("\r\n");
  download(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }), fileName(r, "csv"));
}

export async function exportPdf(r: Report) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: r.columns.length > 6 ? "landscape" : "portrait" });
  doc.setFontSize(14);
  doc.text("JJAM Trading General Merchandise", 14, 16);
  doc.setFontSize(10);
  doc.text(`${r.title} · generated ${new Date().toLocaleString("en-PH")}`, 14, 23);
  const clean = (v: string | number) => String(v).replace(/₱/g, "PHP ").replace(/[→−]/g, (m) => (m === "→" ? "->" : "-"));
  autoTable(doc, { startY: 28, head: [r.columns.map(clean)], body: r.rows.map((row) => row.map(clean)), styles: { fontSize: 8 }, headStyles: { fillColor: [30, 64, 120] } });
  download(doc.output("blob"), fileName(r, "pdf"));
}
