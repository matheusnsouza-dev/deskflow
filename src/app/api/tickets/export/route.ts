import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeCsvCell } from "@/lib/security/validators";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/types/helpdesk";
import { getSlaInfo } from "@/lib/sla";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const status = sp.get("status");
  const priority = sp.get("priority");
  const category = sp.get("category");
  const q = sp.get("q")?.trim();

  let query = supabase
    .from("tickets")
    .select(
      "protocol, title, category, priority, status, sla_due_at, resolved_at, created_at, requester:profiles!tickets_requester_id_fkey(full_name), assignee:profiles!tickets_assignee_id_fkey(full_name)"
    )
    .order("created_at", { ascending: false });

  if (status && status in STATUS_LABELS) {
    query = query.eq("status", status);
  }
  if (priority && priority in PRIORITY_LABELS) {
    query = query.eq("priority", priority);
  }
  if (category && category in CATEGORY_LABELS) {
    query = query.eq("category", category);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Erro ao gerar relatório CSV." },
      { status: 500 }
    );
  }

  const rows = (data ?? []).filter((t) => {
    if (!q) return true;
    const hay = `${t.protocol} ${t.title}`.toLowerCase();
    return hay.includes(q.toLowerCase());
  });

  const headers = [
    "Protocolo",
    "Título",
    "Categoria",
    "Prioridade",
    "Status",
    "SLA",
    "Solicitante",
    "Responsável",
    "Criado em",
    "Vencimento SLA",
  ];

  const csvLines = [
    headers.map((h) => sanitizeCsvCell(h)).join(";"),
    ...rows.map((t) => {
      const sla = getSlaInfo({
        status: t.status as TicketStatus,
        sla_due_at: t.sla_due_at,
        resolved_at: t.resolved_at,
      });
      const req = Array.isArray(t.requester) ? t.requester[0] : t.requester;
      const asg = Array.isArray(t.assignee) ? t.assignee[0] : t.assignee;
      return [
        t.protocol,
        t.title,
        CATEGORY_LABELS[t.category as TicketCategory] ?? t.category,
        PRIORITY_LABELS[t.priority as TicketPriority] ?? t.priority,
        STATUS_LABELS[t.status as TicketStatus] ?? t.status,
        sla.label,
        req?.full_name ?? "—",
        asg?.full_name ?? "Não atribuído",
        new Date(t.created_at).toLocaleString("pt-BR"),
        new Date(t.sla_due_at).toLocaleString("pt-BR"),
      ]
        .map((val) => sanitizeCsvCell(val))
        .join(";");
    }),
  ];

  // UTF-8 BOM ensures Excel opens PT-BR accents cleanly
  const csvBody = "\uFEFF" + csvLines.join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="deskflow-chamados-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
