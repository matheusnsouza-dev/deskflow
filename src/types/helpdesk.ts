export type UserRole = "client" | "agent" | "admin";

export type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_client"
  | "resolved"
  | "closed";

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type TicketCategory =
  | "infraestrutura"
  | "software"
  | "acesso"
  | "hardware"
  | "rede"
  | "outros";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  department: string;
  avatar_url: string | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  protocol: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requester_id: string;
  assignee_id: string | null;
  sla_due_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  requester?: Pick<Profile, "id" | "full_name" | "email" | "department" | "role"> | null;
  assignee?: Pick<Profile, "id" | "full_name" | "email" | "department" | "role"> | null;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  author_id: string;
  body: string;
  is_internal: boolean;
  created_at: string;
  author?: Pick<Profile, "id" | "full_name" | "role" | "department"> | null;
}

export interface TicketAttachment {
  id: string;
  ticket_id: string;
  message_id: string | null;
  uploader_id: string;
  file_name: string;
  file_path: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  uploader?: Pick<Profile, "id" | "full_name" | "role"> | null;
}

export interface TicketActivity {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
  actor?: Pick<Profile, "id" | "full_name" | "role"> | null;
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Aberto",
  in_progress: "Em atendimento",
  waiting_client: "Aguardando cliente",
  resolved: "Resolvido",
  closed: "Encerrado",
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  open: "bg-blue-500/12 text-blue-700 border-blue-500/25 dark:text-blue-300 dark:bg-blue-500/15 dark:border-blue-400/25",
  in_progress:
    "bg-indigo-500/12 text-indigo-700 border-indigo-500/25 dark:text-indigo-300 dark:bg-indigo-500/15 dark:border-indigo-400/25",
  waiting_client:
    "bg-amber-500/12 text-amber-800 border-amber-500/30 dark:text-amber-300 dark:bg-amber-500/15 dark:border-amber-400/25",
  resolved:
    "bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:text-emerald-300 dark:bg-emerald-500/15 dark:border-emerald-400/25",
  closed:
    "bg-slate-500/12 text-slate-700 border-slate-500/25 dark:text-slate-300 dark:bg-slate-500/20 dark:border-slate-400/20",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: "bg-slate-500/10 text-slate-700 border-slate-400/25 dark:text-slate-300",
  medium: "bg-sky-500/12 text-sky-700 border-sky-500/25 dark:text-sky-300",
  high: "bg-orange-500/12 text-orange-700 border-orange-500/25 dark:text-orange-300",
  urgent: "bg-rose-500/12 text-rose-700 border-rose-500/30 dark:text-rose-300",
};

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  infraestrutura: "Infraestrutura",
  software: "Software",
  acesso: "Acesso & Permissões",
  hardware: "Hardware",
  rede: "Rede & VPN",
  outros: "Outros",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  client: "Cliente",
  agent: "Técnico",
  admin: "Admin",
};

export const STATUS_OPTIONS: TicketStatus[] = [
  "open",
  "in_progress",
  "waiting_client",
  "resolved",
  "closed",
];

export const PRIORITY_OPTIONS: TicketPriority[] = [
  "low",
  "medium",
  "high",
  "urgent",
];

export const CATEGORY_OPTIONS: TicketCategory[] = [
  "infraestrutura",
  "software",
  "acesso",
  "hardware",
  "rede",
  "outros",
];

export function isStaffRole(role?: UserRole | null): boolean {
  return role === "agent" || role === "admin";
}
