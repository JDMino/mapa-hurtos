-- 0001_extensions.sql
-- Extensiones requeridas. Deben existir previamente (creadas por superusuario en F2.2).
-- Esta migración solo verifica y falla con un mensaje claro si faltan.

do $$
begin
  if not exists (select 1 from pg_extension where extname = 'postgis') then
    raise exception 'Falta la extensión "postgis". Creala como superusuario: CREATE EXTENSION IF NOT EXISTS postgis;';
  end if;
  if not exists (select 1 from pg_extension where extname = 'pgcrypto') then
    raise exception 'Falta la extensión "pgcrypto". Creala como superusuario: CREATE EXTENSION IF NOT EXISTS pgcrypto;';
  end if;
end
$$;
