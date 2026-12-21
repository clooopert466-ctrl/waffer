-- Waffer: prices people saw in the ride apps, so everyone's estimates get closer to the real thing.
-- Paste all of this into Supabase → SQL Editor → Run.
-- Stored per report: app, product, trip distance and duration, hour, weekday, traffic level, our estimate and the
-- price the person saw. No location, no account, no device id.

create table if not exists public.fares (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  app        text     not null check (app in ('uber','careem','bolt','jeeny','kaiian','sama')),
  product    text     not null check (char_length(product) between 1 and 40),
  cls        smallint not null check (cls between 0 and 4),
  km         real     not null check (km > 0.3 and km < 400),
  mins       real     not null check (mins > 0 and mins < 600),
  hour       smallint not null check (hour between 0 and 23),
  dow        smallint not null check (dow between 0 and 6),
  t          smallint not null check (t between 0 and 2),
  est        real     not null check (est > 0),
  paid       real     not null check (paid > 0),
  -- a price wildly off our estimate is a typo or abuse
  check (paid between est * 0.4 and est * 2.5)
);

alter table public.fares enable row level security;

-- The website (anon key) may add reports but never read single reports back.
drop policy if exists "anyone can add a fare" on public.fares;
create policy "anyone can add a fare" on public.fares for insert to anon with check (true);
revoke select, update, delete on public.fares from anon, authenticated;
-- New Supabase projects may not expose new tables to the API by default: allow the insert explicitly.
grant usage on schema public to anon;
grant insert on public.fares to anon;

-- What the website reads: per app and product, the median of (price seen ÷ our estimate) over the last 45 days,
-- per traffic level (t) and overall (t is null). Only groups with at least 3 reports, so one person cannot skew it.
-- The median also ignores a few silly numbers.
create or replace view public.fare_factors as
select app, product, t, count(*)::int as n,
       round(percentile_cont(0.5) within group (order by paid / est)::numeric, 3)::real as f
from public.fares
where created_at > now() - interval '45 days'
group by grouping sets ((app, product, t), (app, product))
having count(*) >= 3;

grant select on public.fare_factors to anon;
