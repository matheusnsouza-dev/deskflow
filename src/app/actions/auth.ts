"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDemoCredentials } from "@/lib/supabase/env";
import { loginSchema, signupSchema } from "@/lib/security/validators";
import { checkRateLimit } from "@/lib/security/rate-limit";

export interface AuthActionState {
  error?: string;
  message?: string;
}

async function getClientKey(prefix: string): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${prefix}:${forwarded}`;
}

export async function loginAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const key = await getClientKey("login");
  const limit = checkRateLimit(key, 15, 60 * 1000);
  if (!limit.allowed) {
    return {
      error: `Muitas tentativas. Aguarde ${limit.retryAfterSec}s para tentar novamente.`,
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "E-mail ou senha incorretos." };
  }

  redirect("/dashboard");
}

export async function signupAction(
  _prev: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const key = await getClientKey("signup");
  const limit = checkRateLimit(key, 8, 5 * 60 * 1000);
  if (!limit.allowed) {
    return {
      error: `Limite de cadastros atingido. Tente novamente em ${limit.retryAfterSec}s.`,
    };
  }

  const parsed = signupSchema.safeParse({
    fullName: formData.get("fullName"),
    department: formData.get("department"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const supabase = await createClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${siteUrl}/dashboard`,
      data: {
        full_name: parsed.data.fullName,
        department: parsed.data.department,
      },
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      return { error: "Este e-mail já está cadastrado. Faça login." };
    }
    return { error: "Não foi possível criar sua conta agora. Tente novamente." };
  }

  if (data.session) {
    redirect("/dashboard");
  }

  return {
    message:
      "Conta criada! Verifique seu e-mail para confirmar o acesso antes de entrar.",
  };
}

export async function demoLoginAction(
  role: "client" | "agent"
): Promise<{ error?: string }> {
  const key = await getClientKey("demo");
  const limit = checkRateLimit(key, 20, 60 * 1000);
  if (!limit.allowed) {
    return {
      error: `Muitas tentativas de acesso demo. Aguarde ${limit.retryAfterSec}s.`,
    };
  }

  const creds = getDemoCredentials(role);
  if (!creds.email || !creds.password) {
    return { error: "Credenciais de demonstração não configuradas." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: creds.email,
    password: creds.password,
  });

  if (error) {
    return { error: "Falha ao iniciar sessão de demonstração." };
  }

  redirect("/dashboard");
}

export async function switchDemoRoleAction(
  targetRole: "client" | "agent"
): Promise<void> {
  const creds = getDemoCredentials(targetRole);
  if (!creds.email || !creds.password) {
    redirect("/");
  }
  const supabase = await createClient();
  await supabase.auth.signOut();
  await supabase.auth.signInWithPassword({
    email: creds.email,
    password: creds.password,
  });
  redirect("/tickets");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
