import type { Ticket } from "@/types/helpdesk";

export type SlaState = "ok" | "warning" | "breached" | "met" | "missed";

export interface SlaInfo {
  state: SlaState;
  label: string;
  badgeClass: string;
  isAtRiskOrBreached: boolean;
}

function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.round(Math.abs(ms) / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function getSlaInfo(
  ticket: Pick<Ticket, "status" | "sla_due_at" | "resolved_at">,
  nowMs: number = Date.now()
): SlaInfo {
  const dueMs = new Date(ticket.sla_due_at).getTime();

  if (ticket.status === "resolved" || ticket.status === "closed") {
    const endMs = ticket.resolved_at
      ? new Date(ticket.resolved_at).getTime()
      : nowMs;
    const met = endMs <= dueMs;
    return met
      ? {
          state: "met",
          label: "SLA cumprido",
          badgeClass:
            "bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:text-emerald-300",
          isAtRiskOrBreached: false,
        }
      : {
          state: "missed",
          label: "SLA atrasado",
          badgeClass:
            "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300",
          isAtRiskOrBreached: false,
        };
  }

  const remainingMs = dueMs - nowMs;
  if (remainingMs < 0) {
    return {
      state: "breached",
      label: `Estourado há ${formatDuration(remainingMs)}`,
      badgeClass:
        "bg-rose-500/15 text-rose-700 border-rose-500/35 dark:text-rose-300 dark:border-rose-400/30",
      isAtRiskOrBreached: true,
    };
  }

  if (remainingMs <= 2 * 60 * 60 * 1000) {
    return {
      state: "warning",
      label: `Vence em ${formatDuration(remainingMs)}`,
      badgeClass:
        "bg-amber-500/15 text-amber-800 border-amber-500/35 dark:text-amber-300 dark:border-amber-400/30",
      isAtRiskOrBreached: true,
    };
  }

  return {
    state: "ok",
    label: `Prazo: ${formatDuration(remainingMs)}`,
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300",
    isAtRiskOrBreached: false,
  };
}
