import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { uploadImage } from "@/services/storage";
import { useToast } from "./feedback";
import { friendlyError } from "@/lib/supabase";
import { Spinner } from "./ui";

/** Escolhe e envia uma imagem pública (logo, capa, foto). */
export function ImagePicker({ value, onChange, folder, label, round, maxSide = 1200, aspect = "square" }: { value: string | null | undefined; onChange: (url: string | null, path?: string) => void; folder: string; label: string; round?: boolean; maxSide?: number; aspect?: "square" | "wide" }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => ref.current?.click()} aria-label={label} className={`relative flex shrink-0 items-center justify-center overflow-hidden border-2 border-dashed border-line bg-sand text-cocoa hover:border-rose ${round ? "rounded-full" : "rounded-2xl"} ${aspect === "wide" ? "h-24 w-40" : "h-24 w-24"}`}>
        {busy ? <Spinner label="Enviando" /> : value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-7 w-7" />}
      </button>
      <div className="space-y-1">
        <button type="button" onClick={() => ref.current?.click()} className="block min-h-[40px] text-sm font-bold text-rose-deep">{value ? "Trocar imagem" : "Escolher imagem"}</button>
        {value && <button type="button" onClick={() => onChange(null)} className="flex min-h-[40px] items-center gap-1 text-sm font-semibold text-danger"><Trash2 className="h-4 w-4" />Remover</button>}
        <p className="text-xs text-muted">JPG, PNG ou WEBP. Reduzimos o tamanho antes de enviar.</p>
      </div>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setBusy(true);
        try {
          const r = await uploadImage(f, "public-media", folder, maxSide);
          onChange(r.url, r.path);
        } catch (err) {
          toast.error(friendlyError(err));
        } finally {
          setBusy(false);
        }
      }} />
    </div>
  );
}
