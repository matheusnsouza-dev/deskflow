export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY não configuradas."
    );
  }

  return { url, publishableKey };
}

export function getDemoCredentials(role: "client" | "agent") {
  if (role === "agent") {
    return {
      email: process.env.DEMO_AGENT_EMAIL ?? "",
      password: process.env.DEMO_AGENT_PASSWORD ?? "",
    };
  }
  return {
    email: process.env.DEMO_CLIENT_EMAIL ?? "",
    password: process.env.DEMO_CLIENT_PASSWORD ?? "",
  };
}

export function isDemoEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase();
  const client = (process.env.DEMO_CLIENT_EMAIL ?? "").toLowerCase();
  const agent = (process.env.DEMO_AGENT_EMAIL ?? "").toLowerCase();
  return (
    (client !== "" && normalized === client) ||
    (agent !== "" && normalized === agent)
  );
}
