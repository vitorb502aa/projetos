import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { clsx } from "clsx";
import { addDays, addMonths, endOfMonth, monthLabel, startOfMonth, startOfWeek, WEEKDAYS_SHORT } from "@/lib/dates";
import { IconButton } from "./ui";

export type CalEvent = { id: string; date: string; label: string; tone: "rose" | "sage" | "danger" | "lavender" | "amber" | "neutral"; href?: string; onClick?: () => void };
const toneCls: Record<CalEvent["tone"], string> = {
  rose: "bg-blush text-rose-ink", sage: "bg-sage-mist text-sage-deep", danger: "bg-danger-mist text-danger",
  lavender: "bg-lavender text-[#5B4870]", amber: "bg-amber-mist text-amber", neutral: "bg-sand text-cocoa-deep",
};

export function MonthCalendar({ today, events, mode = "mes", renderEvent, onDayClick }: { today: string; events: CalEvent[]; mode?: "mes" | "semana"; renderEvent?: (e: CalEvent) => ReactNode; onDayClick?: (d: string) => void }) {
  const [cursor, setCursor] = useState(today);
  const start = mode === "mes" ? startOfWeek(startOfMonth(cursor)) : startOfWeek(cursor);
  const end = mode === "mes" ? addDays(startOfWeek(endOfMonth(cursor)), 6) : addDays(start, 6);
  const days: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  const byDay = new Map<string, CalEvent[]>();
  for (const e of events) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const month = cursor.slice(0, 7);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <IconButton label={mode === "mes" ? "Mês anterior" : "Semana anterior"} onClick={() => setCursor(mode === "mes" ? addMonths(cursor, -1) : addDays(cursor, -7))}><ChevronLeft className="h-5 w-5" /></IconButton>
        <button className="min-h-[44px] px-2 text-[17px] font-extrabold capitalize text-cocoa-deep" onClick={() => setCursor(today)}>{mode === "mes" ? monthLabel(cursor) : `Semana de ${start.slice(8)}/${start.slice(5, 7)}`}</button>
        <IconButton label={mode === "mes" ? "Próximo mês" : "Próxima semana"} onClick={() => setCursor(mode === "mes" ? addMonths(cursor, 1) : addDays(cursor, 7))}><ChevronRight className="h-5 w-5" /></IconButton>
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        {WEEKDAYS_SHORT.map((w) => <div key={w} className="bg-sand py-1.5 text-center text-xs font-bold text-muted">{w}</div>)}
        {days.map((d) => {
          const evs = byDay.get(d) ?? [];
          return (
            <div key={d} onClick={() => onDayClick?.(d)} className={clsx("min-h-[74px] bg-white p-1 sm:min-h-[96px]", d.slice(0, 7) !== month && mode === "mes" && "bg-linen text-muted", onDayClick && "cursor-pointer hover:bg-blush/30")}>
              <p className={clsx("mb-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-bold", d === today ? "bg-rose-deep text-white" : "text-cocoa")}>{Number(d.slice(8))}</p>
              <ul className="space-y-0.5">
                {evs.slice(0, mode === "semana" ? 20 : 3).map((e) => (
                  <li key={e.id}>{renderEvent ? renderEvent(e) : e.href ? (
                    <a href={e.href} onClick={(ev) => { ev.stopPropagation(); }} className={clsx("block truncate rounded px-1 py-0.5 text-[11px] font-bold", toneCls[e.tone])}>{e.label}</a>
                  ) : (
                    <button type="button" onClick={(ev) => { ev.stopPropagation(); e.onClick?.(); }} className={clsx("block w-full truncate rounded px-1 py-0.5 text-left text-[11px] font-bold", toneCls[e.tone])}>{e.label}</button>
                  )}</li>
                ))}
                {evs.length > 3 && mode === "mes" && <li className="px-1 text-[11px] font-bold text-muted">+{evs.length - 3}</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
