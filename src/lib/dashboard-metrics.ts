import {
  CATEGORY_LABELS,
  type Ticket,
} from "@/types/helpdesk";
import type { ChartDatum } from "@/components/dashboard/DashboardCharts";

export function computeDashboardMetrics(tickets: Ticket[]) {
  const nowMs = Date.now();
  const openCount = tickets.filter((t) => t.status === "open").length;
  const inProgressCount = tickets.filter(
    (t) => t.status === "in_progress" || t.status === "waiting_client"
  ).length;
  const closedTickets = tickets.filter(
    (t) => t.status === "resolved" || t.status === "closed"
  );

  let slaMet = 0;
  let slaEvaluated = 0;
  for (const t of tickets) {
    const due = new Date(t.sla_due_at).getTime();
    if (t.status === "resolved" || t.status === "closed") {
      slaEvaluated += 1;
      const end = t.resolved_at ? new Date(t.resolved_at).getTime() : nowMs;
      if (end <= due) slaMet += 1;
    } else if (nowMs > due) {
      slaEvaluated += 1;
    }
  }
  const slaPercent =
    slaEvaluated > 0 ? Math.round((slaMet / slaEvaluated) * 100) : 100;

  const resolutionHours = closedTickets
    .filter((t) => t.resolved_at)
    .map(
      (t) =>
        (new Date(t.resolved_at!).getTime() - new Date(t.created_at).getTime()) /
        (1000 * 60 * 60)
    );
  const avgResolution =
    resolutionHours.length > 0
      ? (
          resolutionHours.reduce((a, b) => a + b, 0) / resolutionHours.length
        ).toFixed(1)
      : "—";

  const statusData: ChartDatum[] = [
    { name: "Aberto", value: openCount, color: "#3b82f6" },
    {
      name: "Em atend.",
      value: tickets.filter((t) => t.status === "in_progress").length,
      color: "#6366f1",
    },
    {
      name: "Aguard.",
      value: tickets.filter((t) => t.status === "waiting_client").length,
      color: "#f59e0b",
    },
    {
      name: "Resolvido",
      value: tickets.filter((t) => t.status === "resolved").length,
      color: "#10b981",
    },
    {
      name: "Encerrado",
      value: tickets.filter((t) => t.status === "closed").length,
      color: "#64748b",
    },
  ];

  const priorityData: ChartDatum[] = [
    {
      name: "Urgente",
      value: tickets.filter((t) => t.priority === "urgent").length,
      color: "#f43f5e",
    },
    {
      name: "Alta",
      value: tickets.filter((t) => t.priority === "high").length,
      color: "#f97316",
    },
    {
      name: "Média",
      value: tickets.filter((t) => t.priority === "medium").length,
      color: "#0ea5e9",
    },
    {
      name: "Baixa",
      value: tickets.filter((t) => t.priority === "low").length,
      color: "#64748b",
    },
  ];

  const categoryColors: Record<string, string> = {
    infraestrutura: "#6366f1",
    software: "#3b82f6",
    acesso: "#8b5cf6",
    hardware: "#0ea5e9",
    rede: "#f43f5e",
    outros: "#64748b",
  };
  const categoryData: ChartDatum[] = Object.entries(CATEGORY_LABELS).map(
    ([key, label]) => ({
      name: label.split(" ")[0],
      value: tickets.filter((t) => t.category === key).length,
      color: categoryColors[key] ?? "#64748b",
    })
  );

  const activeQueue = tickets
    .filter((t) => t.status !== "resolved" && t.status !== "closed")
    .sort(
      (a, b) =>
        new Date(a.sla_due_at).getTime() - new Date(b.sla_due_at).getTime()
    )
    .slice(0, 5);

  return {
    nowMs,
    openCount,
    inProgressCount,
    closedCount: closedTickets.length,
    slaMet,
    slaEvaluated,
    slaPercent,
    avgResolution,
    statusData,
    priorityData,
    categoryData,
    activeQueue,
  };
}
