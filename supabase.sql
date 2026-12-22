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
-- Fares differ between cities: each report carries the city of its pickup (Riyadh, Jeddah, Abha/Khamis or other).
alter table public.fares add column if not exists city text not null default 'other'
  check (city in ('riyadh','jeddah','abha','other'));

-- Medians per city (city set) and over all cities (city is null), each per traffic level and overall (t is null).
drop view if exists public.fare_factors;
create view public.fare_factors as
select city, app, product, t, count(*)::int as n,
       round(percentile_cont(0.5) within group (order by paid / est)::numeric, 3)::real as f
from public.fares
where created_at > now() - interval '45 days'
group by grouping sets ((city, app, product, t), (city, app, product), (app, product, t), (app, product))
having count(*) >= 3;

grant select on public.fare_factors to anon;

-- ---------- Visit counter ----------
-- One row per opening of the site: the day (Riyadh time), whether this phone is new today, and where the visit came
-- from (tiktok.com, google.com, app, direct, or ?src=… on a shared link). No IP, no location, no device id.
create table if not exists public.visits (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  day        date not null default (now() at time zone 'Asia/Riyadh')::date,
  new        boolean not null default true,
  src        text not null default 'direct' check (char_length(src) between 1 and 40)
);
alter table public.visits enable row level security;
drop policy if exists "anyone can add a visit" on public.visits;
create policy "anyone can add a visit" on public.visits for insert to anon with check (true);
revoke select, update, delete on public.visits from anon, authenticated;
grant insert on public.visits to anon;

-- For the owner only (Table Editor): per day, openings and people (phones new that day), newest first.
create or replace view public.visits_daily with (security_invoker = true) as
select day, count(*)::int as openings, count(*) filter (where new)::int as people
from public.visits group by day order by day desc;
-- Where people came from in the last 30 days.
create or replace view public.visits_sources with (security_invoker = true) as
select src, count(*) filter (where new)::int as people, count(*)::int as openings
from public.visits where day > (now() at time zone 'Asia/Riyadh')::date - 30
group by src order by people desc;
revoke all on public.visits_daily, public.visits_sources from anon, authenticated;

-- ---------- More cities (Makkah, Madinah, Dammam/Khobar/Dhahran) ----------
alter table public.fares drop constraint if exists fares_city_check;
alter table public.fares add constraint fares_city_check
  check (city in ('riyadh','jeddah','makkah','madinah','dammam','abha','other'));

-- ---------- Eco Ride ----------
alter table public.fares drop constraint if exists fares_app_check;
alter table public.fares add constraint fares_app_check
  check (app in ('uber','careem','bolt','jeeny','kaiian','sama','ecoride'));

-- Accuracy (optional, for the owner only: not granted to anon): how far our starting estimate (est) is from the
-- price people saw (paid), per city, app and product, over the last 45 days. avg_pct > 0 means we estimate too low.
-- Read it in Supabase → Table Editor → fare_accuracy, or: select * from public.fare_accuracy;
create or replace view public.fare_accuracy as
  select city, app, product, count(*) as n,
         round(avg((paid - est) / est * 100)::numeric, 1)            as avg_pct,
         round(avg(abs(paid - est) / est * 100)::numeric, 1)         as avg_abs_pct,
         round(100.0 * avg((abs(paid - est) / est <= 0.15)::int), 0) as within_15_pct
  from public.fares
  where created_at > now() - interval '45 days'
  group by city, app, product
  order by n desc;
revoke all on public.fare_accuracy from anon, authenticated;


-- ---------- Order counter (presses of «اطلب») ----------
-- One row per press: the app, product, city, day (Riyadh time) and whether it was the cheapest shown.
-- No trip, no place, no price, no device id. For the monthly report to partner apps.
create table if not exists public.clicks (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  day        date not null default (now() at time zone 'Asia/Riyadh')::date,
  app        text not null check (char_length(app) between 1 and 20),
  product    text not null default '' check (char_length(product) <= 40),
  city       text not null default 'other' check (char_length(city) <= 20),
  cheapest   boolean not null default false
);
alter table public.clicks enable row level security;
drop policy if exists "anyone can add a click" on public.clicks;
create policy "anyone can add a click" on public.clicks for insert to anon with check (true);
revoke select, update, delete on public.clicks from anon, authenticated;
grant insert on public.clicks to anon;

-- For the owner only: presses per month and app (how many were the cheapest), newest month first.
create or replace view public.clicks_monthly with (security_invoker = true) as
select to_char(day, 'YYYY-MM') as month, app, count(*)::int as orders,
       count(*) filter (where cheapest)::int as when_cheapest,
       count(distinct city)::int as cities
from public.clicks group by 1, 2 order by 1 desc, orders desc;
revoke all on public.clicks_monthly from anon, authenticated;

-- ---------- Contact box (menu → «تواصل معنا») ----------
-- What the person wrote, its kind and the time, plus a phone or email only if they chose to leave one for a reply.
-- Anyone can send; only the owner can read (Table Editor → messages).
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind       text not null default 'ask' check (kind in ('ask', 'idea', 'price', 'bug')),
  body       text not null check (char_length(btrim(body)) between 3 and 500),
  contact    text not null default '' check (char_length(contact) <= 80)
);
alter table public.messages enable row level security;
create policy "anyone can send a message" on public.messages for insert to anon with check (true);
revoke all on public.messages from anon, authenticated;
grant insert on public.messages to anon;
