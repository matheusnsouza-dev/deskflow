"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  Filter,
  Plus,
  Search,
  Ticket as TicketIcon,
} from "lucide-react";
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  isStaffRole,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  type Profile,
  type Ticket,
} from "@/types/helpdesk";
import { getSlaInfo } from "@/lib/sla";
import { cn, formatRelativeTime } from "@/lib/utils";
import { NewTicketModal } from "./NewTicketModal";

interface TicketsListClientProps {
  initialTickets: Ticket[];
  currentProfile: Profile;
}

export function TicketsListClient({
  initialTickets,
  currentProfile,
}: TicketsListClientProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState<"all" | "mine">("all");
  const [modalOpen, setModalOpen] = useState(false);

  const staff = isStaffRole(currentProfile.role);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialTickets.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter)
        return false;
      if (categoryFilter !== "all" && t.category !== categoryFilter)
        return false;
      if (scopeFilter === "mine" && staff && t.assignee_id !== currentProfile.id)
        return false;
      if (q) {
        const hay = `${t.protocol} ${t.title} ${t.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    initialTickets,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    scopeFilter,
    staff,
    currentProfile.id,
  ]);

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (search.trim()) params.set("q", search.trim());
    const qs = params.toString();
    return qs ? `/api/tickets/export?${qs}` : "/api/tickets/export";
  }, [statusFilter, priorityFilter, categoryFilter, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
            Central de Chamados
          </h1>
          <p className="mt-1 text-sm text-[var(--fg-muted)]">
            {filtered.length}{" "}
            {filtered.length === 1 ? "chamado encontrado" : "chamados encontrados"}
            {staff ? " na fila geral de suporte." : " vinculados à sua conta."}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--fg)] transition hover:bg-[var(--surface-hover)]"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </a>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-blue-500 hover:to-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo Chamado
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por protocolo (ex.: DF-1001), título ou descrição..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] py-2 pl-9 pr-3 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="hidden h-3.5 w-3.5 text-[var(--fg-muted)] sm:block" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Todos os status</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Todas prioridades</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">Todas categorias</option>
            {CATEGORY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          {staff && (
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as "all" | "mine")}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">Toda a equipe</option>
              <option value="mine">Atribuídos a mim</option>
            </select>
          )}
        </div>
      </div>

      {/* Tickets Table */}
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <TicketIcon className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--fg)]">
              Nenhum chamado encontrado
            </p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Ajuste os filtros ou abra um novo chamado agora mesmo.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg)]/60 text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
                  <th className="px-4 py-3">Protocolo</th>
                  <th className="px-4 py-3">Chamado</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Prioridade</th>
                  <th className="px-4 py-3">SLA</th>
                  <th className="px-4 py-3">Responsável</th>
                  <th className="px-4 py-3 text-right">Atualizado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((ticket) => {
                  const sla = getSlaInfo(ticket);
                  return (
                    <tr
                      key={ticket.id}
                      className="group transition hover:bg-[var(--surface-hover)]"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400"
                        >
                          {ticket.protocol}
                        </Link>
                      </td>
                      <td className="max-w-sm px-4 py-3.5">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="block truncate font-semibold text-[var(--fg)] group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                        >
                          {ticket.title}
                        </Link>
                        <span className="mt-0.5 block text-[11px] text-[var(--fg-muted)]">
                          {CATEGORY_LABELS[ticket.category]}
                          {ticket.requester?.full_name
                            ? ` • ${ticket.requester.full_name}`
                            : ""}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            STATUS_COLORS[ticket.status]
                          )}
                        >
                          {STATUS_LABELS[ticket.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            PRIORITY_COLORS[ticket.priority]
                          )}
                        >
                          {PRIORITY_LABELS[ticket.priority]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                            sla.badgeClass
                          )}
                        >
                          {sla.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[var(--fg-muted)]">
                        {ticket.assignee?.full_name ? (
                          <span className="text-[var(--fg)]">
                            {ticket.assignee.full_name.replace(/\(.*?\)/g, "").trim()}
                          </span>
                        ) : (
                          <span className="italic opacity-75">Não atribuído</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right text-[var(--fg-muted)]">
                        {formatRelativeTime(ticket.updated_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <NewTicketModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
