-- The whole database. Safe to run again: npm run setup

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.cards (
  id             text primary key,
  game           text not null check (game in ('pokemon', 'onepiece')),
  set_name       text not null,
  card_name      text not null,
  card_number    text,
  year           int,
  variety        text,
  grader         text not null,
  cert_number    text not null unique,
  grade          numeric(3,1) not null,
  rarity         text not null check (rarity in ('common', 'rare', 'holo')),
  price_cents    int not null check (price_cents > 0),
  population     int not null check (population >= 0),
  story          text not null,
  image_url      text not null,
  price_history  jsonb not null,

  thumb_url      text,
  large_url      text,
  placeholder    text,
  image_ok       boolean not null default true
);

create index if not exists cards_game_set_idx on public.cards (game, set_name);
create index if not exists cards_rarity_idx on public.cards (rarity);

-- One index per sort. The id breaks ties, the same way the paging query does.
create index if not exists cards_name_sort_idx on public.cards (card_name, id);
create index if not exists cards_price_sort_idx on public.cards (price_cents, id);
create index if not exists cards_grade_sort_idx on public.cards (grade, id);
create index if not exists cards_year_sort_idx on public.cards (coalesce(year, 0), id);

-- Trigram indexes let "ilike '%text%'" use an index.
create index if not exists cards_name_search_idx on public.cards using gin (card_name extensions.gin_trgm_ops);
create index if not exists cards_set_search_idx on public.cards using gin (set_name extensions.gin_trgm_ops);

create table if not exists public.users (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique check (email = lower(email)),
  password_hash      text not null,
  timezone           text not null,
  tz_changed_at      timestamptz,
  debug_offset_days  int not null default 0,
  day_high_water     date,          -- the latest day this user has seen; their day never goes below it
  seed_kind          text check (seed_kind in ('new', 'today', 'done', 'missed', 'collector')),
  created_at         timestamptz not null default now()
);

create table if not exists public.sessions (
  token_hash  text primary key,     -- sha256 of the token; the token itself is never stored
  user_id     uuid not null references public.users on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  revoked_at  timestamptz
);

create index if not exists sessions_user_idx on public.sessions (user_id);

create table if not exists public.login_failures (
  email  text not null,
  at     timestamptz not null default now()
);

create index if not exists login_failures_email_idx on public.login_failures (email, at);

-- One row the first time a day's cards are sent to a user.
create table if not exists public.daily_issues (
  user_id          uuid not null references public.users on delete cascade,
  day              date not null,
  first_issued_at  timestamptz not null default now(),
  primary key (user_id, day)
);

-- The primary key is what makes a second finish for the same day impossible.
create table if not exists public.completions (
  user_id              uuid not null references public.users on delete cascade,
  day                  date not null,
  request_id           text not null,
  deck_day             date not null,   -- whose cards were swiped: this day, or the day before (midnight case)
  answers              jsonb not null,
  completed_at_client  timestamptz not null,
  received_at          timestamptz not null default now(),
  timezone             text not null,
  reward_card_id       text references public.cards,
  streak_after         int not null check (streak_after > 0),
  primary key (user_id, day),
  unique (user_id, request_id)
);

create table if not exists public.user_cards (
  user_id       uuid not null references public.users on delete cascade,
  card_id       text not null references public.cards,
  acquired_day  date not null,
  source        text not null check (source in ('daily', 'seed')),
  primary key (user_id, card_id)
);

-- Only our API reads these tables, connected as their owner. Supabase also exposes the public
-- schema over its own REST API, so close that door twice: no policies, and no privileges.
-- A new table needs the same lines.
alter table public.cards enable row level security;
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.login_failures enable row level security;
alter table public.daily_issues enable row level security;
alter table public.completions enable row level security;
alter table public.user_cards enable row level security;

-- These roles exist on Supabase but not on a plain local Postgres.
do $$
begin
  if exists (select from pg_roles where rolname = 'anon') then
    revoke all on all tables in schema public from anon, authenticated;
  end if;
end
$$;
