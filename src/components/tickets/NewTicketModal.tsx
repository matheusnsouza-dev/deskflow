"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Paperclip, X } from "lucide-react";
import { createTicketAction } from "@/app/actions/tickets";
import {
  CATEGORY_LABELS,
  CATEGORY_OPTIONS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
} from "@/types/helpdesk";

interface NewTicketModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewTicketModal({ open, onClose }: NewTicketModalProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createTicketAction(formData);
      if (!result.success || !result.data) {
        setError(result.error ?? "Erro ao criar chamado.");
        return;
      }
      setFileName(null);
      onClose();
      router.push(`/tickets/${result.data.id}`);
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--fg)]">
              Abrir Novo Chamado
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              O protocolo e o prazo de SLA são calculados automaticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="ticket-title"
              className="mb-1.5 block text-xs font-medium text-[var(--fg)]"
            >
              Título do problema *
            </label>
            <input
              id="ticket-title"
              name="title"
              type="text"
              required
              minLength={4}
              maxLength={140}
              placeholder="Ex.: Sem acesso ao sistema ERP após troca de senha"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ticket-category"
                className="mb-1.5 block text-xs font-medium text-[var(--fg)]"
              >
                Categoria *
              </label>
              <select
                id="ticket-category"
                name="category"
                defaultValue="software"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="ticket-priority"
                className="mb-1.5 block text-xs font-medium text-[var(--fg)]"
              >
                Prioridade (SLA) *
              </label>
              <select
                id="ticket-priority"
                name="priority"
                defaultValue="medium"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {PRIORITY_OPTIONS.map((pri) => (
                  <option key={pri} value={pri}>
                    {PRIORITY_LABELS[pri]} (
                    {pri === "urgent"
                      ? "4h"
                      : pri === "high"
                        ? "8h"
                        : pri === "medium"
                          ? "24h"
                          : "72h"}
                    )
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="ticket-description"
              className="mb-1.5 block text-xs font-medium text-[var(--fg)]"
            >
              Descrição detalhada *
            </label>
            <textarea
              id="ticket-description"
              name="description"
              required
              minLength={10}
              maxLength={4000}
              rows={4}
              placeholder="Descreva o que aconteceu, mensagens de erro e desde quando o problema ocorre..."
              className="w-full resize-none rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--fg)]">
              Anexo opcional (PNG, JPG, WEBP ou PDF • máx. 4 MB)
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-xs text-[var(--fg-muted)] transition hover:border-indigo-500/50 hover:text-[var(--fg)]">
              <Paperclip className="h-4 w-4 text-indigo-500" />
              <span className="truncate">
                {fileName ?? "Clique para anexar print ou documento"}
              </span>
              <input
                type="file"
                name="attachment"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setFileName(file ? file.name : null);
                }}
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--fg-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60"
            >
              {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Criar Chamado
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
