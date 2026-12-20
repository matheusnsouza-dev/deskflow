"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  createMessageSchema,
  createTicketSchema,
  sanitizeFileName,
  updateTicketSchema,
  validateAttachmentFile,
} from "@/lib/security/validators";
import { isStaffRole, type Profile } from "@/types/helpdesk";

export interface ActionResult<T = undefined> {
  success: boolean;
  error?: string;
  data?: T;
}

async function getAuthenticatedUserAndProfile() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  return { supabase, user, profile: profile ?? null };
}

export async function createTicketAction(
  formData: FormData
): Promise<ActionResult<{ id: string; protocol: string }>> {
  const { supabase, user } = await getAuthenticatedUserAndProfile();
  if (!user) {
    return { success: false, error: "Você precisa estar autenticado." };
  }

  const limit = checkRateLimit(`ticket:create:${user.id}`, 10, 60 * 1000);
  if (!limit.allowed) {
    return {
      success: false,
      error: `Limite de criação atingido. Aguarde ${limit.retryAfterSec}s.`,
    };
  }

  const parsed = createTicketSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
    priority: formData.get("priority"),
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Dados do chamado inválidos.",
    };
  }

  const fileEntry = formData.get("attachment");
  let validFile: File | null = null;
  if (fileEntry instanceof File && fileEntry.size > 0) {
    const fileError = validateAttachmentFile(fileEntry);
    if (fileError) {
      return { success: false, error: fileError };
    }
    validFile = fileEntry;
  }

  const { data: ticket, error } = await supabase
    .from("tickets")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      priority: parsed.data.priority,
      requester_id: user.id,
    })
    .select("id, protocol")
    .single<{ id: string; protocol: string }>();

  if (error || !ticket) {
    return {
      success: false,
      error: "Não foi possível abrir o chamado. Tente novamente.",
    };
  }

  if (validFile) {
    const safeName = sanitizeFileName(validFile.name);
    const filePath = `${ticket.id}/${crypto.randomUUID()}-${safeName}`;
    const arrayBuffer = await validFile.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("ticket-attachments")
      .upload(filePath, arrayBuffer, {
        contentType: validFile.type,
        upsert: false,
      });

    if (!uploadError) {
      await supabase.from("ticket_attachments").insert({
        ticket_id: ticket.id,
        uploader_id: user.id,
        file_name: safeName,
        file_path: filePath,
        mime_type: validFile.type,
        size_bytes: validFile.size,
      });
    }
  }

  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  return { success: true, data: ticket };
}

export async function updateTicketAction(input: {
  ticketId: string;
  status?: string;
  priority?: string;
  category?: string;
  assigneeId?: string | null;
}): Promise<ActionResult> {
  const { supabase, user, profile } = await getAuthenticatedUserAndProfile();
  if (!user || !profile) {
    return { success: false, error: "Você precisa estar autenticado." };
  }

  const parsed = updateTicketSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Dados inválidos para atualização." };
  }

  const staff = isStaffRole(profile.role);
  const updates: Record<string, string | null> = {};

  if (staff) {
    if (parsed.data.status !== undefined) updates.status = parsed.data.status;
    if (parsed.data.priority !== undefined)
      updates.priority = parsed.data.priority;
    if (parsed.data.category !== undefined)
      updates.category = parsed.data.category;
    if (parsed.data.assigneeId !== undefined)
      updates.assignee_id = parsed.data.assigneeId;
  } else {
    if (
      parsed.data.status &&
      (parsed.data.status === "closed" || parsed.data.status === "open")
    ) {
      updates.status = parsed.data.status;
    } else {
      return {
        success: false,
        error: "Clientes podem apenas encerrar ou reabrir o próprio chamado.",
      };
    }
  }

  if (Object.keys(updates).length === 0) {
    return { success: true };
  }

  const { error } = await supabase
    .from("tickets")
    .update(updates)
    .eq("id", parsed.data.ticketId);

  if (error) {
    return {
      success: false,
      error: error.message || "Falha ao atualizar o chamado.",
    };
  }

  revalidatePath(`/tickets/${parsed.data.ticketId}`);
  revalidatePath("/tickets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function sendMessageAction(input: {
  ticketId: string;
  body: string;
  isInternal?: boolean;
}): Promise<ActionResult<{ id: string }>> {
  const { supabase, user, profile } = await getAuthenticatedUserAndProfile();
  if (!user || !profile) {
    return { success: false, error: "Você precisa estar autenticado." };
  }

  const limit = checkRateLimit(`msg:create:${user.id}`, 30, 60 * 1000);
  if (!limit.allowed) {
    return {
      success: false,
      error: `Muitas mensagens em sequência. Aguarde ${limit.retryAfterSec}s.`,
    };
  }

  const parsed = createMessageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Mensagem inválida.",
    };
  }

  const staff = isStaffRole(profile.role);
  const safeInternal = staff ? parsed.data.isInternal : false;

  const { data, error } = await supabase
    .from("ticket_messages")
    .insert({
      ticket_id: parsed.data.ticketId,
      author_id: user.id,
      body: parsed.data.body,
      is_internal: safeInternal,
    })
    .select("id")
    .single<{ id: string }>();

  if (error || !data) {
    return {
      success: false,
      error: "Não foi possível enviar a mensagem.",
    };
  }

  revalidatePath(`/tickets/${parsed.data.ticketId}`);
  return { success: true, data };
}

export async function uploadAttachmentAction(
  ticketId: string,
  formData: FormData
): Promise<
  ActionResult<{
    id: string;
    file_name: string;
    file_path: string;
    mime_type: string;
    size_bytes: number;
    created_at: string;
  }>
> {
  const { supabase, user } = await getAuthenticatedUserAndProfile();
  if (!user) {
    return { success: false, error: "Você precisa estar autenticado." };
  }

  const limit = checkRateLimit(`upload:${user.id}`, 10, 60 * 1000);
  if (!limit.allowed) {
    return {
      success: false,
      error: `Limite de uploads atingido. Aguarde ${limit.retryAfterSec}s.`,
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { success: false, error: "Selecione um arquivo válido." };
  }

  const fileError = validateAttachmentFile(file);
  if (fileError) {
    return { success: false, error: fileError };
  }

  // Confirm user has access to the ticket via RLS before uploading
  const { data: ticketAccess } = await supabase
    .from("tickets")
    .select("id")
    .eq("id", ticketId)
    .single();

  if (!ticketAccess) {
    return { success: false, error: "Chamado não encontrado ou sem acesso." };
  }

  const safeName = sanitizeFileName(file.name);
  const filePath = `${ticketId}/${crypto.randomUUID()}-${safeName}`;
  const arrayBuffer = await file.arrayBuffer();

  const { error: storageError } = await supabase.storage
    .from("ticket-attachments")
    .upload(filePath, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (storageError) {
    return {
      success: false,
      error: "Erro ao enviar arquivo para o armazenamento seguro.",
    };
  }

  const { data: record, error: dbError } = await supabase
    .from("ticket_attachments")
    .insert({
      ticket_id: ticketId,
      uploader_id: user.id,
      file_name: safeName,
      file_path: filePath,
      mime_type: file.type,
      size_bytes: file.size,
    })
    .select("id, file_name, file_path, mime_type, size_bytes, created_at")
    .single();

  if (dbError || !record) {
    return {
      success: false,
      error: "Arquivo enviado, mas falhou ao registrar metadados.",
    };
  }

  revalidatePath(`/tickets/${ticketId}`);
  return { success: true, data: record };
}

export async function getAttachmentSignedUrlAction(
  attachmentId: string
): Promise<ActionResult<{ url: string; fileName: string }>> {
  const { supabase, user } = await getAuthenticatedUserAndProfile();
  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  const { data: att, error } = await supabase
    .from("ticket_attachments")
    .select("file_path, file_name")
    .eq("id", attachmentId)
    .single<{ file_path: string; file_name: string }>();

  if (error || !att) {
    return { success: false, error: "Anexo não encontrado ou sem permissão." };
  }

  const { data: signed, error: signError } = await supabase.storage
    .from("ticket-attachments")
    .createSignedUrl(att.file_path, 60);

  if (signError || !signed?.signedUrl) {
    return { success: false, error: "Não foi possível gerar link seguro." };
  }

  return {
    success: true,
    data: { url: signed.signedUrl, fileName: att.file_name },
  };
}
