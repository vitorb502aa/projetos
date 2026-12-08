import type { DesignColors, Layout } from "@/data/designTemplates";

export type ArtData = {
  layout: Layout; w: number; h: number; colors: DesignColors;
  title: string; subtitle: string; body: string; badge: string; footer: string;
  photo: HTMLImageElement | null; logo: HTMLImageElement | null;
};

export const FONT = '"Nunito Sans Variable", "Nunito Sans", system-ui, sans-serif';

/** Quebra o texto em linhas que cabem na largura. Respeita quebras de linha manuais. */
export function wrapText(measure: (s: string) => number, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) { out.push(""); continue; }
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (measure(test) <= maxWidth || !line) line = test;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
}

/** Reduz a fonte até o texto caber no número máximo de linhas. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number, size: number, weight: number, min = 28) {
  let s = size;
  for (;;) {
    ctx.font = `${weight} ${s}px ${FONT}`;
    const lines = wrapText((t) => ctx.measureText(t).width, text, maxWidth);
    if (lines.length <= maxLines || s <= min) return { size: s, lines: lines.slice(0, Math.max(maxLines, 1)) };
    s -= 4;
  }
}

function drawLines(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, opts: { size: number; weight: number; color: string; maxLines: number; align?: CanvasTextAlign; lh?: number }) {
  if (!text.trim()) return y;
  const { size, lines } = fitText(ctx, text, maxWidth, opts.maxLines, opts.size, opts.weight);
  ctx.fillStyle = opts.color;
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "top";
  const lh = size * (opts.lh ?? 1.18);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  return y + lines.length * lh;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") { ctx.roundRect(x, y, w, h, r); return; }
  const k = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function cover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, radius = 0) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  ctx.restore();
}

function placeholder(ctx: CanvasRenderingContext2D, c: DesignColors, x: number, y: number, w: number, h: number, radius = 0) {
  ctx.save();
  rr(ctx, x, y, w, h, radius);
  ctx.fillStyle = c.soft;
  ctx.fill();
  ctx.fillStyle = c.accent;
  ctx.globalAlpha = 0.6;
  ctx.font = `700 36px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Adicione uma foto", x + w / 2, y + h / 2);
  ctx.restore();
}

function stitchRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, r = 36) {
  ctx.save();
  ctx.setLineDash([18, 14]);
  ctx.lineWidth = 5;
  ctx.strokeStyle = color;
  rr(ctx, x, y, w, h, r);
  ctx.stroke();
  ctx.restore();
}

function stitchLine(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number, color: string) {
  ctx.save();
  ctx.setLineDash([16, 12]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  ctx.restore();
}

function pill(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, bg: string, fg: string, size = 44) {
  if (!text.trim()) return y;
  ctx.font = `800 ${size}px ${FONT}`;
  const w = Math.min(ctx.measureText(text).width + size * 1.6, 960);
  const h = size * 1.9;
  rr(ctx, cx - w / 2, y, w, h, h / 2);
  ctx.fillStyle = bg; ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, cx, y + h / 2 + 2, 900);
  return y + h;
}

function footer(ctx: CanvasRenderingContext2D, d: ArtData, bottom: number, color: string) {
  let x = d.w / 2;
  if (d.logo) {
    const s = 96;
    ctx.save();
    ctx.beginPath(); ctx.arc(d.w / 2, bottom - s - 70, s / 2, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    ctx.drawImage(d.logo, d.w / 2 - s / 2, bottom - s * 1.5 - 70, s, s);
    ctx.restore();
  }
  if (d.footer.trim()) {
    ctx.font = `700 34px ${FONT}`;
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(d.footer, x, bottom - 24, d.w - 160);
  }
}

/** Desenha a arte inteira. Margens maiores no formato stories (área segura). */
export function renderArt(ctx: CanvasRenderingContext2D, d: ArtData) {
  const { w, h, colors: c } = d;
  const story = h >= 1900;
  const top = story ? 250 : 90;
  const bottom = story ? h - 250 : h - 60;
  const pad = 90;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, w, h);

  switch (d.layout) {
    case "photoFull": {
      if (d.photo) cover(ctx, d.photo, 0, 0, w, h); else placeholder(ctx, c, 0, 0, w, h);
      const panelH = Math.min(h * 0.36, 460);
      const py = bottom - panelH - (story ? 0 : 20);
      ctx.save(); ctx.globalAlpha = 0.93; rr(ctx, 60, py, w - 120, panelH, 40); ctx.fillStyle = c.bg; ctx.fill(); ctx.restore();
      stitchRect(ctx, 80, py + 20, w - 160, panelH - 40, c.accent, 30);
      let y = py + 60;
      y = drawLines(ctx, d.title, w / 2, y, w - 260, { size: 76, weight: 900, color: c.text, maxLines: 2 });
      y = drawLines(ctx, d.subtitle, w / 2, y + 14, w - 260, { size: 40, weight: 600, color: c.accent, maxLines: 2 });
      if (d.footer) { ctx.font = `700 32px ${FONT}`; ctx.fillStyle = c.text; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText(d.footer, w / 2, py + panelH - 50, w - 260); }
      if (d.logo) { const s = 110; ctx.save(); ctx.beginPath(); ctx.arc(w - 120, top + 30, s / 2, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(d.logo, w - 120 - s / 2, top + 30 - s / 2, s, s); ctx.restore(); }
      break;
    }
    case "frame": {
      stitchRect(ctx, 40, story ? 200 : 40, w - 80, (story ? h - 400 : h - 80), c.accent, 48);
      const ph = Math.round((bottom - top) * 0.56);
      if (d.photo) cover(ctx, d.photo, pad + 20, top + 20, w - (pad + 20) * 2, ph, 36); else placeholder(ctx, c, pad + 20, top + 20, w - (pad + 20) * 2, ph, 36);
      let y = top + ph + 60;
      y = drawLines(ctx, d.title, w / 2, y, w - 2 * pad - 40, { size: 70, weight: 900, color: c.text, maxLines: 2 });
      drawLines(ctx, d.subtitle, w / 2, y + 12, w - 2 * pad - 40, { size: 40, weight: 600, color: c.accent, maxLines: 2 });
      footer(ctx, d, bottom, c.text);
      break;
    }
    case "text": {
      ctx.save(); ctx.fillStyle = c.soft;
      ctx.beginPath(); ctx.arc(w * 0.12, top + 40, 170, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w * 0.92, bottom - 160, 240, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const block = (bottom - top);
      let y = top + block * 0.2;
      y = drawLines(ctx, d.title, w / 2, y, w - 2 * pad, { size: 112, weight: 900, color: c.text, maxLines: 3, lh: 1.08 });
      stitchLine(ctx, w / 2 - 160, y + 34, w / 2 + 160, c.accent);
      y = drawLines(ctx, d.subtitle, w / 2, y + 70, w - 2 * pad, { size: 48, weight: 700, color: c.accent, maxLines: 3 });
      y = drawLines(ctx, d.body, w / 2, y + 30, w - 2 * pad - 40, { size: 38, weight: 500, color: c.text, maxLines: 5, lh: 1.35 });
      pill(ctx, d.badge, w / 2, y + 50, c.accent, c.bg);
      footer(ctx, d, bottom, c.text);
      break;
    }
    case "split": {
      const ph = Math.round(h * (story ? 0.52 : 0.56));
      if (d.photo) cover(ctx, d.photo, 0, 0, w, ph); else placeholder(ctx, c, 0, 0, w, ph);
      ctx.fillStyle = c.bg; rr(ctx, 0, ph - 40, w, h - ph + 40, 40); ctx.fill();
      let y = ph + 30;
      y = drawLines(ctx, d.title, w / 2, y, w - 2 * pad, { size: 74, weight: 900, color: c.text, maxLines: 2 });
      y = drawLines(ctx, d.subtitle, w / 2, y + 10, w - 2 * pad, { size: 40, weight: 600, color: c.accent, maxLines: 2 });
      pill(ctx, d.badge, w / 2, y + 30, c.accent, c.bg, 50);
      footer(ctx, d, bottom, c.text);
      break;
    }
    case "polaroid": {
      ctx.fillStyle = c.soft; ctx.fillRect(0, 0, w, h);
      const cw = w - 220, chh = Math.min((bottom - top) * 0.78, cw * 1.18);
      ctx.save();
      ctx.translate(w / 2, top + chh / 2 + 10); ctx.rotate(-0.035);
      ctx.shadowColor = "rgba(61,53,50,.18)"; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
      ctx.fillStyle = "#FFFFFF"; ctx.fillRect(-cw / 2, -chh / 2, cw, chh);
      ctx.shadowColor = "transparent";
      const inner = cw - 70;
      if (d.photo) cover(ctx, d.photo, -inner / 2, -chh / 2 + 35, inner, inner * 0.92); else placeholder(ctx, c, -inner / 2, -chh / 2 + 35, inner, inner * 0.92);
      drawLines(ctx, d.title, 0, -chh / 2 + 35 + inner * 0.92 + 30, inner, { size: 60, weight: 800, color: c.text, maxLines: 2 });
      ctx.restore();
      drawLines(ctx, d.subtitle, w / 2, top + chh + 60, w - 2 * pad, { size: 42, weight: 700, color: c.accent, maxLines: 2 });
      footer(ctx, d, bottom, c.text);
      break;
    }
    case "list": {
      let y = top + 30;
      y = drawLines(ctx, d.title, w / 2, y, w - 2 * pad, { size: 84, weight: 900, color: c.text, maxLines: 2 });
      y = drawLines(ctx, d.subtitle, w / 2, y + 10, w - 2 * pad, { size: 42, weight: 700, color: c.accent, maxLines: 2 });
      y += 50;
      const items = d.body.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 7);
      const avail = bottom - 200 - y;
      const rowH = Math.min(150, avail / Math.max(items.length, 1));
      items.forEach((it, i) => {
        const ry = y + i * rowH;
        rr(ctx, pad, ry, w - 2 * pad, rowH - 22, 28); ctx.fillStyle = i % 2 ? c.soft : "#FFFFFF"; ctx.fill();
        ctx.fillStyle = c.accent; ctx.beginPath(); ctx.arc(pad + 56, ry + (rowH - 22) / 2, 16, 0, Math.PI * 2); ctx.fill();
        const fs = Math.min(42, (rowH - 22) * 0.42);
        ctx.font = `700 ${fs}px ${FONT}`; ctx.fillStyle = c.text; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText(it, pad + 100, ry + (rowH - 22) / 2 + 2, w - 2 * pad - 140);
      });
      footer(ctx, d, bottom, c.text);
      break;
    }
    case "quote": {
      ctx.fillStyle = c.accent; ctx.globalAlpha = 0.25; ctx.font = `900 360px ${FONT}`; ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText("“", pad - 20, top - 60); ctx.globalAlpha = 1;
      const mid = top + (bottom - top) * 0.28;
      let y = drawLines(ctx, d.body, w / 2, mid, w - 2 * pad - 40, { size: 58, weight: 700, color: c.text, maxLines: 8, lh: 1.3 });
      stitchLine(ctx, w / 2 - 120, y + 40, w / 2 + 120, c.accent);
      y = drawLines(ctx, d.subtitle, w / 2, y + 70, w - 2 * pad, { size: 42, weight: 800, color: c.accent, maxLines: 1 });
      if (d.title.trim()) drawLines(ctx, d.title, w / 2, y + 10, w - 2 * pad, { size: 34, weight: 600, color: c.text, maxLines: 2 });
      footer(ctx, d, bottom, c.text);
      break;
    }
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível carregar a imagem."));
    img.src = src;
  });
}
