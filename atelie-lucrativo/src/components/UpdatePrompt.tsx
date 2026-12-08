import { useRegisterSW } from "virtual:pwa-register/react";
import { Button } from "./ui";

/** Avisa quando há versão nova do app (service worker) e deixa a usuária decidir quando atualizar. */
export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh) return null;
  return (
    <div role="status" className="fixed inset-x-3 top-3 z-[70] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-cocoa-deep px-4 py-3 text-white shadow-lift">
      <p className="flex-1 text-sm font-semibold">Há uma versão nova do app.</p>
      <Button size="sm" variant="secondary" onClick={() => setNeedRefresh(false)}>Depois</Button>
      <Button size="sm" onClick={() => updateServiceWorker(true)}>Atualizar</Button>
    </div>
  );
}
