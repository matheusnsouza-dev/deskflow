"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock3,
  Download,
  FileText,
  History,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  getAttachmentSignedUrlAction,
  sendMessageAction,
  updateTicketAction,
  uploadAttachmentAction,
} from "@/app/actions/tickets";
import {
  CATEGORY_LABELS,
  isStaffRole,
  PRIORITY_COLORS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_OPTIONS,
  type Profile,
  type Ticket,
  type TicketActivity,
  type TicketAttachment,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
} from "@/types/helpdesk";
import { getSlaInfo } from "@/lib/sla";
import {
  cn,
  formatBytes,
  formatDateTime,
  formatRelativeTime,
  getInitials,
} from "@/lib/utils";

interface TicketDetailClientProps {
  initialTicket: Ticket;
  initialMessages: TicketMessage[];
  initialAttachments: TicketAttachment[];
  initialActivity: TicketActivity[];
  staffProfiles: Pick<Profile, "id" | "full_name" | "department" | "role">[];
  currentProfile: Profile;
}

function describeActivity(act: TicketActivity): string {
  const details = act.details ?? {};
  switch (act.action) {
    case "created":
      return "abriu este chamado";
    case "status_changed": {
      const from = STATUS_LABELS[(details.from as TicketStatus) ?? "open"] ?? details.from;
      const to = STATUS_LABELS[(details.to as TicketStatus) ?? "open"] ?? details.to;
      return `alterou o status de ${String(from)} para ${String(to)}`;
    }
    case "priority_changed": {
      const from =
        PRIORITY_LABELS[(details.from as TicketPriority) ?? "medium"] ?? details.from;
      const to =
        PRIORITY_LABELS[(details.to as TicketPriority) ?? "medium"] ?? details.to;
      return `alterou a prioridade de ${String(from)} para ${String(to)}`;
    }
    case "assignee_changed":
      return details.to ? "atribuiu um responsável" : "removeu o responsável";
    default:
      return act.action;
  }
}

export function TicketDetailClient({
  initialTicket,
  initialMessages,
  initialAttachments,
  initialActivity,
  staffProfiles,
  currentProfile,
}: TicketDetailClientProps) {
  const [ticket, setTicket] = useState<Ticket>(initialTicket);
  const [messages, setMessages] = useState<TicketMessage[]>(initialMessages);
  const [attachments, setAttachments] =
    useState<TicketAttachment[]>(initialAttachments);
  const [activity] = useState<TicketActivity[]>(initialActivity);
  const [messageBody, setMessageBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sendPending, startSend] = useTransition();
  const [updatePending, startUpdate] = useTransition();
  const [uploadPending, startUpload] = useTransition();
  const [realtimeLive, setRealtimeLive] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const staff = isStaffRole(currentProfile.role);
  const sla = getSlaInfo(ticket);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`ticket-room-${ticket.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "ticket_messages",
          filter: `ticket_id=eq.${ticket.id}`,
        },
        async (payload: { new: { id: string } }) => {
          const newId = payload.new.id;
          const { data: fullMsg } = await supabase
            .from("ticket_messages")
            .select(
              "id, ticket_id, author_id, body, is_internal, created_at, author:profiles!ticket_messages_author_id_fkey(id, full_name, role, department)"
            )
            .eq("id", newId)
            .single();

          if (!fullMsg) return;
          // Extra safety: client never displays internal notes even if somehow received
          if (!staff && fullMsg.is_internal) return;

          setMessages((prev) => {
            if (prev.some((m) => m.id === fullMsg.id)) return prev;
            const authorObj = Array.isArray(fullMsg.author)
              ? fullMsg.author[0]
              : fullMsg.author;
            return [
              ...prev,
              {
                ...(fullMsg as unknown as TicketMessage),
                author: authorObj ?? null,
              },
            ];
          });
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "tickets",
          filter: `id=eq.${ticket.id}`,
        },
        (payload: { new: Partial<Ticket> }) => {
          setTicket((prev) => ({
            ...prev,
            status: (payload.new.status as TicketStatus) ?? prev.status,
            priority: (payload.new.priority as TicketPriority) ?? prev.priority,
            assignee_id:
              payload.new.assignee_id !== undefined
                ? payload.new.assignee_id
                : prev.assignee_id,
            resolved_at:
              payload.new.resolved_at !== undefined
                ? payload.new.resolved_at
                : prev.resolved_at,
            updated_at: payload.new.updated_at ?? prev.updated_at,
          }));
        }
      )
      .subscribe((status: string) => {
        setRealtimeLive(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [ticket.id, staff]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = messageBody.trim();
    if (!trimmed) return;
    setFeedback(null);

    startSend(async () => {
      const res = await sendMessageAction({
        ticketId: ticket.id,
        body: trimmed,
        isInternal: staff ? isInternal : false,
      });

      if (!res.success || !res.data) {
        setFeedback(res.error ?? "Erro ao enviar mensagem.");
        return;
      }

      setMessageBody("");
      // Optimistically ensure the message appears immediately while deduplicating Realtime event
      const msgId = res.data.id;
      setMessages((prev) => {
        if (prev.some((m) => m.id === msgId)) return prev;
        return [
          ...prev,
          {
            id: msgId,
            ticket_id: ticket.id,
            author_id: currentProfile.id,
            body: trimmed,
            is_internal: staff ? isInternal : false,
            created_at: new Date().toISOString(),
            author: {
              id: currentProfile.id,
              full_name: currentProfile.full_name,
              role: currentProfile.role,
              department: currentProfile.department,
            },
          },
        ];
      });
    });
  }

  function handleUpdateField(updates: {
    status?: TicketStatus;
    priority?: TicketPriority;
    assigneeId?: string | null;
  }) {
    setFeedback(null);
    startUpdate(async () => {
      const res = await updateTicketAction({
        ticketId: ticket.id,
        ...updates,
      });
      if (!res.success) {
        setFeedback(res.error ?? "Falha ao atualizar chamado.");
        return;
      }
      setTicket((prev) => ({
        ...prev,
        status: updates.status ?? prev.status,
        priority: updates.priority ?? prev.priority,
        assignee_id:
          updates.assigneeId !== undefined
            ? updates.assigneeId
            : prev.assignee_id,
        updated_at: new Date().toISOString(),
      }));
    });
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    const fd = new FormData();
    fd.set("file", file);

    startUpload(async () => {
      const res = await uploadAttachmentAction(ticket.id, fd);
      if (!res.success || !res.data) {
        setFeedback(res.error ?? "Falha no upload.");
        return;
      }
      setAttachments((prev) => [
        ...prev,
        {
          ...res.data!,
          ticket_id: ticket.id,
          message_id: null,
          uploader_id: currentProfile.id,
          uploader: {
            id: currentProfile.id,
            full_name: currentProfile.full_name,
            role: currentProfile.role,
          },
        },
      ]);
      e.target.value = "";
    });
  }

  async function handleDownload(attachmentId: string) {
    setFeedback(null);
    const res = await getAttachmentSignedUrlAction(attachmentId);
    if (!res.success || !res.data) {
      setFeedback(res.error ?? "Não foi possível abrir o anexo.");
      return;
    }
    window.open(res.data.url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb + Header */}
      <div>
        <Link
          href="/tickets"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] transition hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para chamados
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                {ticket.protocol}
              </span>
              <span
                className={cn(
                  "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  STATUS_COLORS[ticket.status]
                )}
              >
                {STATUS_LABELS[ticket.status]}
              </span>
              <span
                className={cn(
                  "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  PRIORITY_COLORS[ticket.priority]
                )}
              >
                {PRIORITY_LABELS[ticket.priority]}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                  sla.badgeClass
                )}
              >
                <Clock3 className="h-3 w-3" />
                {sla.label}
              </span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--fg)] sm:text-2xl">
              {ticket.title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
                realtimeLive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  realtimeLive ? "animate-pulse bg-emerald-500" : "bg-slate-400"
                )}
              />
              {realtimeLive ? "Realtime ativo" : "Conectando..."}
            </span>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
          {feedback}
        </div>
      )}

      {/* Main 2-column Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Description + Realtime Chat */}
        <div className="space-y-5 lg:col-span-8">
          {/* Description Card */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="mb-3 flex items-center justify-between text-xs text-[var(--fg-muted)]">
              <span className="font-semibold text-[var(--fg)]">
                Descrição inicial
              </span>
              <span>Aberto em {formatDateTime(ticket.created_at)}</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--fg)]">
              {ticket.description}
            </p>
          </section>

          {/* Chat Thread */}
          <section className="flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-indigo-500" />
                <h2 className="text-sm font-semibold text-[var(--fg)]">
                  Conversa & Atualizações ({messages.length})
                </h2>
              </div>
              {staff && (
                <span className="text-[11px] text-[var(--fg-muted)]">
                  Notas amarelas são invisíveis para o cliente
                </span>
              )}
            </div>

            <div className="max-h-[460px] space-y-3 overflow-y-auto p-5">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--fg-muted)]">
                  Nenhuma mensagem ainda. Envie a primeira atualização abaixo!
                </p>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.author_id === currentProfile.id;
                  const authorIsStaff = isStaffRole(msg.author?.role);
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "rounded-xl border p-3.5 text-sm transition",
                        msg.is_internal
                          ? "border-amber-500/35 bg-amber-500/10 dark:bg-amber-500/10"
                          : isMine
                            ? "border-indigo-500/25 bg-indigo-500/8 dark:bg-indigo-500/10"
                            : "border-[var(--border)] bg-[var(--bg)]"
                      )}
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div
                            className={cn(
                              "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white",
                              msg.is_internal
                                ? "bg-amber-600"
                                : authorIsStaff
                                  ? "bg-indigo-600"
                                  : "bg-slate-600"
                            )}
                          >
                            {getInitials(msg.author?.full_name ?? "U")}
                          </div>
                          <span className="text-xs font-semibold text-[var(--fg)]">
                            {msg.author?.full_name ?? "Usuário"}
                          </span>
                          {msg.is_internal ? (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                              <Lock className="h-2.5 w-2.5" />
                              Nota Interna
                            </span>
                          ) : authorIsStaff ? (
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                              <ShieldCheck className="h-2.5 w-2.5" />
                              Técnico
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          {formatRelativeTime(msg.created_at)}
                        </span>
                      </div>
                      <p className="whitespace-pre-wrap pl-8 text-xs leading-relaxed text-[var(--fg)] sm:text-[13px]">
                        {msg.body}
                      </p>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Message Composer */}
            <form
              onSubmit={handleSendMessage}
              className="border-t border-[var(--border)] bg-[var(--bg)]/50 p-4"
            >
              {staff && (
                <label className="mb-2.5 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--fg-muted)]">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[var(--border)] accent-amber-500"
                  />
                  <Lock className="h-3 w-3 text-amber-500" />
                  <span
                    className={
                      isInternal
                        ? "font-semibold text-amber-700 dark:text-amber-300"
                        : ""
                    }
                  >
                    Enviar como nota interna (visível apenas para técnicos)
                  </span>
                </label>
              )}
              <div className="flex gap-2">
                <textarea
                  value={messageBody}
                  onChange={(e) => setMessageBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      handleSendMessage(e);
                    }
                  }}
                  rows={2}
                  placeholder={
                    isInternal
                      ? "Escreva uma anotação técnica interna..."
                      : "Digite uma resposta (Ctrl+Enter para enviar)..."
                  }
                  className={cn(
                    "flex-1 resize-none rounded-lg border px-3 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2",
                    isInternal
                      ? "border-amber-500/40 bg-amber-500/5 focus:border-amber-500 focus:ring-amber-500/20"
                      : "border-[var(--border)] bg-[var(--surface)] focus:border-indigo-500 focus:ring-indigo-500/20"
                  )}
                />
                <button
                  type="submit"
                  disabled={sendPending || !messageBody.trim()}
                  className={cn(
                    "inline-flex shrink-0 items-center justify-center gap-1.5 self-end rounded-lg px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-50",
                    isInternal
                      ? "bg-amber-600 hover:bg-amber-500"
                      : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500"
                  )}
                >
                  {sendPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Enviar
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right Sidebar: Controls + Metadata + Attachments + Activity */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Controls / Metadata */}
          <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
              Detalhes & Controle
            </h2>

            {staff ? (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                    Status
                  </label>
                  <select
                    disabled={updatePending}
                    value={ticket.status}
                    onChange={(e) =>
                      handleUpdateField({ status: e.target.value as TicketStatus })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                    Prioridade
                  </label>
                  <select
                    disabled={updatePending}
                    value={ticket.priority}
                    onChange={(e) =>
                      handleUpdateField({
                        priority: e.target.value as TicketPriority,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--fg-muted)]">
                    Responsável técnico
                  </label>
                  <select
                    disabled={updatePending}
                    value={ticket.assignee_id ?? ""}
                    onChange={(e) =>
                      handleUpdateField({
                        assigneeId: e.target.value || null,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--fg)] focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Não atribuído</option>
                    {staffProfiles.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.full_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                {ticket.status === "closed" ? (
                  <button
                    type="button"
                    disabled={updatePending}
                    onClick={() => handleUpdateField({ status: "open" })}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)] transition hover:bg-[var(--surface-hover)] disabled:opacity-60"
                  >
                    Reabrir chamado
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={updatePending}
                    onClick={() => handleUpdateField({ status: "closed" })}
                    className="w-full rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-60 dark:text-emerald-300"
                  >
                    Marcar como encerrado
                  </button>
                )}
              </div>
            )}

            <dl className="space-y-2.5 border-t border-[var(--border)] pt-3 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--fg-muted)]">Categoria</dt>
                <dd className="font-medium text-[var(--fg)]">
                  {CATEGORY_LABELS[ticket.category]}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--fg-muted)]">Solicitante</dt>
                <dd className="truncate font-medium text-[var(--fg)]">
                  {ticket.requester?.full_name ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--fg-muted)]">Setor</dt>
                <dd className="font-medium text-[var(--fg)]">
                  {ticket.requester?.department ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--fg-muted)]">Vencimento SLA</dt>
                <dd className="font-medium text-[var(--fg)]">
                  {formatDateTime(ticket.sla_due_at)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Attachments */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                  Anexos ({attachments.length})
                </h2>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-[var(--fg)] transition hover:bg-[var(--surface-hover)]">
                {uploadPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Upload className="h-3 w-3" />
                )}
                Enviar
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className="sr-only"
                  onChange={handleFileUpload}
                />
              </label>
            </div>

            {attachments.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                Nenhum print ou PDF anexado ainda (máx. 4 MB).
              </p>
            ) : (
              <ul className="space-y-2">
                {attachments.map((att) => (
                  <li
                    key={att.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {att.mime_type.startsWith("image/") ? (
                        <ImageIcon className="h-4 w-4 shrink-0 text-indigo-500" />
                      ) : (
                        <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--fg)]">
                          {att.file_name}
                        </p>
                        <p className="text-[10px] text-[var(--fg-muted)]">
                          {formatBytes(att.size_bytes)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(att.id)}
                      title="Abrir link assinado (60s)"
                      className="rounded p-1.5 text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-indigo-600"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Activity Timeline */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="mb-3 flex items-center gap-2">
              <History className="h-3.5 w-3.5 text-indigo-500" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
                Histórico de Auditoria
              </h2>
            </div>
            {activity.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                Sem eventos registrados.
              </p>
            ) : (
              <ol className="space-y-2.5 border-l border-[var(--border)] pl-3.5">
                {activity.map((act) => (
                  <li key={act.id} className="relative text-xs">
                    <span className="absolute -left-[18px] top-1.5 h-2 w-2 rounded-full bg-indigo-500" />
                    <p className="leading-snug text-[var(--fg)]">
                      <span className="font-semibold">
                        {act.actor?.full_name
                          ? act.actor.full_name.replace(/\(.*?\)/g, "").trim()
                          : "Sistema"}
                      </span>{" "}
                      <span className="text-[var(--fg-muted)]">
                        {describeActivity(act)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                      {formatRelativeTime(act.created_at)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
