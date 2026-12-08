import { describe, expect, test } from "vitest";
import { PALETTES } from "@/data/palettes";
import { MESSAGES, fillTemplate } from "@/data/messages";
import { CONTENT_TYPES, TONES, generateTexts } from "@/data/marketing";
import { CONTENT_IDEAS } from "@/data/contentCalendar";
import { THEMES, generateIdeas } from "@/data/ideas";
import { DESIGN_TEMPLATES, DESIGN_CATEGORIES, FORMATS, colorsFromPalette } from "@/data/designTemplates";
import { HELP_TOPICS } from "@/data/help";
import { wrapText } from "@/lib/artRender";

describe("paletas", () => {
  test("50+ paletas com 5 cores hex válidas e chaves únicas", () => {
    expect(PALETTES.length).toBeGreaterThanOrEqual(50);
    expect(new Set(PALETTES.map((p) => p.key)).size).toBe(PALETTES.length);
    for (const p of PALETTES) {
      expect(p.colors).toHaveLength(5);
      for (const c of p.colors) expect(c).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });
  test("paletas citadas nos temas de ideias existem", () => {
    const keys = new Set(PALETTES.map((p) => p.key));
    for (const t of Object.values(THEMES)) for (const k of t.colors) expect(keys.has(k), k).toBe(true);
  });
});

describe("mensagens prontas", () => {
  test("60+ modelos com ids únicos", () => {
    expect(MESSAGES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(MESSAGES.map((m) => m.id)).size).toBe(MESSAGES.length);
  });
  test("só usam marcadores conhecidos", () => {
    const allowed = new Set(["cliente", "produto", "atelie", "prazo", "valor", "link", "data"]);
    for (const m of MESSAGES) for (const [, k] of m.body.matchAll(/\{(\w+)\}/g)) expect(allowed.has(k), `${m.id}: ${k}`).toBe(true);
  });
  test("fillTemplate troca o que foi informado e mantém o resto visível", () => {
    expect(fillTemplate("Oi, {cliente}! Prazo: {prazo}", { cliente: "Ana" })).toBe("Oi, Ana! Prazo: {prazo}");
  });
});

describe("gerador de textos", () => {
  test("13 tipos e 6 tons", () => {
    expect(CONTENT_TYPES).toHaveLength(13);
    expect(TONES).toHaveLength(6);
  });
  test("cada combinação gera 3 variações diferentes e não vazias", () => {
    for (const t of CONTENT_TYPES) for (const tone of TONES) {
      const out = generateTexts(t.value, tone.value, { produto: "Naninha", cliente: "Ana" });
      expect(out).toHaveLength(3);
      expect(new Set(out).size, `${t.value}/${tone.value}`).toBe(3);
      for (const s of out) expect(s.trim().length).toBeGreaterThan(20);
    }
  });
  test("regenerar muda as opções", () => {
    const a = generateTexts("legenda", "carinhoso", { produto: "Móbile" }, 0);
    const b = generateTexts("legenda", "carinhoso", { produto: "Móbile" }, 1);
    expect(a.join("|")).not.toBe(b.join("|"));
  });
  test("não inventa preço, avaliações, escassez ou promoções", () => {
    const forbidden = /(R\$\s?\d|\d+\s?%|últimas unidades|estoque limitado|só hoje|promoção|desconto|clientes satisfeitas|avaliações? 5|5 estrelas|mais vendido)/i;
    for (const t of CONTENT_TYPES) for (const tone of TONES) for (let seed = 0; seed < 3; seed++) {
      for (const s of generateTexts(t.value, tone.value, { produto: "Naninha" }, seed)) expect(s, `${t.value}/${tone.value}`).not.toMatch(forbidden);
    }
  });
  test("usa o preço só quando informado", () => {
    const out = generateTexts("apresentacao", "objetivo", { produto: "Naninha", preco: "R$ 89,90" }).join("\n");
    expect(out).toContain("R$ 89,90");
  });
});

describe("calendário de conteúdo", () => {
  test("30 dias, um por dia", () => {
    expect(CONTENT_IDEAS).toHaveLength(30);
    expect(CONTENT_IDEAS.map((c) => c.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  });
});

describe("ideias criativas", () => {
  test("16 temas obrigatórios", () => {
    for (const t of ["Safári", "Ursinhos", "Fazendinha", "Fundo do mar", "Floresta encantada", "Jardim", "Borboletas", "Princesas genéricas", "Céu e estrelas", "Arco-íris", "Coelhinhos", "Dinossauros", "Batizado", "Natal", "Páscoa", "Dia das Mães"]) expect(THEMES[t], t).toBeDefined();
  });
  test("gera 3 ideias completas e varia ao regenerar", () => {
    const inp = { artesanato: "Crochê", produto: "Amigurumi", tema: "Fundo do mar", publico: "", estilo: "Delicado", cores: "", ocasiao: "", dificuldade: "Iniciante" };
    const a = generateIdeas(inp, 0);
    expect(a).toHaveLength(3);
    for (const i of a) {
      expect(i.characters.length).toBeGreaterThan(0);
      expect(i.elements.length).toBe(3);
      expect(i.kit).toContain("Kit");
    }
    expect(generateIdeas(inp, 1).map((i) => i.title).join()).not.toBe(a.map((i) => i.title).join());
  });
});

describe("criador de artes", () => {
  test("12+ modelos em 8+ categorias e formatos exigidos", () => {
    expect(DESIGN_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    expect(DESIGN_CATEGORIES.length).toBeGreaterThanOrEqual(8);
    expect(FORMATS.quadrado).toMatchObject({ w: 1080, h: 1080 });
    expect(FORMATS.vertical).toMatchObject({ w: 1080, h: 1350 });
    expect(FORMATS.stories).toMatchObject({ w: 1080, h: 1920 });
  });
  test("paleta vira fundo claro e texto escuro", () => {
    const c = colorsFromPalette(["#3D3532", "#FFFAF7", "#B97880", "#F5E3E7", "#78947C"]);
    expect(c.bg).toBe("#FFFAF7");
    expect(c.text).toBe("#3D3532");
  });
  test("quebra de linha respeita largura e quebras manuais", () => {
    const measure = (s: string) => s.length * 10;
    expect(wrapText(measure, "um dois tres quatro", 100)).toEqual(["um dois", "tres", "quatro"]);
    expect(wrapText(measure, "a\nb", 100)).toEqual(["a", "b"]);
    expect(wrapText(measure, "palavramuitolonga", 50)).toEqual(["palavramuitolonga"]);
  });
});

describe("central de ajuda", () => {
  test("10 tutoriais exigidos com passos", () => {
    expect(HELP_TOPICS).toHaveLength(10);
    for (const t of HELP_TOPICS) expect(t.steps.length).toBeGreaterThanOrEqual(3);
  });
});
