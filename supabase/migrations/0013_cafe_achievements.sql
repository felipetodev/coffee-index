create type achievement_key as enum (
  'first_brew',
  'verified_roaster',
  'event_host',
  'first_review',
  'picture_perfect',
  'on_the_map',
  'community_favorite',
  'local_discovery'
);

create table public.cafe_achievements (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  achievement_key achievement_key not null,
  level integer not null default 1 check (level between 1 and 3),
  metric_value integer not null default 0 check (metric_value >= 0),
  awarded_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cafe_id, achievement_key)
);

create table public.cafe_profile_visits (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes(id) on delete cascade,
  visitor_key text not null,
  first_seen_at timestamptz not null default now(),
  unique (cafe_id, visitor_key)
);

create index cafe_achievements_cafe_awarded_idx
on public.cafe_achievements (cafe_id, awarded_at);

create index cafe_profile_visits_cafe_idx
on public.cafe_profile_visits (cafe_id);

alter table public.cafe_achievements enable row level security;
alter table public.cafe_profile_visits enable row level security;

create policy "public can read achievements for published cafes"
on public.cafe_achievements for select
to anon, authenticated
using (
  exists (
    select 1
    from public.cafes
    where cafes.id = cafe_achievements.cafe_id
      and cafes.status = 'published'
  )
);

grant select on public.cafe_achievements to anon, authenticated;
