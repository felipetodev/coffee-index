drop policy if exists "public can read achievements for verified published cafes"
on public.cafe_achievements;

create policy "public can read achievements for verified published cafes"
on public.cafe_achievements for select
to anon, authenticated
using (
  exists (
    select 1
    from public.cafes
    join public.workspaces on workspaces.id = cafes.workspace_id
    where cafes.id = cafe_achievements.cafe_id
      and cafes.status = 'published'
      and workspaces.verification_status = 'verified'
      and workspaces.verified_at is not null
      and cafe_achievements.awarded_at >= workspaces.verified_at
  )
);
