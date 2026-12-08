import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { friendlyError } from "@/lib/supabase";
import { useToast } from "@/components/feedback";
import { useProfile } from "./auth";
import { todayISO, DEFAULT_TZ } from "@/lib/dates";

/** Mutação com mensagens de sucesso/erro e atualização das listas afetadas. */
export function useSave<TArgs, TResult = unknown>(
  fn: (args: TArgs) => Promise<TResult>,
  opts: { invalidate?: QueryKey[]; success?: string | ((r: TResult) => string); onSuccess?: (r: TResult, a: TArgs) => void } = {},
) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, a) => {
      for (const k of opts.invalidate ?? []) qc.invalidateQueries({ queryKey: k });
      const msg = typeof opts.success === "function" ? opts.success(r) : opts.success;
      if (msg) toast.success(msg);
      opts.onSuccess?.(r, a);
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
}

export function useOnline() {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
}

/** Data de hoje no fuso configurado da artesã. */
export function useToday() {
  const { data } = useProfile();
  return todayISO(data?.timezone || DEFAULT_TZ);
}

export { useQuery };
