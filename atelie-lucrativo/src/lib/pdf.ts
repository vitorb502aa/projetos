import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatBRL } from "./money";
import { formatDate } from "./dates";

const ROSE: [number, number, number] = [154, 92, 101];
const COCOA: [number, number, number] = [94, 68, 57];
const INK: [number, number, number] = [61, 53, 50];
const MUTED: [number, number, number] = [110, 99, 93];
const BLUSH: [number, number, number] = [245, 227, 231];

export type AtelierInfo = { name: string; artisan?: string | null; whatsapp?: string | null; instagram?: string | null; city?: string | null; logoUrl?: string | null };

async function loadImage(url: string | null | undefined): Promise<{ data: string; w: number; h: number } | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const bmp = await createImageBitmap(blob);
    const c = document.createElement("canvas");
    c.width = bmp.width; c.height = bmp.height;
    c.getContext("2d")!.drawImage(bmp, 0, 0);
    return { data: c.toDataURL("image/png"), w: bmp.width, h: bmp.height };
  } catch {
    return null;
  }
}

function phoneFmt(p?: string | null) {
  const d = (p ?? "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return p ?? "";
}

async function header(doc: jsPDF, a: AtelierInfo, title: string, subtitle?: string) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(...BLUSH);
  doc.rect(0, 0, W, 34, "F");
  let x = 14;
  const logo = await loadImage(a.logoUrl);
  if (logo) {
    const h = 20, w = Math.min(40, (logo.w / logo.h) * h);
    doc.addImage(logo.data, "PNG", 14, 7, w, h);
    x = 14 + w + 5;
  }
  doc.setTextColor(...COCOA);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(a.name || "Meu ateliê", x, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  const contact = [a.artisan, a.whatsapp ? `WhatsApp ${phoneFmt(a.whatsapp)}` : null, a.instagram ? `@${a.instagram.replace(/^@/, "")}` : null, a.city].filter(Boolean).join("   ");
  if (contact) doc.text(contact, x, 21, { maxWidth: W - x - 14 });
  doc.setTextColor(...ROSE);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(title, 14, 48);
  if (subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...MUTED);
    doc.text(subtitle, 14, 54);
  }
  // linha de costura
  doc.setDrawColor(...ROSE);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(14, 58, W - 14, 58);
  doc.setLineDashPattern([], 0);
  return 64;
}

function footer(doc: jsPDF, note: string) {
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(note, 14, H - 8);
    doc.text(`${i}/${n}`, W - 14, H - 8, { align: "right" });
  }
}

function kv(doc: jsPDF, y: number, rows: [string, string][], x = 14, w = 182) {
  doc.setFontSize(10);
  for (const [k, v] of rows) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED);
    doc.text(k, x, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...INK);
    doc.text(v, x + w, y, { align: "right" });
    y += 6.5;
  }
  return y;
}

function paragraph(doc: jsPDF, y: number, label: string, text: string | null | undefined) {
  if (!text) return y;
  if (y > 260) { doc.addPage(); y = 20; }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...COCOA);
  doc.text(label, 14, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...INK);
  const lines = doc.splitTextToSize(text, 182);
  doc.text(lines, 14, y + 5.5);
  return y + 5.5 + lines.length * 5 + 4;
}

export type DocItem = { name: string; quantity: number; unit_price_cents: number };

export async function budgetPDF(a: AtelierInfo, b: {
  number: number; customer_name: string; customer_phone?: string | null; issue_date: string; valid_until?: string | null;
  production_days?: number | null; payment_terms?: string | null; notes?: string | null; items: DocItem[];
  subtotal_cents: number; discount_cents: number; shipping_cents: number; total_cents: number; deposit_cents: number;
}): Promise<Blob> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = await header(doc, a, `Orçamento nº ${String(b.number).padStart(4, "0")}`, `Emitido em ${formatDate(b.issue_date)}${b.valid_until ? `  •  Válido até ${formatDate(b.valid_until)}` : ""}`);
  doc.setFontSize(11);
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.text(`Para: ${b.customer_name}`, 14, y);
  doc.setFont("helvetica", "normal");
  if (b.customer_phone) doc.text(phoneFmt(b.customer_phone), 196, y, { align: "right" });
  y += 6;
  autoTable(doc, {
    startY: y,
    head: [["Produto", "Qtd.", "Valor unitário", "Total"]],
    body: b.items.map((i) => [i.name, String(i.quantity), formatBRL(i.unit_price_cents), formatBRL(i.quantity * i.unit_price_cents)]),
    styles: { font: "helvetica", fontSize: 10, textColor: INK, cellPadding: 3 },
    headStyles: { fillColor: ROSE, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [255, 250, 247] },
    columnStyles: { 1: { halign: "center", cellWidth: 16 }, 2: { halign: "right", cellWidth: 34 }, 3: { halign: "right", cellWidth: 34 } },
    margin: { left: 14, right: 14 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  const rows: [string, string][] = [["Subtotal", formatBRL(b.subtotal_cents)]];
  if (b.discount_cents) rows.push(["Desconto", `- ${formatBRL(b.discount_cents)}`]);
  if (b.shipping_cents) rows.push(["Frete", formatBRL(b.shipping_cents)]);
  y = kv(doc, y, rows, 110, 86);
  doc.setFillColor(...BLUSH);
  doc.roundedRect(108, y - 4.5, 90, 10, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(...ROSE);
  doc.text("Total", 112, y + 2);
  doc.text(formatBRL(b.total_cents), 194, y + 2, { align: "right" });
  y += 12;
  if (b.deposit_cents) y = kv(doc, y, [["Entrada", formatBRL(b.deposit_cents)], ["Saldo restante", formatBRL(Math.max(b.total_cents - b.deposit_cents, 0))]], 110, 86);
  y += 4;
  if (b.production_days) y = paragraph(doc, y, "Prazo de produção", `${b.production_days} dias após a confirmação do pedido.`);
  y = paragraph(doc, y, "Condições de pagamento", b.payment_terms);
  paragraph(doc, y, "Observações", b.notes);
  footer(doc, `${a.name} — orçamento gerado pelo Ateliê Lucrativo`);
  return doc.output("blob");
}

export async function pricingPDF(a: AtelierInfo, c: {
  name: string; date: string; lines: [string, string][]; materials?: { name: string; used: string; cost_cents: number }[];
  comparison: { label: string; price: number; profit: number; margin: number }[];
}): Promise<Blob> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = await header(doc, a, `Cálculo de preço: ${c.name}`, `Gerado em ${formatDate(c.date)} — documento interno, não enviar à cliente`);
  y = kv(doc, y, c.lines);
  y += 4;
  if (c.materials?.length) {
    autoTable(doc, {
      startY: y,
      head: [["Material", "Quantidade usada", "Custo"]],
      body: c.materials.map((m) => [m.name, m.used, formatBRL(m.cost_cents)]),
      styles: { fontSize: 10, textColor: INK },
      headStyles: { fillColor: ROSE, textColor: [255, 255, 255] },
      columnStyles: { 2: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }
  autoTable(doc, {
    startY: y,
    head: [["Comparação", "Preço", "Lucro", "Margem"]],
    body: c.comparison.map((r) => [r.label, formatBRL(r.price), formatBRL(r.profit), `${r.margin.toLocaleString("pt-BR")}%`]),
    styles: { fontSize: 10, textColor: INK },
    headStyles: { fillColor: COCOA, textColor: [255, 255, 255] },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });
  footer(doc, "Valores estimados a partir das informações digitadas.");
  return doc.output("blob");
}

export async function receiptPDF(a: AtelierInfo, r: { orderNumber: number; customer: string; payments: { date: string; kind: string; method: string | null; amount_cents: number }[]; total_cents: number; paid_cents: number }): Promise<Blob> {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  let y = await header(doc, a, `Comprovante de pagamento`, `Encomenda nº ${String(r.orderNumber).padStart(4, "0")} — ${r.customer}`);
  autoTable(doc, {
    startY: y,
    head: [["Data", "Tipo", "Forma", "Valor"]],
    body: r.payments.map((p) => [formatDate(p.date), p.kind === "estorno" ? "Estorno" : "Pagamento", p.method ?? "—", formatBRL(p.kind === "estorno" ? -p.amount_cents : p.amount_cents)]),
    styles: { fontSize: 9, textColor: INK },
    headStyles: { fillColor: ROSE, textColor: [255, 255, 255] },
    columnStyles: { 3: { halign: "right" } },
    margin: { left: 10, right: 10 },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  kv(doc, y, [["Valor da encomenda", formatBRL(r.total_cents)], ["Total recebido", formatBRL(r.paid_cents)], ["Saldo", formatBRL(Math.max(r.total_cents - r.paid_cents, 0))]], 10, 128);
  footer(doc, "Comprovante de pagamentos registrados pelo ateliê. Não é documento fiscal.");
  return doc.output("blob");
}

export async function financeReportPDF(a: AtelierInfo, rep: { period: string; summary: [string, string][]; categories: { name: string; cents: number }[]; transactions: { date: string; kind: string; description: string; cents: number }[] }): Promise<Blob> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = await header(doc, a, "Relatório financeiro", rep.period);
  y = kv(doc, y, rep.summary);
  y += 4;
  if (rep.categories.length) {
    autoTable(doc, {
      startY: y, head: [["Despesas por categoria", "Valor"]],
      body: rep.categories.map((c) => [c.name, formatBRL(c.cents)]),
      styles: { fontSize: 10, textColor: INK }, headStyles: { fillColor: COCOA, textColor: [255, 255, 255] },
      columnStyles: { 1: { halign: "right" } }, margin: { left: 14, right: 14 },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }
  autoTable(doc, {
    startY: y, head: [["Data", "Tipo", "Descrição", "Valor"]],
    body: rep.transactions.map((t) => [formatDate(t.date), t.kind, t.description, formatBRL(t.cents)]),
    styles: { fontSize: 9, textColor: INK }, headStyles: { fillColor: ROSE, textColor: [255, 255, 255] },
    columnStyles: { 0: { cellWidth: 22 }, 1: { cellWidth: 20 }, 3: { halign: "right", cellWidth: 30 } }, margin: { left: 14, right: 14 },
  });
  footer(doc, "Relatório gerencial. Não substitui a contabilidade fiscal.");
  return doc.output("blob");
}
