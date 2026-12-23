-- db/bootstrap.sql
-- Ejecutar UNA sola vez como superusuario (ej.: postgres).
-- Ver docs/02 §6.1 y db/README.md.
--
-- Uso (PowerShell / psql):
--   psql -U postgres -v owner_pw="'una-clave-larga'" -v app_pw="'otra-clave-larga'" -f db/bootstrap.sql
--
-- Requisitos:
-- - psql instalado y en PATH.
-- - No uses estas claves en commits ni en el chat.

create role mapa_owner login password :owner_pw;
create role mapa_app login password :app_pw;

create database mapa_hurtos_dev owner mapa_owner;
create database mapa_hurtos_test owner mapa_owner;

-- Luego, conectado a CADA base como superusuario, habilitar extensiones:
--   \c mapa_hurtos_dev
--   create extension if not exists postgis;
--   create extension if not exists pgcrypto;
--
--   \c mapa_hurtos_test
--   create extension if not exists postgis;
--   create extension if not exists pgcrypto;
--
-- (Las extensiones las crea un superusuario; el esquema lo crea mapa_owner con migraciones.)
