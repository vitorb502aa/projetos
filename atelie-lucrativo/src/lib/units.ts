export type Unit = "g" | "kg" | "m" | "cm" | "ml" | "l" | "un";

export const UNITS: { value: Unit; label: string; short: string }[] = [
  { value: "g", label: "Gramas", short: "g" },
  { value: "kg", label: "Quilogramas", short: "kg" },
  { value: "cm", label: "Centímetros", short: "cm" },
  { value: "m", label: "Metros", short: "m" },
  { value: "ml", label: "Mililitros", short: "ml" },
  { value: "l", label: "Litros", short: "L" },
  { value: "un", label: "Unidades", short: "un" },
];

const DIMENSION: Record<Unit, "massa" | "comprimento" | "volume" | "unidade"> = {
  g: "massa", kg: "massa", cm: "comprimento", m: "comprimento", ml: "volume", l: "volume", un: "unidade",
};
const FACTOR: Record<Unit, number> = { g: 1, kg: 1000, cm: 1, m: 100, ml: 1, l: 1000, un: 1 };

export function areCompatible(a: Unit, b: Unit): boolean {
  return DIMENSION[a] === DIMENSION[b];
}

export function compatibleUnits(u: Unit): Unit[] {
  return (Object.keys(DIMENSION) as Unit[]).filter((x) => areCompatible(u, x));
}

export class IncompatibleUnitsError extends Error {
  constructor(from: Unit, to: Unit) {
    super(`Não dá para converter ${unitLabel(from)} em ${unitLabel(to)}.`);
  }
}

export function convert(quantity: number, from: Unit, to: Unit): number {
  if (!areCompatible(from, to)) throw new IncompatibleUnitsError(from, to);
  // arredonda em 6 casas para evitar resíduos de ponto flutuante (0,1 + 0,2)
  return Math.round(((quantity * FACTOR[from]) / FACTOR[to]) * 1e6) / 1e6;
}

export function unitLabel(u: Unit): string {
  return UNITS.find((x) => x.value === u)?.label.toLowerCase() ?? u;
}
export function unitShort(u: Unit): string {
  return UNITS.find((x) => x.value === u)?.short ?? u;
}

export function formatQty(q: number, u?: Unit): string {
  const s = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(q);
  return u ? `${s} ${unitShort(u)}` : s;
}
