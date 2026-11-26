-- ============================================================================
-- Our Space: Private 2-Person Couple's PWA Schema & Strict RLS Policies
-- ============================================================================

-- 1. Strict 2-person allowlist table (populate with your two email addresses)
create table if not exists public.allowed_partners (
  email text primary key,
  display_name text not null,
  created_at timestamptz not null default now()
);

alter table public.allowed_partners enable row level security;

-- Helper function: verifies the authenticated JWT email is in allowed_partners
create or replace function public.is_allowed_partner()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1
    from public.allowed_partners
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create policy "Partners can read allowlist"
  on public.allowed_partners for select
  using (public.is_allowed_partner());

-- 2. Digital Letters & Notes
create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  sender_email text not null,
  sender_name text not null,
  title text not null,
  body text not null,
  template text not null check (template in ('vintage', 'polaroid', 'minimal')),
  sealed boolean not null default true,
  opened_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.letters enable row level security;

create policy "Partners can read letters"
  on public.letters for select
  using (public.is_allowed_partner());

create policy "Partners can write letters"
  on public.letters for insert
  with check (public.is_allowed_partner());

create policy "Partners can mark letters opened"
  on public.letters for update
  using (public.is_allowed_partner());

-- 3. Photo & Video Memory Album
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  uploader_email text not null,
  media_type text not null check (media_type in ('image', 'video')),
  storage_path text not null,
  public_url text not null,
  caption text,
  taken_on date not null default current_date,
  collection text not null default 'Everyday',
  file_size_bytes bigint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.memories enable row level security;

create policy "Partners can view memories"
  on public.memories for select
  using (public.is_allowed_partner());

create policy "Partners can add memories"
  on public.memories for insert
  with check (public.is_allowed_partner());

create policy "Partners can delete own memories"
  on public.memories for delete
  using (public.is_allowed_partner());

-- 4. Private Live Chat & Voice Notes
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_email text not null,
  sender_name text not null,
  kind text not null check (kind in ('text', 'voice')),
  content text,
  audio_url text,
  audio_mime_type text, -- Crucial for iOS Safari (audio/mp4) vs Chrome (audio/webm)
  duration_seconds integer,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "Partners can read messages"
  on public.messages for select
  using (public.is_allowed_partner());

create policy "Partners can send messages"
  on public.messages for insert
  with check (public.is_allowed_partner());

-- 5. WebRTC Call Signaling (Backup/persistent table alongside Realtime broadcast)
create table if not exists public.call_signals (
  id uuid primary key default gen_random_uuid(),
  caller_email text not null,
  signal_type text not null check (signal_type in ('offer', 'answer', 'ice', 'hangup', 'ring')),
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.call_signals enable row level security;

create policy "Partners can read call signals"
  on public.call_signals for select
  using (public.is_allowed_partner());

create policy "Partners can send call signals"
  on public.call_signals for insert
  with check (public.is_allowed_partner());

-- Enable Realtime on letters, messages, and call_signals
alter publication supabase_realtime add table public.letters;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.call_signals;

-- 6. Storage Buckets & Policies (50MB free-tier safe)
insert into storage.buckets (id, name, public)
values ('memories', 'memories', false), ('voice-notes', 'voice-notes', false)
on conflict (id) do nothing;

create policy "Partners can access memories storage"
  on storage.objects for all
  using (bucket_id in ('memories', 'voice-notes') and public.is_allowed_partner())
  with check (bucket_id in ('memories', 'voice-notes') and public.is_allowed_partner());
