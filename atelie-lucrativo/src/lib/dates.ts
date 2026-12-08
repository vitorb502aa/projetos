// Datas de negócio trafegam como "AAAA-MM-DD" (tipo date do banco), sem fuso.
// "Hoje" é calculado no fuso configurado da artesã (padrão America/Sao_Paulo).

export const DEFAULT_TZ = "America/Sao_Paulo";

export function todayISO(tz = DEFAULT_TZ, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function parseISODate(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

function toUTC(iso: string): Date {
  const { y, m, d } = parseISODate(iso);
  return new Date(Date.UTC(y, m - 1, d));
}
function fromUTC(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const dt = toUTC(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return fromUTC(dt);
}

export function diffDays(a: string, b: string): number {
  return Math.round((toUTC(a).getTime() - toUTC(b).getTime()) / 86400000);
}

export function startOfMonth(iso: string): string {
  return iso.slice(0, 8) + "01";
}
export function endOfMonth(iso: string): string {
  const { y, m } = parseISODate(iso);
  return fromUTC(new Date(Date.UTC(y, m, 0)));
}
export function addMonths(iso: string, n: number): string {
  const { y, m, d } = parseISODate(iso);
  const target = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return fromUTC(target);
}
/** Semana de domingo a sábado */
export function startOfWeek(iso: string): string {
  return addDays(iso, -toUTC(iso).getUTCDay());
}
export function weekday(iso: string): number {
  return toUTC(iso).getUTCDay();
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const { y, m, d } = parseISODate(iso);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

export function formatDateTime(ts: string | null | undefined, tz = DEFAULT_TZ): string {
  if (!ts) return "—";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(ts));
}

const MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
export function monthLabel(iso: string): string {
  const { y, m } = parseISODate(iso);
  return `${MONTHS[m - 1]} de ${y}`;
}
export function shortMonth(iso: string): string {
  const { y, m } = parseISODate(iso);
  return `${MONTHS[m - 1].slice(0, 3)}/${String(y).slice(2)}`;
}
export const WEEKDAYS_SHORT = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export type PeriodKey = "hoje" | "semana" | "mes" | "mes_anterior" | "personalizado";
export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "hoje", label: "Hoje" },
  { key: "semana", label: "Esta semana" },
  { key: "mes", label: "Este mês" },
  { key: "mes_anterior", label: "Mês anterior" },
  { key: "personalizado", label: "Personalizado" },
];

export function periodRange(key: PeriodKey, today: string, custom?: { from: string; to: string }): { from: string; to: string } {
  switch (key) {
    case "hoje": return { from: today, to: today };
    case "semana": return { from: startOfWeek(today), to: addDays(startOfWeek(today), 6) };
    case "mes": return { from: startOfMonth(today), to: endOfMonth(today) };
    case "mes_anterior": {
      const prev = addMonths(startOfMonth(today), -1);
      return { from: prev, to: endOfMonth(prev) };
    }
    case "personalizado":
      return custom && custom.from <= custom.to ? custom : { from: startOfMonth(today), to: today };
  }
}

/** Situação do prazo de uma encomenda */
export function dueState(due: string | null, today: string, alertDays: number, done: boolean): "atrasada" | "proxima" | "ok" | "sem_prazo" | "concluida" {
  if (done) return "concluida";
  if (!due) return "sem_prazo";
  const d = diffDays(due, today);
  if (d < 0) return "atrasada";
  if (d <= alertDays) return "proxima";
  return "ok";
}
