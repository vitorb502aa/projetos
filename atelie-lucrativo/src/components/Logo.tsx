import { clsx } from "clsx";

/** Símbolo: novelo cujo fio solto termina num pequeno coração. */
export function LogoMark({ className, tone = "rose" }: { className?: string; tone?: "rose" | "light" }) {
  const ball = tone === "rose" ? "#B97880" : "#F5E3E7";
  const wind = tone === "rose" ? "#F5E3E7" : "#B97880";
  const thread = tone === "rose" ? "#9A5C65" : "#F5E3E7";
  return (
    <svg viewBox="0 0 64 64" className={clsx("shrink-0", className)} aria-hidden>
      <circle cx="28" cy="28" r="20" fill={ball} />
      <path d="M11 20c9 2.5 19 11 23 26.5M14 39c3.5-10 13.5-19 28-20M19 11c7.5 5 12 15 11.5 32.5M47 27c-6 3.6-17 6-32 3.6" fill="none" stroke={wind} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M43 42c3.5 3.5 6.5 7 7.4 11" fill="none" stroke={thread} strokeWidth="2.8" strokeLinecap="round" strokeDasharray="0" />
      <path d="M50.6 60c-1.2-1.2-4.8-3.4-4.8-6a2.6 2.6 0 0 1 4.8-1.6 2.6 2.6 0 0 1 4.8 1.6c0 2.6-3.6 4.8-4.8 6z" fill={thread} />
    </svg>
  );
}

export function Logo({ className, size = "md", subtitle }: { className?: string; size?: "sm" | "md" | "lg"; subtitle?: boolean }) {
  const mark = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-16 w-16" }[size];
  const text = { sm: "text-base", md: "text-lg", lg: "text-[28px]" }[size];
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={mark} />
      <span className="leading-tight">
        <span className={clsx("block font-extrabold tracking-tight text-cocoa-deep", text)}>Ateliê <span className="font-light">Lucrativo</span></span>
        {subtitle && <span className="block text-sm text-muted">Seu talento merece ser valorizado.</span>}
      </span>
    </span>
  );
}
