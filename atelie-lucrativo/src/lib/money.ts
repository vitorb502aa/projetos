// Dinheiro sempre em centavos inteiros (number seguro até 9 quadrilhões).

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBRL(cents: number | null | undefined): string {
  const v = Number.isFinite(cents as number) ? (cents as number) : 0;
  // Intl usa espaço não separável entre "R$" e o número
  return brl.format(v / 100).replace(/ /g, " ");
}

/** "1.234,56" | "1234,5" | "12" | "R$ 10,00" -> centavos. Retorna null se inválido. */
export function parseBRL(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  if (typeof input === "number") return Number.isFinite(input) ? Math.round(input * 100) : null;
  let s = input.replace(/R\$|\s/g, "").trim();
  if (!s) return null;
  const negative = s.startsWith("-");
  s = s.replace(/^-/, "");
  if (!/^[\d.,]+$/.test(s)) return null;
  const lastComma = s.lastIndexOf(",");
  let intPart: string;
  let decPart = "";
  if (lastComma >= 0) {
    intPart = s.slice(0, lastComma).replace(/\./g, "");
    decPart = s.slice(lastComma + 1);
  } else {
    // sem vírgula: pontos são separadores de milhar, exceto "12.5" (1 ou 2 casas no final)
    const m = s.match(/^(\d+)\.(\d{1,2})$/);
    if (m) {
      intPart = m[1];
      decPart = m[2];
    } else {
      intPart = s.replace(/\./g, "");
    }
  }
  if (decPart.includes(".") || decPart.length > 2 || !/^\d*$/.test(intPart) || !/^\d*$/.test(decPart)) return null;
  const cents = Number(intPart || "0") * 100 + Number((decPart + "00").slice(0, 2));
  return negative ? -cents : cents;
}

/** Máscara de digitação: os dígitos entram da direita (estilo maquininha). */
export function maskBRLInput(raw: string): { text: string; cents: number } {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "").slice(0, 13);
  const cents = Number(digits || "0");
  return { text: digits ? formatBRL(cents).replace("R$ ", "") : "", cents };
}

export function centsToInput(cents: number | null | undefined): string {
  if (!cents) return "";
  return formatBRL(cents).replace("R$ ", "");
}

/** Converte percentual (ex.: 30) para decimal (0,3). */
export const pct = (p: number) => (Number.isFinite(p) ? p : 0) / 100;

export function sumCents(values: Array<number | null | undefined>): number {
  return values.reduce<number>((a, b) => a + (b ?? 0), 0);
}
