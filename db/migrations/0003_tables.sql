-- 0003_tables.sql
-- Tablas principales. Ver docs/02 §6.3.

create table admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  totp_secret_enc text, -- cifrado con TOTP_ENC_KEY; null hasta enrolar
  totp_enabled boolean not null default false,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references admin_users (id) on delete cascade,
  token_hash text not null unique, -- sha256 del token de la cookie
  mfa_passed boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  last_seen timestamptz not null default now()
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  geom geography (Point, 4326) not null,
  crime_type crime_type not null,
  stolen_item stolen_item not null,
  modus modus not null,
  place_type place_type not null,
  offenders offenders_count not null default 'no_sabe',
  violence violence_level not null,
  occurred_on date not null,
  time_band time_band not null,
  denounced denounced_status not null default 'no',
  source report_source not null default 'citizen',
  source_url text,
  status report_status not null default 'visible',
  confirmations int not null default 0,
  flags int not null default 0,
  reporter_hash text, -- se purga a los 7 dias; NUNCA se expone
  admin_note text check (char_length(admin_note) <= 500),
  created_by uuid references admin_users (id),
  updated_by uuid references admin_users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint press_requires_url check (source <> 'press' or source_url is not null),
  constraint source_url_https check (source_url is null or source_url ~ '^https://')
);

create index reports_geom_gix on reports using gist (geom);
create index reports_date_idx on reports (occurred_on desc) where status = 'visible';
create index reports_status_ix on reports (status, created_at desc);

create table report_votes (
  report_id uuid not null references reports (id) on delete cascade,
  kind vote_kind not null,
  voter_hash text not null, -- se purga a los 7 dias
  created_at timestamptz not null default now(),
  primary key (report_id, voter_hash)
);

create table app_settings (
  -- una sola fila
  id boolean primary key default true check (id),
  reporting_enabled boolean not null default true,
  voting_enabled boolean not null default true,
  banner_text text check (char_length(banner_text) <= 200),
  flag_threshold int not null default 3,
  max_reports_per_day int not null default 5,
  max_votes_per_day int not null default 30,
  max_days_back int not null default 30
);

insert into app_settings default values;

create table takedown_requests (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references reports (id) on delete set null,
  reason takedown_reason not null,
  contact_email text check (char_length(contact_email) <= 120), -- opcional; solo admin
  status takedown_status not null default 'open',
  resolution_note text check (char_length(resolution_note) <= 500),
  requester_hash text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references admin_users (id)
);

create table auth_attempts (
  -- limitar intentos de login por huella
  hash text not null,
  at timestamptz not null default now()
);

create index auth_attempts_ix on auth_attempts (hash, at desc);

create table admin_audit_log (
  id bigint generated always as identity primary key,
  actor uuid not null references admin_users (id),
  action text not null, -- create | update | delete | status | resolve | settings | login...
  table_name text not null,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
