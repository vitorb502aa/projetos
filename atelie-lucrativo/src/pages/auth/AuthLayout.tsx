import type { ReactNode } from "react";
import { LogoMark } from "@/components/Logo";

export function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-screen bg-linen lg:grid lg:grid-cols-[minmax(0,1fr)_1.1fr]">
      <div className="relative hidden overflow-hidden bg-blush lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="flex items-center gap-3">
          <LogoMark className="h-14 w-14" />
          <p className="text-2xl font-extrabold text-cocoa-deep">Ateliê <span className="font-light">Lucrativo</span></p>
        </div>
        <svg viewBox="0 0 400 220" className="w-full max-w-md text-rose" aria-hidden>
          <path d="M10 180 C 90 60, 160 200, 230 110 S 360 40, 390 120" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="9 9" strokeLinecap="round" />
          <circle cx="390" cy="120" r="9" fill="#9A5C65" />
        </svg>
        <div>
          <p className="max-w-sm text-[34px] font-extrabold leading-tight text-cocoa-deep">Seu talento merece ser valorizado.</p>
          <p className="mt-3 max-w-sm text-[17px] text-cocoa">Preço certo, encomendas em ordem e um catálogo bonito para mostrar o que você cria.</p>
        </div>
      </div>
      <div className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark className="h-12 w-12" />
            <div>
              <p className="text-xl font-extrabold text-cocoa-deep">Ateliê <span className="font-light">Lucrativo</span></p>
              <p className="text-sm text-muted">Seu talento merece ser valorizado.</p>
            </div>
          </div>
          <h1 className="text-[26px] font-extrabold">{title}</h1>
          {subtitle && <p className="mt-1.5 text-[15px] text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-center text-[15px] text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
