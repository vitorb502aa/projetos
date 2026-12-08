import { forwardRef, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { clsx } from "clsx";
import { Loader2, X, Info } from "lucide-react";
import { Link } from "react-router-dom";
import { maskBRLInput, centsToInput } from "@/lib/money";
import type { Tone } from "@/lib/labels";

// Botões -----------------------------------------------------------------
type Variant = "primary" | "secondary" | "ghost" | "danger" | "sage";
const variants: Record<Variant, string> = {
  primary: "bg-rose-deep text-white hover:bg-rose-ink shadow-soft",
  secondary: "bg-white text-cocoa-deep border border-line hover:border-rose hover:text-rose-ink",
  ghost: "text-cocoa hover:bg-blush/60",
  danger: "bg-danger text-white hover:brightness-95",
  sage: "bg-sage-deep text-white hover:brightness-95",
};
export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean; icon?: ReactNode; size?: "md" | "sm" | "lg"; block?: boolean };
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = "primary", loading, icon, size = "md", block, className, children, disabled, type = "button", ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[.98] disabled:opacity-55 disabled:pointer-events-none select-none",
        size === "sm" ? "min-h-[40px] px-3 text-sm" : size === "lg" ? "min-h-[56px] px-6 text-base" : "min-h-[48px] px-4 text-[15px]",
        variants[variant], block && "w-full", className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function LinkButton({ to, variant = "primary", icon, children, className, size = "md" }: { to: string; variant?: Variant; icon?: ReactNode; children: ReactNode; className?: string; size?: "md" | "sm" }) {
  return (
    <Link to={to} className={clsx("inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[.98]", size === "sm" ? "min-h-[40px] px-3 text-sm" : "min-h-[48px] px-4 text-[15px]", variants[variant], className)}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={clsx("inline-flex h-11 w-11 items-center justify-center rounded-xl text-cocoa hover:bg-blush/70 transition", className)} {...rest}>
      {children}
    </button>
  );
}

// Campos -----------------------------------------------------------------
export function Field({ label, hint, error, children, htmlFor, optional, help }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string; optional?: boolean; help?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <label htmlFor={htmlFor} className="text-sm font-bold text-cocoa-deep">
          {label}
          {optional && <span className="ml-1 font-normal text-muted">(opcional)</span>}
        </label>
        {help && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`O que é ${label}?`} className="-my-2 inline-flex h-10 w-10 items-center justify-center rounded-full text-rose-deep hover:bg-blush">
            <Info className="h-4 w-4" />
          </button>
        )}
      </div>
      {help && open && <p className="rounded-xl bg-lavender/70 px-3 py-2 text-sm text-ink animate-fade-in">{help}</p>}
      {children}
      {error ? <p className="text-sm font-semibold text-danger" role="alert">{error}</p> : hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={clsx("field-input", className)} {...rest} />;
});
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, rows = 3, ...rest }, ref) {
  return <textarea ref={ref} rows={rows} className={clsx("field-input", className)} {...rest} />;
});
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return <select ref={ref} className={clsx("field-input appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22><path d=%22M1 1l5 5 5-5%22 stroke=%22%2375574A%22 stroke-width=%222%22 fill=%22none%22/></svg>')] bg-[right_14px_center] bg-no-repeat pr-10", className)} {...rest}>{children}</select>;
});

/** Campo de dinheiro com teclado numérico e máscara brasileira. Valor em centavos. */
export function MoneyInput({ value, onChange, id, placeholder = "0,00", disabled, ...rest }: { value: number | null | undefined; onChange: (cents: number) => void; id?: string; placeholder?: string; disabled?: boolean; "aria-label"?: string; "aria-invalid"?: boolean }) {
  const [text, setText] = useState(centsToInput(value));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      setText(centsToInput(value));
      last.current = value;
    }
  }, [value]);
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted font-semibold">R$</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        className="field-input pl-11 tabular"
        placeholder={placeholder}
        value={text}
        disabled={disabled}
        onChange={(e) => {
          const m = maskBRLInput(e.target.value);
          setText(m.text);
          last.current = m.cents;
          onChange(m.cents);
        }}
        {...rest}
      />
    </div>
  );
}

/** Número decimal com vírgula (horas, quantidades, percentuais). */
export function DecimalInput({ value, onChange, id, suffix, placeholder, max, disabled, ...rest }: { value: number | null | undefined; onChange: (n: number) => void; id?: string; suffix?: string; placeholder?: string; max?: number; disabled?: boolean; "aria-label"?: string }) {
  const fmt = (n: number | null | undefined) => (n === null || n === undefined || Number.isNaN(n) || n === 0 ? "" : String(n).replace(".", ","));
  const [text, setText] = useState(fmt(value));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current) {
      setText(fmt(value));
      last.current = value;
    }
  }, [value]);
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        className={clsx("field-input tabular", suffix && "pr-14")}
        placeholder={placeholder ?? "0"}
        value={text}
        disabled={disabled}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d,\.]/g, "").replace(".", ",");
          const parts = t.split(",");
          const clean = parts.length > 2 ? parts[0] + "," + parts.slice(1).join("") : t;
          setText(clean);
          let n = Number(clean.replace(",", ".")) || 0;
          if (max !== undefined && n > max) n = max;
          last.current = n;
          onChange(n);
        }}
        {...rest}
      />
      {suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">{suffix}</span>}
    </div>
  );
}

export function PhoneInput({ value, onChange, id, placeholder = "(11) 98765-4321" }: { value: string; onChange: (v: string) => void; id?: string; placeholder?: string }) {
  return <Input id={id} type="tel" inputMode="tel" autoComplete="tel" placeholder={placeholder} value={formatPhone(value)} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 13))} />;
}

export function formatPhone(v: string | null | undefined): string {
  const d = (v ?? "").replace(/\D/g, "");
  const local = d.length > 11 && d.startsWith("55") ? d.slice(2) : d;
  if (local.length <= 2) return local;
  if (local.length <= 6) return `(${local.slice(0, 2)}) ${local.slice(2)}`;
  if (local.length <= 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`;
}

export function Toggle({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; id?: string }) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <label htmlFor={fid} className="flex min-h-[48px] cursor-pointer items-center justify-between gap-4 rounded-xl py-1">
      <span>
        <span className="block text-[15px] font-bold text-cocoa-deep">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input id={fid} type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-full bg-line transition peer-checked:bg-sage-deep peer-focus-visible:ring-4 peer-focus-visible:ring-rose/30" />
        <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

// Estrutura --------------------------------------------------------------
export function Card({ children, className, as: As = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" }) {
  return <As className={clsx("card p-4 sm:p-5", className)}>{children}</As>;
}

export function PageHeader({ title, subtitle, actions, back }: { title: string; subtitle?: ReactNode; actions?: ReactNode; back?: string }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {back && <Link to={back} className="mb-1 inline-flex min-h-[32px] items-center text-sm font-bold text-rose-deep hover:underline">‹ Voltar</Link>}
        <h1 className="text-2xl font-extrabold sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

const tones: Record<Tone, string> = {
  neutral: "bg-sand text-cocoa-deep",
  rose: "bg-blush text-rose-ink",
  sage: "bg-sage-mist text-sage-deep",
  "sage-strong": "bg-sage-deep text-white",
  lavender: "bg-lavender text-[#5B4870]",
  sand: "bg-[#EFE2D3] text-cocoa-deep",
  amber: "bg-amber-mist text-amber",
  danger: "bg-danger-mist text-danger",
};
export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={clsx("chip", tones[tone], className)}>{children}</span>;
}

export function Spinner({ label = "Carregando" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-10 text-muted">
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden>
        <circle cx="20" cy="20" r="15" fill="none" stroke="#F5E3E7" strokeWidth="4" />
        <circle cx="20" cy="20" r="15" fill="none" stroke="#B97880" strokeWidth="4" strokeLinecap="round" strokeDasharray="30 70" className="origin-center animate-spin" />
      </svg>
      <span className="text-sm font-semibold">{label}…</span>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-xl bg-sand", className)} />;
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white/60 px-5 py-10 text-center">
      {icon && <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blush text-rose-deep">{icon}</div>}
      <h3 className="text-lg font-extrabold">{title}</h3>
      {children && <div className="mt-1 max-w-md text-[15px] text-muted">{children}</div>}
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-mist px-4 py-4 text-[15px] text-danger">
      <p className="font-bold">Não foi possível carregar.</p>
      <p className="mt-1">{error}</p>
      {onRetry && <Button size="sm" variant="secondary" className="mt-3" onClick={onRetry}>Tentar de novo</Button>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: ReactNode }[]; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-xl bg-sand p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          type="button"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx("inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-bold transition", value === o.value ? "bg-white text-rose-ink shadow-soft" : "text-cocoa hover:text-rose-ink")}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      className={clsx("m-0 mt-auto w-full max-w-none rounded-t-3xl bg-linen p-0 text-ink shadow-lift backdrop:bg-cocoa-deep/40 sm:m-auto sm:rounded-3xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}
    >
      {open && (
        <div className="flex max-h-[88vh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <h2 className="text-lg font-extrabold">{title}</h2>
            <IconButton label="Fechar" onClick={onClose}><X className="h-5 w-5" /></IconButton>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3 safe-bottom">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

export function Stat({ label, value, hint, tone = "neutral" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "neutral" | "sage" | "rose" | "danger" | "amber" }) {
  const color = { neutral: "text-cocoa-deep", sage: "text-sage-deep", rose: "text-rose-ink", danger: "text-danger", amber: "text-amber" }[tone];
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className={clsx("mt-1 text-[22px] font-extrabold leading-tight tabular", color)}>{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function ProgressThread({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} className="relative h-4 w-full">
      <div className="stitch absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-40" />
      <div className="absolute left-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-rose-deep transition-[width] duration-700" style={{ width: `${v}%` }} />
      <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-rose-deep shadow" style={{ left: `${v}%` }} />
    </div>
  );
}
