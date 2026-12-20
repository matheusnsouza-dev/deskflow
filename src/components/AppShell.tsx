"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  Ticket as TicketIcon,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import { logoutAction, switchDemoRoleAction } from "@/app/actions/auth";
import { isStaffRole, ROLE_LABELS, type Profile } from "@/types/helpdesk";
import { cn, getInitials } from "@/lib/utils";

interface AppShellProps {
  profile: Profile;
  isDemo: boolean;
  children: ReactNode;
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/tickets", label: "Chamados", icon: TicketIcon },
];

export function AppShell({ profile, isDemo, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchPending, startSwitch] = useTransition();
  const staff = isStaffRole(profile.role);

  const nextDemoRole = staff ? "client" : "agent";

  function handleSwitchRole() {
    startSwitch(async () => {
      await switchDemoRoleAction(nextDemoRole);
    });
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-transform duration-200 lg:static lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-5">
          <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
            <BrandLogo />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <p className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="border-t border-[var(--border)] p-3">
          <div className="flex items-center gap-2.5 rounded-lg bg-[var(--bg)] p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white">
              {getInitials(profile.full_name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[var(--fg)]">
                {profile.full_name}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold",
                    staff
                      ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                      : "bg-slate-500/15 text-slate-700 dark:text-slate-300"
                  )}
                >
                  {staff ? (
                    <ShieldCheck className="h-2.5 w-2.5" />
                  ) : (
                    <User className="h-2.5 w-2.5" />
                  )}
                  {ROLE_LABELS[profile.role]}
                </span>
                <span className="truncate text-[10px] text-[var(--fg-muted)]">
                  {profile.department}
                </span>
              </div>
            </div>
          </div>
          <form action={logoutAction} className="mt-2">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Demo Banner */}
        {isDemo && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-500/20 bg-indigo-500/8 px-4 py-2 text-xs text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-200 sm:px-6">
            <span>
              <strong>Modo Demonstração ativo:</strong> visualizando como{" "}
              <span className="font-semibold underline underline-offset-2">
                {staff ? "Técnico (TI)" : "Cliente"}
              </span>
              {staff
                ? " — você pode editar prioridades, atribuir responsáveis e ver notas internas."
                : " — notas internas e dados de outros clientes ficam bloqueados via RLS no banco."}
            </span>
            <button
              type="button"
              disabled={switchPending}
              onClick={handleSwitchRole}
              className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/30 bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-500/10 disabled:opacity-60 dark:text-indigo-300"
            >
              {switchPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <ArrowLeftRight className="h-3 w-3" />
              )}
              Alternar para {staff ? "Cliente" : "Técnico"}
            </button>
          </div>
        )}

        {/* Topbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
              className="rounded-lg border border-[var(--border)] p-2 text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="text-sm font-medium text-[var(--fg-muted)]">
              {pathname.startsWith("/dashboard")
                ? "Visão Geral & Métricas"
                : pathname === "/tickets"
                  ? "Central de Chamados"
                  : "Detalhes do Chamado"}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
