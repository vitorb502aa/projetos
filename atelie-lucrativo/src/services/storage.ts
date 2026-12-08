import { supabase } from "@/lib/supabase";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // arquivo original aceito antes da compressão
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

/** Reduz a imagem no próprio aparelho (economiza armazenamento e dados). */
export async function compressImage(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Envie uma imagem JPG, PNG ou WEBP.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("A imagem é muito grande (máximo 8 MB).");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não foi possível ler esta imagem. Tente uma foto JPG ou PNG.");
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  if (blob && blob.size > 0) return blob;
  return await new Promise<Blob>((r, j) => canvas.toBlob((b) => (b ? r(b) : j(new Error("Falha ao processar a imagem."))), "image/jpeg", quality));
}

async function userId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sua sessão expirou. Entre novamente.");
  return data.user.id;
}

/** Envia para public-media (catálogo, logo) ou private-media (referências de encomenda). */
export async function uploadImage(file: File, bucket: "public-media" | "private-media", folder: string, maxSide = 1600) {
  const blob = await compressImage(file, maxSide);
  const uid = await userId();
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${uid}/${folder}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: blob.type, upsert: false, cacheControl: "31536000" });
  if (error) throw error;
  const url = bucket === "public-media" ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : "";
  return { path, url };
}

export async function removeImage(bucket: "public-media" | "private-media", path: string) {
  await supabase.storage.from(bucket).remove([path]);
}

export async function signedUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from("private-media").createSignedUrl(path, 3600);
  return data?.signedUrl ?? null;
}

/** Caminho do arquivo a partir da URL pública (para apagar o anterior). */
export function pathFromPublicUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/\/public-media\/(.+)$/);
  return m ? decodeURIComponent(m[1]) : null;
}
