-- KARMA VILLAGE — schéma Supabase (offre gratuite)
-- À coller dans Supabase > SQL Editor, puis "Run".
-- Sécurité : Row Level Security activée partout. Lecture publique des contenus
-- citoyens, écriture réservée aux membres connectés, chacun ne modifie que ses données.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  city text default '',
  skills text[] default '{}',
  bio text default '',
  created_at timestamptz default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text default 'Autre',
  city text default '',
  description text not null,
  skills text[] default '{}',
  status text default 'En constitution d''équipe',
  votes int default 0,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text default '',
  created_at timestamptz default now()
);

create table if not exists public.project_members (
  project_id uuid references public.projects(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  role text default 'membre',
  joined_at timestamptz default now(),
  primary key (project_id, user_id)
);

create table if not exists public.discussions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text default '',
  created_at timestamptz default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid references public.discussions(id) on delete cascade,
  body text not null,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text default '',
  created_at timestamptz default now()
);

create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  options jsonb not null,
  author_id uuid references public.profiles(id) on delete set null,
  author_name text default '',
  closes_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.votes (
  decision_id uuid references public.decisions(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  option_index int not null,
  created_at timestamptz default now(),
  primary key (decision_id, user_id)  -- une personne, une voix
);

create table if not exists public.help_posts (
  id uuid primary key default gen_random_uuid(),
  kind text check (kind in ('offre','demande')) not null,
  title text not null,
  city text default '',
  author_id uuid references public.profiles(id) on delete set null,
  author_name text default '',
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.discussions enable row level security;
alter table public.comments enable row level security;
alter table public.decisions enable row level security;
alter table public.votes enable row level security;
alter table public.help_posts enable row level security;

-- Lecture publique (plateforme citoyenne ouverte)
create policy "lecture publique" on public.profiles for select using (true);
create policy "lecture publique" on public.projects for select using (true);
create policy "lecture publique" on public.project_members for select using (true);
create policy "lecture publique" on public.discussions for select using (true);
create policy "lecture publique" on public.comments for select using (true);
create policy "lecture publique" on public.decisions for select using (true);
create policy "lecture publique" on public.votes for select using (true);
create policy "lecture publique" on public.help_posts for select using (true);

-- Profils : chacun crée/modifie uniquement le sien
create policy "créer son profil" on public.profiles for insert with check (auth.uid() = id);
create policy "modifier son profil" on public.profiles for update using (auth.uid() = id);
create policy "supprimer son profil" on public.profiles for delete using (auth.uid() = id);

-- Contenus : membres connectés, auteurs de leurs propres contenus
create policy "publier un projet" on public.projects for insert with check (auth.uid() = author_id);
create policy "modifier son projet" on public.projects for update using (auth.uid() = author_id);
create policy "rejoindre une équipe" on public.project_members for insert with check (auth.uid() = user_id);
create policy "quitter une équipe" on public.project_members for delete using (auth.uid() = user_id);
create policy "ouvrir une discussion" on public.discussions for insert with check (auth.uid() = author_id);
create policy "commenter" on public.comments for insert with check (auth.uid() = author_id);
create policy "proposer un vote" on public.decisions for insert with check (auth.uid() = author_id);
create policy "voter une fois" on public.votes for insert with check (auth.uid() = user_id);
create policy "publier entraide" on public.help_posts for insert with check (auth.uid() = author_id);

-- Accès API (les règles RLS ci-dessus restent le vrai verrou de sécurité)
grant select on public.profiles, public.projects, public.project_members, public.discussions,
  public.comments, public.decisions, public.votes, public.help_posts to anon, authenticated;
grant insert, update, delete on public.profiles, public.projects, public.project_members,
  public.discussions, public.comments, public.decisions, public.votes, public.help_posts to authenticated;
