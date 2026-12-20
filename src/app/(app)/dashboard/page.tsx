import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Inbox,
  Timer,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { computeDashboardMetrics } from "@/lib/dashboard-metrics";
import { getSlaInfo } from "@/lib/sla";
import {
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  STATUS_COLORS,
  STATUS_LABELS,
  type Ticket,
} from "@/types/helpdesk";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { cn, formatRelativeTime } from "@/lib/utils";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("tickets")
    .select(
      "id, protocol, title, category, priority, status, requester_id, assignee_id, sla_due_at, resolved_at, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  const tickets = (data ?? []) as Ticket[];
  const {
    nowMs,
    openCount,
    inProgressCount,
    closedCount,
    slaMet,
    slaEvaluated,
    slaPercent,
    avgResolution,
    statusData,
    priorityData,
    categoryData,
    activeQueue,
  } = computeDashboardMetrics(tickets);

  const kpis = [
    {
      label: "Chamados Abertos",
      value: openCount,
      sub: `de ${tickets.length} totais`,
      icon: Inbox,
      tone: "text-blue-600 bg-blue-500/10 dark:text-blue-400",
    },
    {
      label: "Em Atendimento",
      value: inProgressCount,
      sub: "ativos ou aguardando",
      icon: Clock3,
      tone: "text-indigo-600 bg-indigo-500/10 dark:text-indigo-400",
    },
    {
      label: "Cumprimento de SLA",
      value: `${slaPercent}%`,
      sub: `${slaMet}/${slaEvaluated} dentro do prazo`,
      icon: CheckCircle2,
      tone:
        slaPercent >= 80
          ? "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400"
          : "text-amber-600 bg-amber-500/10 dark:text-amber-400",
    },
    {
      label: "Tempo Médio Resolução",
      value: avgResolution === "—" ? "—" : `${avgResolution}h`,
      sub: `${closedCount} finalizados`,
      icon: Timer,
      tone: "text-sky-600 bg-sky-500/10 dark:text-sky-400",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            Dashboard de Suporte
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            Acompanhe indicadores de atendimento, prazos de SLA e fila crítica
            em tempo real.
          </p>
        </div>
        <Link
          href="/tickets"
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-blue-500 hover:to-indigo-500"
        >
          Ver todos os chamados
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-indigo-500/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--fg-muted)]">
                  {kpi.label}
                </span>
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg",
                    kpi.tone
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-[var(--fg)]">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">{kpi.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Charts */}
      <DashboardCharts
        statusData={statusData}
        priorityData={priorityData}
        categoryData={categoryData}
      />

      {/* SLA At-risk Queue */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-[var(--fg)]">
              Fila prioritária por vencimento de SLA
            </h2>
          </div>
          <Link
            href="/tickets"
            className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Gerenciar fila
          </Link>
        </div>
        {activeQueue.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-[var(--fg-muted)]">
            Nenhum chamado ativo na fila no momento.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
                  <th className="px-5 py-3">Protocolo</th>
                  <th className="px-5 py-3">Título</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Prioridade</th>
                  <th className="px-5 py-3">SLA</th>
                  <th className="px-5 py-3 text-right">Criado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {activeQueue.map((ticket) => {
                  const sla = getSlaInfo(ticket, nowMs);
                  return (
                    <tr
                      key={ticket.id}
                      className="transition hover:bg-[var(--surface-hover)]"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        <Link href={`/tickets/${ticket.id}`}>
                          {ticket.protocol}
                        </Link>
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 font-medium text-[var(--fg)]">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          {ticket.title}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            STATUS_COLORS[ticket.status]
                          )}
                        >
                          {STATUS_LABELS[ticket.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            PRIORITY_COLORS[ticket.priority]
                          )}
                        >
                          {PRIORITY_LABELS[ticket.priority]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            sla.badgeClass
                          )}
                        >
                          {sla.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-[var(--fg-muted)]">
                        {formatRelativeTime(ticket.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
