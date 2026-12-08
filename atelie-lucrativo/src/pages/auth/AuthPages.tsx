import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MailCheck, LogOut, ShoppingBag } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "@/components/ui";
import { supabase, friendlyError, APP_URL, CHECKOUT_URL, SUPPORT_EMAIL, SUPPORT_WHATSAPP } from "@/lib/supabase";
import { useAccess, useAuth, signOut } from "@/hooks/auth";
import { useToast } from "@/components/feedback";
import { useQueryClient } from "@tanstack/react-query";

const emailSchema = z.string().trim().toLowerCase().email("Digite um e-mail válido.");
const passwordSchema = z.string().min(8, "Use pelo menos 8 caracteres.").max(72, "Use no máximo 72 caracteres.");

export function LoginPage() {
  const { session } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [mode, setMode] = useState<"senha" | "link">("senha");
  const [sent, setSent] = useState(false);
  const schema = z.object({ email: emailSchema, password: mode === "senha" ? z.string().min(1, "Digite sua senha.") : z.string().optional() });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  if (session) return <Navigate to="/" replace />;

  const onSubmit = handleSubmit(async (v) => {
    if (mode === "senha") {
      const { error } = await supabase.auth.signInWithPassword({ email: v.email, password: v.password! });
      if (error) return toast.error(friendlyError(error));
      nav("/", { replace: true });
    } else {
      const { error } = await supabase.auth.signInWithOtp({ email: v.email, options: { shouldCreateUser: false, emailRedirectTo: `${APP_URL}/` } });
      if (error) return toast.error(/signups not allowed|not found/i.test(error.message) ? "Não encontramos uma conta com este e-mail. Crie sua conta primeiro." : friendlyError(error));
      setSent(true);
    }
  });

  if (sent) return (
    <AuthLayout title="Confira seu e-mail" subtitle="Enviamos um link de acesso. Ele vale por alguns minutos e só funciona uma vez.">
      <div className="flex justify-center py-4 text-sage-deep"><MailCheck className="h-14 w-14" /></div>
      <Button variant="secondary" block onClick={() => setSent(false)}>Voltar</Button>
    </AuthLayout>
  );

  return (
    <AuthLayout title="Entrar no seu ateliê" subtitle="Use o mesmo e-mail da sua compra." footer={<>Ainda não criou a conta? <Link className="font-bold text-rose-deep underline" to="/criar-conta">Criar conta</Link></>}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" inputMode="email" {...register("email")} />
        </Field>
        {mode === "senha" && (
          <Field label="Senha" htmlFor="password" error={errors.password?.message}>
            <Input id="password" type="password" autoComplete="current-password" {...register("password")} />
          </Field>
        )}
        <Button type="submit" block size="lg" loading={isSubmitting}>{mode === "senha" ? "Entrar" : "Enviar link de acesso"}</Button>
      </form>
      <div className="mt-4 flex flex-col items-center gap-1 text-[15px]">
        <button type="button" className="min-h-[44px] font-bold text-rose-deep" onClick={() => setMode(mode === "senha" ? "link" : "senha")}>
          {mode === "senha" ? "Entrar com link pelo e-mail, sem senha" : "Entrar com senha"}
        </button>
        <Link to="/recuperar-senha" className="min-h-[44px] py-2.5 font-semibold text-cocoa underline">Esqueci minha senha</Link>
      </div>
    </AuthLayout>
  );
}

export function SignupPage() {
  const { session } = useAuth();
  const toast = useToast();
  const [done, setDone] = useState<string | null>(null);
  const schema = z.object({ name: z.string().trim().min(2, "Digite seu nome.").max(120), email: emailSchema, password: passwordSchema, accept: z.literal(true, { message: "É preciso aceitar para continuar." }) });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  if (session) return <Navigate to="/" replace />;
  const onSubmit = handleSubmit(async (v) => {
    const { error } = await supabase.auth.signUp({ email: v.email, password: v.password, options: { data: { full_name: v.name }, emailRedirectTo: `${APP_URL}/` } });
    if (error) return toast.error(friendlyError(error));
    setDone(v.email);
  });
  if (done) return (
    <AuthLayout title="Confirme seu e-mail" subtitle={<>Enviamos um link para <strong>{done}</strong>. Abra-o para ativar a conta. Se não encontrar, olhe a caixa de spam.</>} footer={<Link className="font-bold text-rose-deep underline" to="/entrar">Ir para Entrar</Link>}>
      <div className="flex justify-center py-4 text-sage-deep"><MailCheck className="h-14 w-14" /></div>
    </AuthLayout>
  );
  return (
    <AuthLayout title="Criar sua conta" subtitle="Use o e-mail informado na compra. O acesso é liberado para esse e-mail." footer={<>Já tem conta? <Link className="font-bold text-rose-deep underline" to="/entrar">Entrar</Link></>}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Seu nome" htmlFor="name" error={errors.name?.message}><Input id="name" autoComplete="name" {...register("name")} /></Field>
        <Field label="E-mail da compra" htmlFor="email" error={errors.email?.message}><Input id="email" type="email" inputMode="email" autoComplete="email" {...register("email")} /></Field>
        <Field label="Crie uma senha" htmlFor="password" hint="Pelo menos 8 caracteres." error={errors.password?.message}><Input id="password" type="password" autoComplete="new-password" {...register("password")} /></Field>
        <label className="flex items-start gap-3 text-[15px]">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-[#9A5C65]" {...register("accept")} />
          <span>Li e aceito os <Link to="/termos" className="font-bold text-rose-deep underline">Termos de uso</Link> e a <Link to="/privacidade" className="font-bold text-rose-deep underline">Política de privacidade</Link>.</span>
        </label>
        {errors.accept && <p className="text-sm font-semibold text-danger">{errors.accept.message}</p>}
        <Button type="submit" block size="lg" loading={isSubmitting}>Criar conta</Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const toast = useToast();
  const [sent, setSent] = useState(false);
  const schema = z.object({ email: emailSchema });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const onSubmit = handleSubmit(async (v) => {
    const { error } = await supabase.auth.resetPasswordForEmail(v.email, { redirectTo: `${APP_URL}/definir-senha` });
    if (error) return toast.error(friendlyError(error));
    setSent(true);
  });
  return (
    <AuthLayout title="Recuperar senha" subtitle={sent ? "Se houver uma conta com este e-mail, você vai receber um link para criar uma nova senha." : "Informe seu e-mail e enviaremos um link para criar uma nova senha."} footer={<Link className="font-bold text-rose-deep underline" to="/entrar">Voltar para Entrar</Link>}>
      {!sent && (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label="E-mail" htmlFor="email" error={errors.email?.message}><Input id="email" type="email" inputMode="email" autoComplete="email" {...register("email")} /></Field>
          <Button type="submit" block size="lg" loading={isSubmitting}>Enviar link</Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Usada pelo link de recuperação e pelo convite enviado após a compra. */
export function SetPasswordPage() {
  const { session, ready } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const schema = z.object({ password: passwordSchema, confirm: z.string() }).refine((v) => v.password === v.confirm, { message: "As senhas não são iguais.", path: ["confirm"] });
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const onSubmit = handleSubmit(async (v) => {
    const { error } = await supabase.auth.updateUser({ password: v.password });
    if (error) return toast.error(friendlyError(error));
    toast.success("Senha salva.");
    nav("/", { replace: true });
  });
  if (ready && !session) return (
    <AuthLayout title="Link inválido ou expirado" subtitle="Peça um novo link para criar sua senha." footer={<Link className="font-bold text-rose-deep underline" to="/recuperar-senha">Pedir novo link</Link>}><span /></AuthLayout>
  );
  return (
    <AuthLayout title="Criar nova senha" subtitle="Escolha uma senha com pelo menos 8 caracteres.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Nova senha" htmlFor="password" error={errors.password?.message}><Input id="password" type="password" autoComplete="new-password" {...register("password")} /></Field>
        <Field label="Repita a senha" htmlFor="confirm" error={errors.confirm?.message}><Input id="confirm" type="password" autoComplete="new-password" {...register("confirm")} /></Field>
        <Button type="submit" block size="lg" loading={isSubmitting} disabled={!session}>Salvar senha</Button>
      </form>
    </AuthLayout>
  );
}

export function NoAccessPage() {
  const { data: access, refetch, isFetching } = useAccess();
  const qc = useQueryClient();
  const toast = useToast();
  if (access?.has_access) return <Navigate to="/" replace />;
  const notConfirmed = access && !access.email_confirmed;
  const revoked = access?.entitlement_status === "revoked";
  return (
    <AuthLayout
      title={notConfirmed ? "Confirme seu e-mail" : revoked ? "Seu acesso foi encerrado" : "Acesso ainda não liberado"}
      subtitle={notConfirmed
        ? <>Abra o link que enviamos para <strong>{access?.email}</strong> para confirmar a conta.</>
        : revoked
          ? <>O acesso do e-mail <strong>{access?.email}</strong> foi encerrado (por exemplo, após reembolso). Se acha que é um engano, fale com o suporte.</>
          : <>Não encontramos uma compra confirmada para <strong>{access?.email}</strong>. A liberação acontece automaticamente alguns minutos após a confirmação do pagamento. Se você comprou com outro e-mail, entre com ele.</>}
    >
      <div className="space-y-3">
        {notConfirmed && (
          <Button variant="secondary" block onClick={async () => {
            const { error } = await supabase.auth.resend({ type: "signup", email: access!.email, options: { emailRedirectTo: `${APP_URL}/` } });
            if (error) toast.error(friendlyError(error)); else toast.success("E-mail de confirmação reenviado.");
          }}>Reenviar e-mail de confirmação</Button>
        )}
        <Button block loading={isFetching} onClick={() => { qc.invalidateQueries({ queryKey: ["access"] }); refetch(); }}>Verificar novamente</Button>
        {CHECKOUT_URL && !notConfirmed && <a href={CHECKOUT_URL} className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-line bg-white font-bold text-cocoa-deep"><ShoppingBag className="h-4 w-4" />Ver página de compra</a>}
        {(SUPPORT_EMAIL || SUPPORT_WHATSAPP) && (
          <p className="text-center text-sm text-muted">Suporte: {SUPPORT_EMAIL && <a className="font-bold underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>}{SUPPORT_EMAIL && SUPPORT_WHATSAPP && " ou "}{SUPPORT_WHATSAPP && <a className="font-bold underline" href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, "")}`}>WhatsApp</a>}</p>
        )}
        <Button variant="ghost" block icon={<LogOut className="h-4 w-4" />} onClick={signOut}>Sair e entrar com outro e-mail</Button>
      </div>
    </AuthLayout>
  );
}
