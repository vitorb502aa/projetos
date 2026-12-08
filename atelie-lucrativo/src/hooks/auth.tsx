import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, must } from "@/lib/supabase";
import type { Access, Profile } from "@/types/db";

type AuthState = { session: Session | null; ready: boolean };
const AuthCtx = createContext<AuthState>({ session: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, ready: false });
  const qc = useQueryClient();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, ready: true }));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setState({ session, ready: true });
      if (event === "SIGNED_OUT") qc.clear();
      if (event === "SIGNED_IN" || event === "USER_UPDATED") qc.invalidateQueries({ queryKey: ["access"] });
    });
    return () => sub.subscription.unsubscribe();
  }, [qc]);
  return <AuthCtx.Provider value={state}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

export function useAccess() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["access", session?.user.id],
    enabled: !!session,
    staleTime: 60_000,
    queryFn: async () => must(supabase.rpc("my_access")) as Promise<Access>,
  });
}

export function useProfile() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["profile", session?.user.id],
    enabled: !!session,
    staleTime: 60_000,
    queryFn: async () => must(supabase.from("profiles").select("*").eq("id", session!.user.id).single()) as Promise<Profile>,
  });
}

export async function signOut() {
  await supabase.auth.signOut();
}
