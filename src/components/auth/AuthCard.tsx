"use client";

import { useActionState, useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  User,
} from "lucide-react";
import {
  demoLoginAction,
  loginAction,
  signupAction,
  type AuthActionState,
} from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const initialState: AuthActionState = {};

export function AuthCard() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginFormAction, loginPending] = useActionState(
    loginAction,
    initialState
  );
  const [signupState, signupFormAction, signupPending] = useActionState(
    signupAction,
    initialState
  );
  const [demoPending, startDemoTransition] = useTransition();
  const [demoRole, setDemoRole] = useState<"client" | "agent" | null>(null);
  const [demoError, setDemoError] = useState<string | null>(null);

  function handleDemo(role: "client" | "agent") {
    setDemoError(null);
    setDemoRole(role);
    startDemoTransition(async () => {
      const res = await demoLoginAction(role);
      if (res?.error) {
        setDemoError(res.error);
        setDemoRole(null);
      }
    });
  }

  const activeState = mode === "login" ? loginState : signupState;

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl shadow-slate-950/5 dark:shadow-black/40 sm:p-8">
      {/* Demo Quick Access */}
      <div className="mb-6 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4 dark:bg-indigo-500/10">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Acesso Demo • 1 Clique
          </span>
          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
            Para recrutadores
          </span>
        </div>
        <p className="mb-3 text-xs leading-relaxed text-[var(--fg-muted)]">
          Teste o sistema imediatamente com chamados realistas, chat em tempo
          real e permissões isoladas por papel.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            disabled={demoPending}
            onClick={() => handleDemo("agent")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-2.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
          >
            {demoPending && demoRole === "agent" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            Entrar como Técnico
          </button>
          <button
            type="button"
            disabled={demoPending}
            onClick={() => handleDemo("client")}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
          >
            {demoPending && demoRole === "client" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <User className="h-3.5 w-3.5" />
            )}
            Entrar como Cliente
          </button>
        </div>
        {demoError && (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {demoError}
          </p>
        )}
      </div>

      {/* Divider */}
      <div className="relative mb-5 flex items-center justify-center">
        <div className="w-full border-t border-[var(--border)]" />
        <span className="absolute bg-[var(--surface)] px-3 text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
          ou use sua conta
        </span>
      </div>

      {/* Mode Switch */}
      <div className="mb-5 grid grid-cols-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-1">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={cn(
            "rounded-md py-1.5 text-xs font-semibold transition",
            mode === "login"
              ? "bg-[var(--surface)] text-[var(--fg)] shadow-sm"
              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
          )}
        >
          Entrar
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={cn(
            "rounded-md py-1.5 text-xs font-semibold transition",
            mode === "signup"
              ? "bg-[var(--surface)] text-[var(--fg)] shadow-sm"
              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
          )}
        >
          Criar conta
        </button>
      </div>

      {/* Feedback messages */}
      {activeState.error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{activeState.error}</span>
        </div>
      )}
      {activeState.message && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{activeState.message}</span>
        </div>
      )}

      {mode === "login" ? (
        <form action={loginFormAction} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-medium text-[var(--fg)]"
            >
              E-mail
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="voce@empresa.com"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-medium text-[var(--fg)]"
            >
              Senha
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={loginPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-sm font-semibold text-[var(--bg)] transition hover:opacity-90 disabled:opacity-60"
          >
            {loginPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Entrar no DeskFlow
          </button>
        </form>
      ) : (
        <form action={signupFormAction} className="space-y-3.5">
          <div>
            <label
              htmlFor="signup-name"
              className="mb-1 block text-xs font-medium text-[var(--fg)]"
            >
              Nome completo
            </label>
            <input
              id="signup-name"
              name="fullName"
              type="text"
              required
              placeholder="Ex.: Ana Paula Silva"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="signup-dept"
              className="mb-1 block text-xs font-medium text-[var(--fg)]"
            >
              Setor / Departamento
            </label>
            <input
              id="signup-dept"
              name="department"
              type="text"
              required
              placeholder="Ex.: Comercial, RH, Operações..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="signup-email"
              className="mb-1 block text-xs font-medium text-[var(--fg)]"
            >
              E-mail
            </label>
            <input
              id="signup-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="voce@empresa.com"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label
              htmlFor="signup-password"
              className="mb-1 block text-xs font-medium text-[var(--fg)]"
            >
              Senha (mín. 8 caracteres)
            </label>
            <input
              id="signup-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Crie uma senha forte"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            disabled={signupPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--fg)] px-4 py-2.5 text-sm font-semibold text-[var(--bg)] transition hover:opacity-90 disabled:opacity-60"
          >
            {signupPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Criar conta de cliente
          </button>
        </form>
      )}
    </div>
  );
}
