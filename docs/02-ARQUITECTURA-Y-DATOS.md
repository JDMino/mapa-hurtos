# 02 · Arquitectura y datos (local primero, desplegable después)

> Los fragmentos SQL y de código son **la base de lo que se implementa**: se adaptan y prueban en cada paso, no se pegan a ciegas. Verificar sintaxis y versiones contra la documentación oficial vigente.

## 1. Principios

1. **Local primero:** todo corre en la PC con Node + PostgreSQL/PostGIS ya instalados. **Sin Docker.**
2. **Portable al despliegue:** se diseña para poder subirlo después a servicios gratuitos sin reescribir (ver sección 10).
3. **El navegador nunca toca la base:** solo habla con la API en `/api`.
4. **Pocas piezas:** menos procesos = menos consumo en una PC modesta.

## 2. Stack

| Capa | Elección | Motivo |
|---|---|---|
| Frontend | React + TypeScript + Vite + Tailwind CSS | Estándar y liviano |
| Mapa | MapLibre GL JS (directo) | Heatmap nativo, open source |
| Tiles | MapTiler (capa gratuita, clave restringida por dominio). Alternativa: Protomaps | Evitar tiles públicos de OSM |
| Datos en cliente | TanStack Query + React Router | Caché y rutas (`/admin` diferido) |
| API | **Hono** + TypeScript, servidor Node (`@hono/node-server`), ejecución con `tsx` | Liviano y portable (Node o plataformas serverless) |
| Base | **PostgreSQL + PostGIS** (local) | Consultas geoespaciales |
| Driver SQL | `postgres` (porsager) o `pg`, **aislado en `lib/db.ts`** | Poder cambiarlo al desplegar |
| Validación | zod (esquemas en `packages/shared`) | Misma validación en cliente y servidor |
| Hash de contraseña | `bcryptjs` (JS puro, sin compilar) | Evita problemas de instalación en Windows |
| MFA | `otplib` (TOTP) + `qrcode` | Compatible con apps autenticadoras |
| Captcha | Cloudflare Turnstile (claves de **prueba** en local) | Gratis |
| Tests | Vitest (unit, API con `app.request()`, base de prueba); Playwright **opcional y al final** | Liviano primero |
| Calidad | ESLint + Prettier; script `npm run check` | Verificación única |

## 3. Diagrama

```
Navegador (PWA)
 ├─ Público (/)    ── GET/POST /api/* ──┐
 └─ Admin (/admin) ── cookie de sesión ─┤
                                         ▼
                           API Hono (Node, puerto 8787)
                  valida (zod) · Turnstile · límites · sesiones · MFA · auditoría
                                         │  (rol mapa_app, permisos mínimos)
                                         ▼
                        PostgreSQL + PostGIS (localhost:5432)
Dev: Vite (5173) hace proxy de /api → 8787 (mismo origen, sin CORS)
Externos: MapTiler (tiles) · Turnstile (verificación)
```

## 4. Estructura del repositorio

```
mapa-hurtos/
├─ AGENTS.md · opencode.json · .opencode/commands/
├─ docs/                       (estos documentos + prototipo)
├─ apps/
│  ├─ web/                     (Vite + React)
│  │  └─ src/{app, features/{map,filters,report,votes,takedown,about,admin}, lib, styles}
│  └─ api/
│     └─ src/
│        ├─ app.ts             (construye la app Hono; sin servidor)
│        ├─ server.ts          (entrada Node para local)
│        ├─ routes/{public,reports,votes,takedowns,admin/*}.ts
│        └─ lib/{env,db,hash,snap,turnstile,session,totp,crypto,audit,rate}.ts
├─ packages/shared/            (catálogos, tipos, esquemas zod, geocerca)
├─ db/{bootstrap.sql, migrations/, seed/}
├─ scripts/{migrate.mjs, seed.mjs, admin-create.mjs, purge.mjs}
├─ .env.example (con claves de ejemplo) · .env (ignorado)
└─ package.json (workspaces + scripts)
```

Scripts raíz esperados: `dev` (web + api), `check`, `lint`, `typecheck`, `test`, `build`, `db:migrate`, `db:seed`, `db:reset:test`, `admin:create`, `job:purge`.

## 5. Variables de entorno (`.env`, nunca en git)

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión con rol `mapa_app` (runtime) |
| `DATABASE_URL_OWNER` | Conexión con rol `mapa_owner` (migraciones y scripts) |
| `DATABASE_URL_TEST` | Conexión a base de pruebas con rol `mapa_app` (runtime/tests) |
| `DATABASE_URL_OWNER_TEST` | Conexión a base de pruebas con rol `mapa_owner` (migraciones/reset de test) |
| `HASH_PEPPER` | Pepper del hash de IP (aleatorio largo) |
| `SESSION_SECRET` | Firma/derivación de sesión |
| `TOTP_ENC_KEY` | Secreto para cifrar el secreto TOTP en la base (valor aleatorio largo; la app deriva una clave AES-256 internamente) |
| `TURNSTILE_SECRET` / `VITE_TURNSTILE_SITEKEY` | En local: claves de prueba de Cloudflare |
| `VITE_MAPTILER_KEY` | Clave de MapTiler |
| `INTERNAL_JOB_KEY` | Protege `/api/internal/purge` |
| `APP_ORIGIN` | Origen permitido (`http://localhost:5173` en local) |

`.env.example` documenta cada una **sin valores reales**. Un módulo `lib/env.ts` valida con zod al arrancar y falla con mensaje claro si falta algo.

## 6. Base de datos

### 6.1 Roles y bootstrap (lo ejecuta el usuario como superusuario, una vez: ver plan F2.2)

```sql
-- db/bootstrap.sql  (psql -U postgres -v owner_pw="'...'" -v app_pw="'...'" -f db/bootstrap.sql)
create role mapa_owner login password :owner_pw;
create role mapa_app   login password :app_pw;
create database mapa_hurtos_dev  owner mapa_owner;
create database mapa_hurtos_test owner mapa_owner;
-- Luego, conectado a cada base como superusuario:
--   \c mapa_hurtos_dev   →  create extension if not exists postgis; create extension if not exists pgcrypto;
--   \c mapa_hurtos_test  →  idem
```

`mapa_owner` crea tablas (migraciones). `mapa_app` solo recibe los permisos que figuran en 6.5.

### 6.2 Enums (migración 0002)

```sql
create type crime_type       as enum ('robo_persona','arrebato_motochorro','vehiculo','domicilio','comercio','otro');
create type stolen_item      as enum ('celular','dinero_billetera','moto','bicicleta','mochila_bolso','autopartes','otro');
create type modus            as enum ('arrebato_moto','a_pie','forzaron_acceso','descuido','entro_comercio','otro');
create type place_type       as enum ('via_publica','vehiculo_estacionado','domicilio','comercio','transporte_publico','plaza_parque');
create type offenders_count  as enum ('1','2','3_o_mas','no_sabe');
create type violence_level   as enum ('sin_violencia','con_violencia','con_arma');
create type time_band        as enum ('manana','tarde','noche');
create type denounced_status as enum ('si','no','en_tramite');
create type report_source    as enum ('citizen','press');
create type report_status    as enum ('visible','pending','hidden','deleted');
create type vote_kind        as enum ('confirm','flag');
create type takedown_reason  as enum ('datos_incorrectos','ubicacion_afecta_vivienda','soy_titular_comercio','otro');
create type takedown_status  as enum ('open','accepted','rejected');
```

### 6.3 Tablas (migración 0003)

```sql
create table admin_users (
  id               uuid primary key default gen_random_uuid(),
  email            text not null unique,
  password_hash    text not null,
  totp_secret_enc  text,                       -- cifrado con TOTP_ENC_KEY; null hasta enrolar
  totp_enabled     boolean not null default false,
  failed_attempts  int not null default 0,
  locked_until     timestamptz,
  created_at       timestamptz not null default now()
);

create table admin_sessions (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid not null references admin_users(id) on delete cascade,
  token_hash  text not null unique,            -- sha256 del token de la cookie
  mfa_passed  boolean not null default false,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  last_seen   timestamptz not null default now()
);

create table reports (
  id            uuid primary key default gen_random_uuid(),
  geom          geography(Point,4326) not null,
  crime_type    crime_type not null,
  stolen_item   stolen_item not null,
  modus         modus not null,
  place_type    place_type not null,
  offenders     offenders_count not null default 'no_sabe',
  violence      violence_level not null,
  occurred_on   date not null,
  time_band     time_band not null,
  denounced     denounced_status not null default 'no',
  source        report_source not null default 'citizen',
  source_url    text,
  status        report_status not null default 'visible',
  confirmations int not null default 0,
  flags         int not null default 0,
  reporter_hash text,                          -- se purga a los 7 días; NUNCA se expone
  admin_note    text check (char_length(admin_note) <= 500),
  created_by    uuid references admin_users(id),
  updated_by    uuid references admin_users(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint press_requires_url check (source <> 'press' or source_url is not null),
  constraint source_url_https  check (source_url is null or source_url ~ '^https://')
);
create index reports_geom_gix  on reports using gist (geom);
create index reports_date_idx  on reports (occurred_on desc) where status = 'visible';
create index reports_status_ix on reports (status, created_at desc);

create table report_votes (
  report_id  uuid not null references reports(id) on delete cascade,
  kind       vote_kind not null,
  voter_hash text not null,                    -- se purga a los 7 días
  created_at timestamptz not null default now(),
  primary key (report_id, voter_hash)
);

create table app_settings (                     -- una sola fila
  id                  boolean primary key default true check (id),
  reporting_enabled   boolean not null default true,
  voting_enabled      boolean not null default true,
  banner_text         text check (char_length(banner_text) <= 200),
  flag_threshold      int not null default 3,
  max_reports_per_day int not null default 5,
  max_votes_per_day   int not null default 30,
  max_days_back       int not null default 30
);
insert into app_settings default values;

create table takedown_requests (
  id              uuid primary key default gen_random_uuid(),
  report_id       uuid references reports(id) on delete set null,
  reason          takedown_reason not null,
  contact_email   text check (char_length(contact_email) <= 120),   -- opcional; solo admin
  status          takedown_status not null default 'open',
  resolution_note text check (char_length(resolution_note) <= 500),
  requester_hash  text,
  created_at      timestamptz not null default now(),
  resolved_at     timestamptz,
  resolved_by     uuid references admin_users(id)
);

create table auth_attempts (                    -- limitar intentos de login por huella
  hash text not null, at timestamptz not null default now()
);
create index auth_attempts_ix on auth_attempts (hash, at desc);

create table admin_audit_log (
  id         bigint generated always as identity primary key,
  actor      uuid not null references admin_users(id),
  action     text not null,                    -- create | update | delete | status | resolve | settings | login...
  table_name text not null,
  record_id  text,
  old_data   jsonb,
  new_data   jsonb,
  created_at timestamptz not null default now()
);
```

> La validación "fecha no futura / dentro de `max_days_back`" se hace en la API, no con `CHECK`.

### 6.4 Funciones, triggers y vistas (migración 0004)

```sql
create function today_ar() returns date language sql stable as
$$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

create function touch_updated_at() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
create trigger reports_touch before update on reports
  for each row execute function touch_updated_at();

-- Conteo de votos y paso automático a 'pending'
create function apply_vote() returns trigger language plpgsql as $$
declare thr int;
begin
  select flag_threshold into thr from app_settings;
  update reports set
    confirmations = confirmations + (new.kind = 'confirm')::int,
    flags         = flags         + (new.kind = 'flag')::int
  where id = new.report_id;
  update reports set status = 'pending'
  where id = new.report_id and status = 'visible'
    and flags >= thr and flags > confirmations;
  return new;
end $$;
create trigger votes_apply after insert on report_votes
  for each row execute function apply_vote();

create view public_reports as
select id, st_y(geom::geometry) as lat, st_x(geom::geometry) as lng,
       crime_type, stolen_item, modus, place_type, offenders, violence,
       occurred_on, time_band, denounced, source, source_url, confirmations,
       greatest((case when source = 'press' then 1.0
                      else least(0.5 + 0.25 * confirmations, 1.25) end) - 0.25 * flags, 0.1)::real as weight
from reports where status = 'visible';

create view public_settings as
select reporting_enabled, voting_enabled, banner_text from app_settings;

-- "24 h" = p_days 1 (hoy y ayer: guardamos fecha y franja, no hora)
create function reports_in_range(
  p_days int default 30, p_types crime_type[] default null,
  p_band time_band default null, p_violence violence_level default null
) returns setof public_reports language sql stable as $$
  select * from public_reports
  where occurred_on >= today_ar() - p_days
    and (p_types    is null or crime_type = any(p_types))
    and (p_band     is null or time_band = p_band)
    and (p_violence is null or violence = p_violence)
  limit 5000
$$;
```

### 6.5 Permisos del rol de la API (migración 0005)

```sql
revoke all on all tables in schema public from mapa_app;
grant usage on schema public to mapa_app;

grant select on public_reports, public_settings to mapa_app;
grant execute on function reports_in_range(int, crime_type[], time_band, violence_level) to mapa_app;
grant execute on function today_ar() to mapa_app;

grant select, insert, update, delete on reports to mapa_app;          -- admin y alta ciudadana
grant select, insert                  on report_votes to mapa_app;
grant select, insert, update          on takedown_requests to mapa_app;
grant select, update                  on app_settings to mapa_app;
grant select, insert, update          on admin_users to mapa_app;
grant select, insert, update, delete  on admin_sessions to mapa_app;
grant select, insert, delete          on auth_attempts to mapa_app;
grant select, insert                  on admin_audit_log to mapa_app;  -- sin UPDATE ni DELETE: inmutable
grant usage, select on all sequences in schema public to mapa_app;
```

> Las rutas públicas solo consultan `public_reports` / `reports_in_range` y **nunca** seleccionan `reporter_hash`, `admin_note`, `contact_email`.

### 6.6 Purgas programadas (`scripts/purge.mjs` y `POST /api/internal/purge`)

- Anular `reporter_hash` y `requester_hash` con más de 7 días.
- Purgar huella de votos viejos (> 7 días): se eliminan filas de `report_votes` (el `voter_hash` es NOT NULL y parte de la PK; los contadores ya quedaron materializados en `reports`).
- Anular `contact_email` de bajas cerradas (`accepted`/`rejected`) con `resolved_at` de más de 90 días.
- Borrar sesiones vencidas y `auth_attempts` de más de 1 día.
Local: ejecución manual con `npm run job:purge`. Online: programada (ver sección 10).

## 7. API: endpoints

Todo bajo `/api`. Respuestas JSON. Errores genéricos y consistentes (`{ "error": "codigo" }`).

**Públicos**

| Método y ruta | Descripción |
|---|---|
| `GET /api/health` | Estado |
| `GET /api/settings` | `public_settings` (banner, reportes/votos habilitados) |
| `GET /api/reports?dias&tipos&franja&violencia` | Lista (≤ 5000) desde `reports_in_range` |
| `POST /api/reports` | Crea reporte (Turnstile) |
| `POST /api/reports/:id/vote` | `{ kind }` (Turnstile) |
| `POST /api/takedowns` | `{ report_id?, reason, contact_email? }` (Turnstile) |

**Admin** (cookie de sesión + MFA cumplido, salvo login/MFA)

| Método y ruta | Descripción |
|---|---|
| `POST /api/admin/login` | Email + contraseña → sesión parcial (si hay MFA, exige paso siguiente) |
| `POST /api/admin/mfa/verify` | Código TOTP → sesión completa |
| `POST /api/admin/mfa/enroll` / `confirm` | Generar secreto + QR / confirmar con un código |
| `POST /api/admin/logout` · `GET /api/admin/me` | Sesión |
| `POST /api/admin/password` | Cambiar contraseña |
| `GET /api/admin/stats` | Métricas del dashboard |
| `GET /api/admin/reports` | Listado con filtros y paginación |
| `GET/PUT /api/admin/reports/:id` | Ver / editar (incluye ubicación con snap) |
| `POST /api/admin/reports` | Alta manual (prensa) |
| `POST /api/admin/reports/status` | Cambio de estado en lote |
| `DELETE /api/admin/reports/:id` | Borrado definitivo |
| `GET /api/admin/takedowns` · `POST /api/admin/takedowns/:id/resolve` | Bajas |
| `GET/PUT /api/admin/settings` | Configuración |
| `GET /api/admin/audit` | Auditoría |
| `GET /api/admin/export.csv` | Exportación sin hashes |

**Interno:** `POST /api/internal/purge` con cabecera `X-Internal-Key`.

### Reglas transversales de la API
- zod en cada entrada; límite de tamaño de cuerpo; respuestas con cabeceras de seguridad.
- Verificar `Origin`/`Host` en métodos que modifican; cookie `httpOnly`, `SameSite=Strict`, `Secure` en producción.
- **No registrar** IP ni cuerpos en logs. La IP solo se usa para calcular el hash y verificar Turnstile.
- Cada acción de admin escribe en `admin_audit_log` **dentro de la misma transacción**.
- Login: bloqueo temporal tras N fallos por cuenta y por huella; mensajes que no revelan si el email existe.
- Sesión: token aleatorio de 32 bytes; se guarda su `sha256`; vencimiento corto (ej. 8 h) y renovación por actividad.

### Flujo de `POST /api/reports`
1. zod → 2. `reporting_enabled` (503 si no) → 3. Turnstile → 4. hash `HMAC-SHA256(HASH_PEPPER, ip + '|' + today_ar)` y límite diario (429) → 5. geocerca (422) → 6. `occurred_on` desde `occurred_when` (≤ `max_days_back`) → 7. **snap** `round(v / 0.0005) * 0.0005` → 8. insert → `201 { id }`.

Cuerpo de ejemplo:
```json
{ "turnstileToken": "string", "crime_type": "robo_persona", "stolen_item": "celular",
  "modus": "a_pie", "place_type": "via_publica", "offenders": "2", "violence": "sin_violencia",
  "occurred_when": "ayer", "time_band": "noche", "denounced": "no",
  "lat": -27.4606, "lng": -58.9839 }
```

## 8. Mapa (referencia)
- Centro aprox. `[-58.9839, -27.4606]` (lng, lat), zoom ~12; `maxBounds` = geocerca + margen.
- Fuente GeoJSON desde `GET /api/reports`. Capa `heatmap` con `weight` desde `["get","weight"]`, intensidad y radio por zoom; capa `circle` desde zoom ~14 (color + forma por tipo); popup con campos y acciones (Confirmar / Marcar / Solicitar baja).
- Reportes `press`: marcador distinto y enlace a la fuente. Atribución de tiles/OSM visible. Modo oscuro y `prefers-reduced-motion`.
- Filtros en la URL: `?dias=30&tipos=a,b&franja=noche&violencia=con_arma&vista=calor`.

## 9. Pruebas

| Nivel | Qué | Herramienta |
|---|---|---|
| Unit | snap, geocerca, catálogos, mapeo de filtros, `occurred_when` | Vitest |
| Base de datos | permisos del rol `mapa_app`, triggers de voto, funciones, purgas (base `mapa_hurtos_test`) | Vitest |
| API | validación, límites, Turnstile (modo prueba), sesiones, MFA, auditoría, que ninguna respuesta pública incluya campos sensibles | Vitest + `app.request()` |
| Seguridad | checklist manual (plan F11) | — |
| E2E | flujo de reporte y de admin | Playwright, **opcional y al final** (pesado para una PC modesta) |
| Calidad | Lighthouse y axe | Chrome DevTools |

## 10. Camino al despliegue (decisión en F12)

Reglas de diseño que mantienen todas las opciones abiertas:
1. **API mismo origen en `/api`** (cookies `SameSite=Strict` funcionan y no hay CORS).
2. `app.ts` separado de `server.ts`: el mismo código Hono puede correr en Node o en plataformas serverless.
3. Acceso a la base **solo vía `lib/db.ts`**.
4. Sin estado en el sistema de archivos; configuración solo por variables de entorno.
5. Tareas programadas como endpoint protegido o script.

Opciones candidatas (**verificar límites y condiciones vigentes en F12**):
- **A) Cloudflare Pages + Functions** (frontend y API Hono en el mismo dominio) + **PostgreSQL gratuito con PostGIS** (por ejemplo Supabase o Neon, usados solo como base de datos).
- **B) Frontend estático + servicio Node gratuito** para la API + proxy `/api` en el mismo dominio.
Riesgos a evaluar: compatibilidad del driver SQL con el entorno elegido, pausas por inactividad, límites de solicitudes, tiles y almacenamiento, y respaldos en plan gratuito.
