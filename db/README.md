# Base de datos (local)

Este proyecto usa **PostgreSQL + PostGIS locales** (sin Docker). Hay dos bases:

- `mapa_hurtos_dev`: desarrollo.
- `mapa_hurtos_test`: pruebas (se limpia/recrea desde tests/scripts).

## Roles

| Rol                       | Uso                                    | Permisos                              |
| ------------------------- | -------------------------------------- | ------------------------------------- |
| `postgres` (superusuario) | bootstrap y extensiones                | administración                        |
| `mapa_owner`              | migraciones y scripts de mantenimiento | dueño de objetos                      |
| `mapa_app`                | la API en runtime                      | permisos mínimos (ver `docs/02` §6.5) |

**Nunca** uses `postgres` ni `mapa_owner` como conexión de la API.

## 1) Bootstrap (una sola vez)

El archivo `db/bootstrap.sql` crea los roles y las dos bases. Lo ejecuta el usuario como superusuario.

1. Elegí **dos contraseñas distintas y largas** (una para `mapa_owner`, otra para `mapa_app`).
2. Guardalas en tu gestor de contraseñas. **No las pegues en el chat ni las subas a Git.**
3. Abrí PowerShell y corré (reemplazá los valores entre comillas; mantené las comillas simples dentro de las dobles para que psql reciba el literal):

```powershell
psql -U postgres -v owner_pw="'TU_CLAVE_OWNER'" -v app_pw="'TU_CLAVE_APP'" -f db/bootstrap.sql
```

Si `psql` pide la contraseña de `postgres`, es la que definiste al instalar PostgreSQL.

## 2) Habilitar extensiones (en cada base)

Conectado como superusuario, corré esto en **cada** base:

```powershell
psql -U postgres -d mapa_hurtos_dev -c "create extension if not exists postgis; create extension if not exists pgcrypto;"
psql -U postgres -d mapa_hurtos_test -c "create extension if not exists postgis; create extension if not exists pgcrypto;"
```

## 3) Completar `.env` (local, sin compartir)

Copiá `.env.example` a `.env` si todavía no existe y completá **vos** estas variables (reemplazá usuario, clave, host y puerto según tu instalación):

```env
DATABASE_URL=postgres://mapa_app:TU_CLAVE_APP@localhost:5432/mapa_hurtos_dev
DATABASE_URL_OWNER=postgres://mapa_owner:TU_CLAVE_OWNER@localhost:5432/mapa_hurtos_dev
DATABASE_URL_TEST=postgres://mapa_app:TU_CLAVE_APP@localhost:5432/mapa_hurtos_test
DATABASE_URL_OWNER_TEST=postgres://mapa_owner:TU_CLAVE_OWNER@localhost:5432/mapa_hurtos_test
```

Notas:

- `.env` ya está en `.gitignore`; antes de commitear verificá con `git status` que no aparezca.
- Si tu usuario/puerto son distintos, ajustalos.
- Los caracteres especiales en la contraseña deben ir URL-encodeados en la URL (por ejemplo `@` → `%40`).

## 4) Verificación rápida

```powershell
psql -U postgres -d mapa_hurtos_dev -c "SELECT extname, extversion FROM pg_extension WHERE extname IN ('postgis','pgcrypto');"
```

Deberías ver `postgis` y `pgcrypto` listadas.

## Migraciones

Las migraciones SQL numeradas viven en `db/migrations/` y se aplican con el runner del proyecto:

```powershell
npm run db:migrate
```

Para resetear la base de test y reaplicar migraciones desde cero (solo bases cuyo nombre contenga `test`):

```powershell
npm run db:reset:test
```

`db:reset:test` exige que `postgis` y `pgcrypto` ya existan en `mapa_hurtos_test` (se crean en el paso 2 como superusuario). **Nunca** edites una migración ya aplicada: creá una nueva.
