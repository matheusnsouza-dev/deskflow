import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isDemoEmail } from "@/lib/supabase/env";
import { AppShell } from "@/components/AppShell";
import type { Profile } from "@/types/helpdesk";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();

  const fallbackProfile: Profile = profile ?? {
    id: user.id,
    full_name: user.email?.split("@")[0] ?? "Usuário",
    email: user.email ?? "",
    role: "client",
    department: "Geral",
    avatar_url: null,
    created_at: new Date().toISOString(),
  };

  return (
    <AppShell profile={fallbackProfile} isDemo={isDemoEmail(user.email)}>
      {children}
    </AppShell>
  );
}
