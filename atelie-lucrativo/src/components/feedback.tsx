import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Button, Modal } from "./ui";

type ToastMsg = { id: number; text: string; kind: "success" | "error" };
const ToastCtx = createContext<{ success: (t: string) => void; error: (t: string) => void }>({ success: () => {}, error: () => {} });
type ConfirmOpts = { title: string; message: ReactNode; confirmLabel?: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const idRef = useRef(0);
  const push = useCallback((text: string, kind: ToastMsg["kind"]) => {
    const id = ++idRef.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
  }, []);
  const toast = { success: (t: string) => push(t, "success"), error: (t: string) => push(t, "error") };

  const [confirm, setConfirm] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirm({ ...o, resolve })), []);
  const close = (v: boolean) => { confirm?.resolve(v); setConfirm(null); };

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={ask}>
        {children}
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
          {toasts.map((t) => (
            <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={`pointer-events-auto flex max-w-md items-start gap-2 rounded-2xl px-4 py-3 text-[15px] font-semibold shadow-lift animate-fade-in ${t.kind === "success" ? "bg-sage-deep text-white" : "bg-danger text-white"}`}>
              {t.kind === "success" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />}
              <span>{t.text}</span>
            </div>
          ))}
        </div>
        <Modal
          open={!!confirm}
          onClose={() => close(false)}
          title={confirm?.title ?? ""}
          footer={<>
            <Button variant="secondary" onClick={() => close(false)}>Voltar</Button>
            <Button variant={confirm?.danger ? "danger" : "primary"} onClick={() => close(true)}>{confirm?.confirmLabel ?? "Confirmar"}</Button>
          </>}
        >
          <div className="text-[15px] text-ink">{confirm?.message}</div>
        </Modal>
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);
