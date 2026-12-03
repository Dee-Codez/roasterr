-- RoastErr — Supabase schema
-- Apply once with the Supabase SQL editor or `supabase db push`.
-- Idempotent: safe to re-run.

create table if not exists public.roasts (
  slug          text primary key,
  created_at    timestamptz not null default now(),
  tone          text not null check (tone in ('mild', 'savage', 'nightmare')),
  score         int  not null,
  grade         text not null,
  percentile    int  not null,
  verdict       text not null,
  headline      text not null,
  subscores     jsonb not null,
  burns         jsonb not null,
  fixes         jsonb not null,
  flags         jsonb not null,
  scan          jsonb not null,
  meta          jsonb not null,
  source        text not null default 'heuristic',
  user_id       uuid references auth.users (id) on delete set null,
  is_public     boolean not null default true,
  deleted_at    timestamptz
);

create index if not exists roasts_created_at_idx on public.roasts (created_at desc);
create index if not exists roasts_user_id_idx on public.roasts (user_id);

alter table public.roasts enable row level security;

-- One SELECT policy for both public roasts and an owner's private roasts.
-- `(select auth.uid())` is evaluated once instead of per row.
drop policy if exists "roasts are publicly readable" on public.roasts;
drop policy if exists "owners read their own roasts" on public.roasts;
create policy "roasts are publicly readable or owned"
  on public.roasts for select
  using (
    (is_public = true and deleted_at is null)
    or (select auth.uid()) = user_id
  );

drop policy if exists "owners delete their own roasts" on public.roasts;
create policy "owners delete their own roasts"
  on public.roasts for delete
  using ((select auth.uid()) = user_id);

grant select on public.roasts to anon, authenticated;
grant delete on public.roasts to authenticated;

-- Supabase's auto-RLS event trigger helper does not need API execute rights.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    execute 'revoke execute on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end $$;

-- Writes go through the server route using the database role, which bypasses
-- RLS. Do not add an anon INSERT policy.
