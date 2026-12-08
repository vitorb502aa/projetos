import { useEffect, useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { uploadImage, removeImage, signedUrl } from "@/services/storage";
import { friendlyError } from "@/lib/supabase";
import { useToast } from "./feedback";
import { Button } from "./ui";

/** Imagens de referência privadas (só a dona da conta vê, por links temporários). */
export function PrivateImages({ paths, onChange, max = 5 }: { paths: string[]; onChange: (p: string[]) => void; max?: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => {
    let alive = true;
    (async () => {
      const missing = paths.filter((p) => !urls[p]);
      if (!missing.length) return;
      const entries = await Promise.all(missing.map(async (p) => [p, (await signedUrl(p)) ?? ""] as const));
      if (alive) setUrls((u) => ({ ...u, ...Object.fromEntries(entries) }));
    })();
    return () => { alive = false; };
  }, [paths, urls]);
  return (
    <div>
      <ul className="flex flex-wrap gap-2">
        {paths.map((p) => (
          <li key={p} className="relative h-24 w-24 overflow-hidden rounded-xl bg-sand">
            {urls[p] && <a href={urls[p]} target="_blank" rel="noopener noreferrer"><img src={urls[p]} alt="Imagem de referência" className="h-full w-full object-cover" /></a>}
            <button type="button" aria-label="Remover imagem" className="absolute right-1 top-1 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 text-danger" onClick={async () => { await removeImage("private-media", p); onChange(paths.filter((x) => x !== p)); }}><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      {paths.length < max && <Button className="mt-2" variant="secondary" size="sm" loading={busy} icon={<ImagePlus className="h-4 w-4" />} onClick={() => ref.current?.click()}>Anexar referência</Button>}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setBusy(true);
        try { const r = await uploadImage(f, "private-media", "referencia", 1400); onChange([...paths, r.path]); }
        catch (err) { toast.error(friendlyError(err)); }
        finally { setBusy(false); }
      }} />
    </div>
  );
}
