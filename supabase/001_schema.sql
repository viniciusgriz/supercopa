-- Supercopa Racha · plataforma oficial · esquema
create extension if not exists pgcrypto;

-- ---------- quem administra ----------
create table public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create or replace function public.server_now() returns timestamptz
language sql stable as $$ select now() $$;

-- ---------- edições ----------
create table public.editions (
  id uuid primary key default gen_random_uuid(),
  year int not null,
  number int,
  name text not null,
  subtitle text,
  starts_at timestamptz,
  ends_at timestamptz,
  venue text,
  city text,
  status text not null default 'agendada' check (status in ('agendada','em_andamento','encerrada')),
  is_current boolean not null default false,
  confirmed boolean not null default false,          -- entra no ranking histórico
  champion_team_id uuid,
  runner_up_team_id uuid,
  champion_name text,                                  -- edições antigas sem dados completos
  runner_up_name text,
  regulation text,
  tiebreakers jsonb not null default '["pontos","vitorias","saldo","gols_pro","confronto","menos_vermelhos","menos_amarelos"]',
  format jsonb not null default '{"groups":["A","B"],"cross_group":true,"direct_semi":1,"quarters":[2,7],"eliminated_from":8}',
  notes text,
  cover_url text,
  created_at timestamptz not null default now()
);

-- ---------- pessoas (o atleta atravessa edições) ----------
create table public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  full_name text,
  photo_url text,
  position text,
  foot text check (foot in ('direito','esquerdo','ambos') or foot is null),
  bio text,
  created_at timestamptz not null default now()
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  name text not null,
  short_name text not null,
  group_label text,
  color_primary text not null default '#4238D1',
  color_secondary text not null default '#FFFFFF',
  crest_url text,
  kit_url text,
  photo_url text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.editions
  add constraint editions_champion_fk foreign key (champion_team_id) references public.teams(id) on delete set null,
  add constraint editions_runner_up_fk foreign key (runner_up_team_id) references public.teams(id) on delete set null;

create table public.rosters (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  number int,
  position text,
  is_captain boolean not null default false,
  is_gk boolean not null default false,
  sort int not null default 0,
  unique (edition_id, player_id)
);

-- ---------- partidas ----------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  phase text not null check (phase in ('grupos','quartas','semi','final','terceiro','amistoso')),
  round int,
  code text,
  home_team_id uuid references public.teams(id) on delete set null,
  away_team_id uuid references public.teams(id) on delete set null,
  home_source text,              -- ex.: pos:2  |  win:QF1
  away_source text,
  home_label text,
  away_label text,
  scheduled_at timestamptz,
  venue text,
  status text not null default 'agendado' check (status in ('agendado','ao_vivo','intervalo','encerrado','adiado')),
  period int not null default 1,
  clock_running boolean not null default false,
  period_started_at timestamptz,
  elapsed_before int not null default 0,      -- segundos já corridos no período atual
  half_minutes int not null default 10,
  pen_home int,
  pen_away int,
  winner_team_id uuid references public.teams(id) on delete set null,
  motm_player_id uuid references public.players(id) on delete set null,
  youtube_url text,
  notes text,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),   -- gerado no aparelho: evita registro duplicado
  match_id uuid not null references public.matches(id) on delete cascade,
  edition_id uuid not null references public.editions(id) on delete cascade,
  type text not null check (type in ('gol','gol_contra','amarelo','vermelho')),
  team_id uuid references public.teams(id) on delete set null,     -- gol: time que marcou o gol no placar
  player_id uuid references public.players(id) on delete set null,
  assist_player_id uuid references public.players(id) on delete set null,
  period int not null default 1,
  second int not null default 0,
  note text,
  created_at timestamptz not null default now(),
  created_by text default (auth.jwt() ->> 'email')
);

create table public.match_players (
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  role text not null default 'reserva' check (role in ('goleiro','fixo','ala','meio','pivo','reserva')),
  x real,
  y real,
  primary key (match_id, player_id)
);

-- ---------- seleção da rodada ----------
create table public.selections (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  title text not null,
  round int,
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.selection_players (
  selection_id uuid not null references public.selections(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  role text not null default 'ala',
  x real, y real,
  sort int not null default 0,
  primary key (selection_id, player_id)
);

-- ---------- patrocínio, prêmios, notícias, mídia ----------
create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid references public.editions(id) on delete cascade,
  name text not null,
  tier text not null default 'partner' check (tier in ('ultimate','master','gold','silver','bronze','partner')),
  logo_url text,
  link_url text,
  sort int not null default 0,
  active boolean not null default true
);

create table public.awards (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.editions(id) on delete cascade,
  name text not null,
  description text,
  winner_player_id uuid references public.players(id) on delete set null,
  winner_team_id uuid references public.teams(id) on delete set null,
  winner_text text,
  sponsor_id uuid references public.sponsors(id) on delete set null,
  photo_url text,
  video_url text,
  sort int not null default 0
);
create table public.award_candidates (
  award_id uuid not null references public.awards(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  note text,
  primary key (award_id, player_id)
);

create table public.news (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid references public.editions(id) on delete cascade,
  title text not null,
  body text,
  image_url text,
  video_url text,
  pinned boolean not null default false,
  published boolean not null default true,
  published_at timestamptz not null default now()
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid references public.editions(id) on delete cascade,
  kind text not null default 'foto' check (kind in ('foto','video')),
  url text not null,
  caption text,
  match_id uuid references public.matches(id) on delete set null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value jsonb not null
);

-- ---------- histórico de alterações do painel ----------
create table public.audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text,
  table_name text not null,
  op text not null,
  row_id text,
  old_data jsonb,
  new_data jsonb
);

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
begin
  if auth.uid() is null then
    return coalesce(new, old);
  end if;
  insert into public.audit_log(actor, table_name, op, row_id, old_data, new_data)
  values (auth.jwt() ->> 'email', tg_table_name, tg_op,
          coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'match_id', v_old ->> 'match_id', v_new ->> 'key', v_old ->> 'key'),
          v_old, v_new);
  return coalesce(new, old);
end $$;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger matches_touch before update on public.matches for each row execute function public.touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array['editions','players','teams','rosters','matches','events','match_players','selections',
                           'selection_players','sponsors','awards','award_candidates','news','media','settings']
  loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t, t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I_read on public.%I for select to anon, authenticated using (true)', t, t);
    execute format('create policy %I_write on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t, t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;

alter table public.admins enable row level security;
create policy admins_read on public.admins for select to authenticated using (public.is_admin());
alter table public.audit_log enable row level security;
create policy audit_read on public.audit_log for select to authenticated using (public.is_admin());

create index on public.events (match_id);
create index on public.events (edition_id);
create index on public.matches (edition_id);
create index on public.rosters (edition_id);
create index on public.rosters (player_id);
create index on public.teams (edition_id);
create index on public.match_players (player_id);

-- ---------- fotos e escudos ----------
insert into storage.buckets (id, name, public) values ('midia', 'midia', true)
on conflict (id) do nothing;
create policy midia_insert on storage.objects for insert to authenticated with check (bucket_id = 'midia' and public.is_admin());
create policy midia_update on storage.objects for update to authenticated using (bucket_id = 'midia' and public.is_admin());
create policy midia_delete on storage.objects for delete to authenticated using (bucket_id = 'midia' and public.is_admin());
