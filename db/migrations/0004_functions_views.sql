-- 0004_functions_views.sql
-- Funciones, triggers y vistas. Ver docs/02 §6.4.

create function today_ar() returns date
language sql
stable
as $$
  select (now() at time zone 'America/Argentina/Buenos_Aires')::date
$$;

create function touch_updated_at() returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

create trigger reports_touch
before update on reports
for each row
execute function touch_updated_at();

-- Conteo de votos y paso automatico a 'pending'
create function apply_vote() returns trigger
language plpgsql
as $$
declare
  thr int;
begin
  select flag_threshold into thr from app_settings;

  update reports
  set
    confirmations = confirmations + (new.kind = 'confirm')::int,
    flags = flags + (new.kind = 'flag')::int
  where id = new.report_id;

  update reports
  set status = 'pending'
  where id = new.report_id
    and status = 'visible'
    and flags >= thr
    and flags > confirmations;

  return new;
end
$$;

create trigger votes_apply
after insert on report_votes
for each row
execute function apply_vote();

create view public_reports as
select
  id,
  st_y(geom::geometry) as lat,
  st_x(geom::geometry) as lng,
  crime_type,
  stolen_item,
  modus,
  place_type,
  offenders,
  violence,
  occurred_on,
  time_band,
  denounced,
  source,
  source_url,
  confirmations,
  greatest(
    (
      case
        when source = 'press' then 1.0
        else least(0.5 + 0.25 * confirmations, 1.25)
      end
    ) - 0.25 * flags,
    0.1
  )::real as weight
from reports
where status = 'visible';

create view public_settings as
select
  reporting_enabled,
  voting_enabled,
  banner_text
from app_settings;

-- "24 h" = p_days 1 (hoy y ayer: guardamos fecha y franja, no hora)
create function reports_in_range(
  p_days int default 30,
  p_types crime_type[] default null,
  p_band time_band default null,
  p_violence violence_level default null
) returns setof public_reports
language sql
stable
as $$
  select *
  from public_reports
  where occurred_on >= today_ar() - p_days
    and (p_types is null or crime_type = any(p_types))
    and (p_band is null or time_band = p_band)
    and (p_violence is null or violence = p_violence)
  limit 5000
$$;
