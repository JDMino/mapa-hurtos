-- 0005_permissions.sql
-- Permisos del rol de la API (mapa_app). Ver docs/02 §6.5.

revoke all on all tables in schema public from mapa_app;
grant usage on schema public to mapa_app;

grant select on public_reports, public_settings to mapa_app;
grant execute on function reports_in_range(int, crime_type[], time_band, violence_level) to mapa_app;
grant execute on function today_ar() to mapa_app;

grant select, insert, update, delete on reports to mapa_app; -- admin y alta ciudadana
grant select, insert on report_votes to mapa_app;
grant select, insert, update on takedown_requests to mapa_app;
grant select, update on app_settings to mapa_app;
grant select, insert, update on admin_users to mapa_app;
grant select, insert, update, delete on admin_sessions to mapa_app;
grant select, insert, delete on auth_attempts to mapa_app;
grant select, insert on admin_audit_log to mapa_app; -- sin UPDATE ni DELETE: inmutable
grant usage, select on all sequences in schema public to mapa_app;
