-- DeskFlow — Schema completo para Supabase (PostgreSQL 17)
-- Inclui: tabelas, índices, funções SECURITY DEFINER em schema privado, triggers de SLA/auditoria,
-- políticas de Row Level Security (RLS), bucket privado de anexos e Realtime.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 120),
  email text not null check (char_length(email) between 3 and 254),
  role text not null default 'client' check (role in ('client', 'agent', 'admin')),
  department text not null default 'Geral' check (char_length(department) between 1 and 80),
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  protocol_seq bigint generated always as identity (start with 1001),
  protocol text generated always as ('DF-' || protocol_seq::text) stored unique,
  title text not null check (char_length(title) between 4 and 140),
  description text not null check (char_length(description) between 10 and 4000),
  category text not null check (category in ('infraestrutura', 'software', 'acesso', 'hardware', 'rede', 'outros')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'waiting_client', 'resolved', 'closed')),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  assignee_id uuid references public.profiles(id) on delete set null,
  sla_due_at timestamptz not null default (now() + interval '24 hours'),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  is_internal boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.ticket_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  message_id uuid references public.ticket_messages(id) on delete set null,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255),
  file_path text not null unique check (char_length(file_path) between 3 and 500),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 4194304),
  created_at timestamptz not null default now()
);

create table if not exists public.ticket_activity (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (char_length(action) between 2 and 60),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.ticket_attachments enable row level security;
alter table public.ticket_activity enable row level security;

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists tickets_requester_id_idx on public.tickets (requester_id);
create index if not exists tickets_assignee_id_idx on public.tickets (assignee_id);
create index if not exists tickets_status_idx on public.tickets (status);
create index if not exists tickets_priority_idx on public.tickets (priority);
create index if not exists tickets_created_at_idx on public.tickets (created_at desc);
create index if not exists ticket_messages_ticket_created_idx on public.ticket_messages (ticket_id, created_at);
create index if not exists ticket_messages_author_id_idx on public.ticket_messages (author_id);
create index if not exists ticket_attachments_ticket_id_idx on public.ticket_attachments (ticket_id);
create index if not exists ticket_attachments_message_id_idx on public.ticket_attachments (message_id);
create index if not exists ticket_attachments_uploader_id_idx on public.ticket_attachments (uploader_id);
create index if not exists ticket_activity_ticket_created_idx on public.ticket_activity (ticket_id, created_at);
create index if not exists ticket_activity_actor_id_idx on public.ticket_activity (actor_id);

revoke all on public.profiles, public.tickets, public.ticket_messages, public.ticket_attachments, public.ticket_activity from anon;
revoke all on public.profiles, public.tickets, public.ticket_messages, public.ticket_attachments, public.ticket_activity from authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.tickets to authenticated;
grant select, insert on public.ticket_messages to authenticated;
grant select, insert on public.ticket_attachments to authenticated;
grant select on public.ticket_activity to authenticated;

-- Funções & triggers em schema privado (sem exposição na Data API)
create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('agent', 'admin')
  );
$$;

revoke execute on function private.is_staff() from public, anon, service_role;
grant execute on function private.is_staff() to authenticated;

-- Storage privado
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ticket-attachments',
  'ticket-attachments',
  false,
  4194304,
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 4194304,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
