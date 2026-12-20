import {
  BarChart3,
  Clock3,
  Lock,
  MessageSquareText,
  Paperclip,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AuthCard } from "@/components/auth/AuthCard";

const highlights = [
  {
    icon: MessageSquareText,
    title: "Chat em Tempo Real",
    desc: "Atualizações instantâneas via Supabase Realtime com notas internas restritas aos técnicos.",
  },
  {
    icon: Clock3,
    title: "SLA Automático",
    desc: "Prazos calculados por trigger no banco conforme a prioridade, com alertas visuais de risco.",
  },
  {
    icon: Lock,
    title: "Segurança & RLS",
    desc: "Políticas Row Level Security no PostgreSQL e bloqueio contra escalonamento de privilégio.",
  },
  {
    icon: Paperclip,
    title: "Anexos Privados",
    desc: "Bucket privado com validação de MIME/tamanho (4 MB) e acesso via URLs assinadas temporárias.",
  },
  {
    icon: BarChart3,
    title: "Dashboard Analítico",
    desc: "Métricas em tempo real de cumprimento de SLA, fila crítica, status, prioridade e categorias.",
  },
  {
    icon: ShieldCheck,
    title: "Auditoria & CSV Seguro",
    desc: "Timeline automática de alterações e exportação CSV protegida contra formula injection.",
  },
];

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg)]">
      {/* Background subtle gradients */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-indigo-500/12 blur-3xl dark:bg-indigo-500/15" />
        <div className="absolute -bottom-32 right-1/4 h-[460px] w-[460px] rounded-full bg-blue-500/10 blur-3xl dark:bg-blue-500/12" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <BrandLogo />
        <div className="flex items-center gap-3">
          <a
            href="https://github.com/matheusnsouza-dev/deskflow"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] sm:inline-flex"
          >
            Código no GitHub
          </a>
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 pb-16 pt-6 lg:grid-cols-12 lg:pt-12">
        {/* Left Hero */}
        <section className="lg:col-span-7">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
            Next.js 16 • TypeScript • Supabase • Realtime
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--fg)] sm:text-5xl sm:leading-[1.1]">
            Gestão de chamados de TI com{" "}
            <span className="bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent dark:from-blue-400 dark:to-indigo-400">
              SLA, segurança e tempo real.
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">
            O <strong className="font-semibold text-[var(--fg)]">DeskFlow</strong>{" "}
            centraliza tickets, conversas ao vivo, anexos privados e métricas de
            atendimento em uma interface rápida e minimalista inspirada no
            Linear.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-3.5 backdrop-blur-sm"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold text-[var(--fg)]">
                      {item.title}
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--fg-muted)]">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="flex justify-center lg:col-span-5 lg:justify-end">
          <AuthCard />
        </section>
      </main>
    </div>
  );
}
