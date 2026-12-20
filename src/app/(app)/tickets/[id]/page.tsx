import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TicketDetailClient } from "@/components/tickets/TicketDetailClient";
import type {
  Profile,
  Ticket,
  TicketActivity,
  TicketAttachment,
  TicketMessage,
} from "@/types/helpdesk";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_REGEX.test(id)) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const [
    { data: profile },
    { data: ticket },
    { data: messages },
    { data: attachments },
    { data: activity },
    { data: staffProfiles },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
    supabase
      .from("tickets")
      .select(
        "*, requester:profiles!tickets_requester_id_fkey(id, full_name, email, department, role), assignee:profiles!tickets_assignee_id_fkey(id, full_name, email, department, role)"
      )
      .eq("id", id)
      .single(),
    supabase
      .from("ticket_messages")
      .select(
        "id, ticket_id, author_id, body, is_internal, created_at, author:profiles!ticket_messages_author_id_fkey(id, full_name, role, department)"
      )
      .eq("ticket_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("ticket_attachments")
      .select(
        "id, ticket_id, message_id, uploader_id, file_name, file_path, mime_type, size_bytes, created_at, uploader:profiles!ticket_attachments_uploader_id_fkey(id, full_name, role)"
      )
      .eq("ticket_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("ticket_activity")
      .select(
        "id, ticket_id, actor_id, action, details, created_at, actor:profiles!ticket_activity_actor_id_fkey(id, full_name, role)"
      )
      .eq("ticket_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, department, role")
      .in("role", ["agent", "admin"]),
  ]);

  if (!ticket) {
    notFound();
  }

  const safeProfile: Profile = profile ?? {
    id: user.id,
    full_name: user.email?.split("@")[0] ?? "Usuário",
    email: user.email ?? "",
    role: "client",
    department: "Geral",
    avatar_url: null,
    created_at: new Date().toISOString(),
  };

  return (
    <TicketDetailClient
      initialTicket={ticket as unknown as Ticket}
      initialMessages={(messages ?? []) as unknown as TicketMessage[]}
      initialAttachments={(attachments ?? []) as unknown as TicketAttachment[]}
      initialActivity={(activity ?? []) as unknown as TicketActivity[]}
      staffProfiles={
        (staffProfiles ?? []) as Pick<
          Profile,
          "id" | "full_name" | "department" | "role"
        >[]
      }
      currentProfile={safeProfile}
    />
  );
}
