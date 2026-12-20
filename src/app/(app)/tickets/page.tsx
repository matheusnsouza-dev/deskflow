import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TicketsListClient } from "@/components/tickets/TicketsListClient";
import type { Profile, Ticket } from "@/types/helpdesk";

export default async function TicketsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const [{ data: profile }, { data: tickets }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single<Profile>(),
    supabase
      .from("tickets")
      .select(
        "*, requester:profiles!tickets_requester_id_fkey(id, full_name, email, department, role), assignee:profiles!tickets_assignee_id_fkey(id, full_name, email, department, role)"
      )
      .order("created_at", { ascending: false }),
  ]);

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
    <TicketsListClient
      initialTickets={(tickets ?? []) as Ticket[]}
      currentProfile={safeProfile}
    />
  );
}
