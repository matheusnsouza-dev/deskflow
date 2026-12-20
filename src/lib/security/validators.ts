import { z } from "zod";
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
} from "@/types/helpdesk";

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido.").max(254),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres.").max(128),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Informe seu nome completo.")
    .max(120, "Nome muito longo."),
  department: z
    .string()
    .trim()
    .min(2, "Informe seu setor.")
    .max(80, "Setor muito longo."),
  email: z.string().trim().email("Informe um e-mail válido.").max(254),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(128),
});

export const createTicketSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, "O título deve ter pelo menos 4 caracteres.")
    .max(140, "O título pode ter no máximo 140 caracteres."),
  description: z
    .string()
    .trim()
    .min(10, "Descreva o problema com pelo menos 10 caracteres.")
    .max(4000, "Descrição muito longa (máx. 4000 caracteres)."),
  category: z.enum(CATEGORY_OPTIONS),
  priority: z.enum(PRIORITY_OPTIONS),
});

export const updateTicketSchema = z.object({
  ticketId: z.string().uuid(),
  status: z.enum(STATUS_OPTIONS).optional(),
  priority: z.enum(PRIORITY_OPTIONS).optional(),
  category: z.enum(CATEGORY_OPTIONS).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
});

export const createMessageSchema = z.object({
  ticketId: z.string().uuid(),
  body: z
    .string()
    .trim()
    .min(1, "Digite uma mensagem.")
    .max(4000, "Mensagem muito longa (máx. 4000 caracteres)."),
  isInternal: z.boolean().default(false),
});

export const ALLOWED_ATTACHMENT_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
] as const;

export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024; // 4 MB

export function validateAttachmentFile(file: File): string | null {
  if (!ALLOWED_ATTACHMENT_MIMES.includes(file.type as (typeof ALLOWED_ATTACHMENT_MIMES)[number])) {
    return "Tipo de arquivo não permitido. Envie apenas PNG, JPG, WEBP ou PDF.";
  }
  if (file.size <= 0) {
    return "O arquivo enviado está vazio.";
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return "O arquivo excede o limite máximo de 4 MB.";
  }
  return null;
}

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "anexo";
  const cleaned = base
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
  return cleaned || "anexo";
}

/**
 * Mitigates CSV formula injection (Excel / LibreOffice / Google Sheets).
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value);
  const formulaRisk = /^[=+\-@\t\r]/.test(str);
  const safe = formulaRisk ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}
