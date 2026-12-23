# 04 · Estado y decisiones

> \\\*\\\*Fuente de verdad del progreso.\\\*\\\* El agente lo lee al empezar cada sesión y lo actualiza al terminar cada paso. Si otro documento lo contradice, manda este.

Última actualización: 22/12/2026 · Documentación v3 (desarrollo local con OpenCode, sin Docker, API propia)

## 1\. Entorno (completar en F0)

|Dato|Valor|
|-|-|
|Sistema operativo / shell|Windows (`win32 x64`) · PowerShell 5.1.26100.10248 (Desktop)|
|Git (versión) · identidad configurada|2.49.0.windows.1 · `JDMino <jdminogomez@gmail.com>`|
|Node.js · npm (versión)|v24.24.0 · 11.21.3 · rama 24 en LTS, ≥ 20 ✓ (parche aplicado y verificado el 21/12/2026)|
|PostgreSQL (versión) · servidor activo|18.6 (≥ 14 ✓) · servicio `postgresql-x64-18` Running, puerto 5432 en escucha y conexión `psql -U postgres` confirmada por el usuario (F0.4)|
|PostGIS disponible (versión)|3.7.0 · instalado y disponible para PG 18 (verificado: `postgis.control` con `default\\\_version = 3.7.0` y `postgis-3.dll`; consulta `pg\\\_available\\\_extensions` confirmada por el usuario)|
|VS Code|1.151.1 (x64) · extensiones ESLint, Prettier y Tailwind CSS IntelliSense instaladas (F0.9)|
|OpenCode y modelo en uso|OpenCode · modelo `opencode/big-pickle` (Big Pickle)|
|Docker|**No se usa** (PC de baja potencia)|
|Repositorio remoto|GitHub: `https://github.com/JDMino/mapa-hurtos.git` (público, rama `main`, F1.10)|
|Geocerca final validada|*(F4.2)*|
|Hosting elegido|*(F12.2)*|
|Email de contacto del proyecto|*(F9.3)*|

> No guardar acá claves, contraseñas ni secretos.

## 2\. Resumen del estado

* **Hecho:** idea validada, alcance definido, prototipo visual (`docs/referencia-prototipo.html`), documentación v3, F0.1 (inspección del entorno), F0.2 (evaluación contra mínimos), F0.4 (servidor PostgreSQL conectado por el usuario), F0.5 (PostGIS 3.7.0 disponible), F0.8 (cuentas recomendadas confirmadas), F0.9 (extensiones de VS Code verificadas), F0.10 (recomendaciones para PC modesta), F1.1 (repositorio local y primer commit), F1.2 (monorepo npm workspaces: `@mapa/web`, `@mapa/api`, `@mapa/shared`), F1.3 (dependencias y Tailwind v4 configurado), F1.4 (calidad y `npm run check` verde), F1.5 (`.env.example` y `.env` ignorado por Git), F1.6 (comandos `/siguiente`, `/verificar`, `/cerrar`), F1.7 (`GET /api/health`, proxy `/api` y "API OK"), F1.8 (test de humo con Vitest), F1.9 (commit y estado actualizado), F1.10 (repositorio remoto en GitHub creado por el usuario), F2.1 (`db/bootstrap.sql` y `db/README.md`), F2.2 (bootstrap ejecutado y `.env` completado por el usuario, confirmado), F2.3 (runner `scripts/migrate.mjs` + scripts `db:migrate`/`db:reset:test`).
* **En curso:** —
* **Próximo paso:** F2.4 (migraciones `0001`–`0005`), previo OK del usuario. Antes de correr `db:reset:test` contra `mapa_hurtos_test` hay que confirmar que las extensiones estén creadas en esa base (ver bloqueo).
* **Bloqueos:** `npm run db:reset:test` falla en este entorno porque `mapa_hurtos_test` no tiene `postgis`/`pgcrypto` instaladas (la conexión owner no tiene permiso para crearlas). Falta ejecutar el paso 2 de F2.2 en la base de test como superusuario.

## 3\. Avance por fase

* \[x] **F0** Verificación del entorno (F0.1–F0.10)
* \[x] **F1** Repositorio y esqueleto (F1.1–F1.10)
* \[ ] **F2** Base de datos local (F2.1–F2.7) — F2.1, F2.2 y F2.3 hechos
* \[ ] **F3** API base (F3.1–F3.5)
* \[ ] **F4** Mapa (F4.1–F4.8)
* \[ ] **F5** Filtros (F5.1–F5.4)
* \[ ] **F6** Reporte ciudadano (F6.1–F6.6)
* \[ ] **F7** Votos y bajas (F7.1–F7.4)
* \[ ] **F8** Panel de administración (F8.1–F8.17)
* \[ ] **F9** Contenido, legal y marca (F9.1–F9.5)
* \[ ] **F10** PWA, accesibilidad, rendimiento (F10.1–F10.4)
* \[ ] **F11** Pruebas y seguridad (F11.1–F11.6) → **Hito: MVP local**
* \[ ] **F12** Preparar el despliegue (F12.1–F12.5)
* \[ ] **F13** Despliegue gratuito (F13.1–F13.9)
* \[ ] **F14** Siembra y lanzamiento (F14.1–F14.6)
* \[ ] **F15** Portfolio (F15.1–F15.4)

Pasos hechos: F0.1, F0.2, F0.4, F0.5, F0.8, F0.9, F0.10 (F0.3, F0.6 y F0.7 no aplican), F1.1, F1.2, F1.3, F1.4, F1.5, F1.6, F1.7, F1.8, F1.9, F1.10, F2.1, F2.2, F2.3

## 4\. Registro de decisiones

|ID|Decisión|Motivo|Estado|
|-|-|-|-|
|D-001|Alcance: Gran Resistencia (Resistencia, Barranqueras, Fontana, Vilelas)|Acotar el arranque en frío|Tomada|
|D-002|Reportes anónimos, sin cuentas públicas|Menos fricción y menos datos personales|Tomada|
|D-003|**Sin texto libre**: solo campos con opciones predefinidas|Evitar datos personales y acusaciones; datos limpios|Tomada|
|D-004|Ubicación ajustada en el servidor a grilla de 0,0005° (\~50 m)|Proteger domicilios|Tomada|
|D-005|Hora como franja y fecha, no hora exacta|Reducir reidentificación|Tomada|
|D-006|Frontend: React + TS + Vite + Tailwind + MapLibre GL + TanStack Query|Estándar y liviano|Tomada|
|D-007|**Desarrollo local primero, sin Docker**; despliegue online gratuito después|PC de baja potencia|Tomada|
|D-008|**Backend propio: API Hono (TypeScript) sobre PostgreSQL + PostGIS**, reemplaza el plan inicial con Supabase local|Supabase local exige Docker; la API propia corre con lo ya instalado y es portable|Tomada|
|D-009|API siempre en `/api` y mismo origen (proxy de Vite en dev)|Cookies `SameSite=Strict` sin CORS|Tomada|
|D-010|Código de la API separado en `app.ts` (sin servidor) y `server.ts` (Node); acceso a base solo vía `lib/db.ts`|Portabilidad al despliegue|Tomada|
|D-011|La API usa el rol `mapa\\\_app` de permisos mínimos; migraciones con `mapa\\\_owner`|Defensa en profundidad|Tomada|
|D-012|Escrituras públicas solo vía API con validación, Turnstile y límites|Seguridad y antiabuso|Tomada|
|D-013|Hash de IP con pepper y rotación diaria; purga a los 7 días|Limitar abuso sin guardar IP|Tomada|
|D-014|**Un único administrador**, creado por script local, sin registro público|Superficie de ataque mínima|Tomada|
|D-015|Auth del admin propia: bcrypt + sesión en cookie `httpOnly` (token hasheado en base) + **MFA TOTP obligatorio** + bloqueo por intentos|Seguridad sin depender de Supabase Auth|Tomada|
|D-016|Panel en `/admin`, carga diferida, `noindex`, sin enlaces públicos|No pesa en el bundle público ni se indexa|Tomada|
|D-017|Borrado en dos niveles: lógico (`deleted`) y definitivo con doble confirmación|Evitar pérdidas accidentales|Tomada|
|D-018|Auditoría de acciones del admin escrita por la API en la misma transacción; el rol de la app no puede modificarla ni borrarla|Trazabilidad e inmutabilidad práctica|Tomada|
|D-019|Configuración operable desde el panel (interruptores, banner, umbrales, límites)|Reaccionar a abuso sin desplegar|Tomada|
|D-020|Moderación en dos capas: ocultamiento automático por marcas + revisión del admin|Poca carga operativa|Tomada|
|D-021|Bajas con email opcional visible solo al admin; retención 90 días tras resolver|Canal de reclamos con mínimo dato personal|Tomada|
|D-022|Reportes de prensa cargados solo por el admin, con URL de fuente, sin copiar texto ni nombres|Sembrar sin riesgo de derechos de autor ni datos personales|Tomada|
|D-023|Filtros de tiempo por fecha ("24 h" = hoy y ayer)|Guardamos fecha y franja|Tomada|
|D-024|Estado de filtros en la URL|Compartir vistas|Tomada|
|D-025|Tiles: MapTiler (capa gratuita); alternativa Protomaps|No usar tiles públicos de OSM|Tomada (verificar límites)|
|D-026|Turnstile con claves de prueba en local; reales en despliegue|Probar sin cuenta de producción|Tomada|
|D-027|Migraciones SQL con runner propio (`scripts/migrate.mjs`)|Pocas dependencias, fácil de auditar|Tomada|
|D-028|Pruebas con Vitest; Playwright opcional y al final|PC de baja potencia|Tomada|
|D-029|Trabajo con OpenCode y modelo gratuito: `AGENTS.md` corto, pasos chicos, permisos en `ask`, protocolo de tutorial|Mitigar limitaciones del modelo|Tomada|
|D-030|Hosting y base online|Depende de condiciones vigentes|**Pendiente** (F12.2)|
|D-031|Nombre definitivo del proyecto|—|**Pendiente** (F9.3)|
|D-032|Dominio propio o subdominio gratuito de la plataforma|—|**Pendiente** (F13.3)|
|D-033|TypeScript 6.0.3 (en vez del 7.1.2 de create-vite 9)|`typescript-eslint@8.77` exige `typescript <6.1.0`; mantener ESLint oficial y TS estricto|Tomada|

## 5\. Preguntas abiertas

* ¿Hay datos georreferenciados abiertos del Ministerio de Seguridad de Chaco o de la Municipalidad de Resistencia? (consultar).
* Compatibilidad del driver SQL con la plataforma de despliegue (F12.1).
* Límites vigentes de planes gratuitos: tiles, base de datos, solicitudes, pausas por inactividad (F12.1).
* Estrategia de respaldo en plan gratuito (F13.7).
* Revisión legal de Términos y Privacidad (F9.3).

## 6\. Formato para registrar el avance

```
### Sesión <fecha> — <modelo usado>
- Completado: F?.?, F?.?
- Decisiones nuevas: D-0xx ...
- Cambios en esquema / variables / endpoints: ...
- Pendientes o bloqueos: ...
- Próximo paso: F?.?
```

## 7\. Historial de la documentación

|Fecha|Cambio|
|-|-|
|20/12/2026|v1–v2: descripción, plan y administración (enfoque con Supabase y Docker)|
|20/12/2026|**v3:** desarrollo local con OpenCode y modelo gratuito, sin Docker; backend propio Hono + PostgreSQL local; auth de admin propia con MFA; plan local-first con etiquetas \[AGENTE]/\[TUTORIAL]; se agregan `AGENTS.md`, `opencode.json` y `docs/05-GUIA-OPENCODE.md`|

## 8\. Registro de sesiones

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.3)

* Completado: F2.3 (`scripts/migrate.mjs`, scripts `db:migrate` y `db:reset:test`, `db/migrations/.gitkeep`, actualización de `.env.example` y `db/README.md`).
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: se crea/usa la tabla `schema_migrations` (name PK + applied_at). Runner aplica `db/migrations/*.sql` en orden, en transacción por archivo, idempotente por nombre; usa `DATABASE_URL_OWNER` por defecto y `--url-env`/`--reset` para test. Se documenta `DATABASE_URL_OWNER_TEST` en `.env.example`.
* Pendientes o bloqueos: **bloqueo parcial para F2.6+**: `npm run db:reset:test` falla porque `mapa_hurtos_test` no tiene `postgis`/`pgcrypto` (el usuario debe ejecutar el paso de extensiones de F2.2 en la base de test como superusuario). `npm run db:migrate` (dev) sí funciona y reporta "No hay migraciones en db/migrations/"; `schema_migrations` quedó creada en `mapa_hurtos_dev`.
* Próximo paso: F2.4 (migraciones `0001`–`0005`), previo OK del usuario. Antes de F2.6 también habrá que resolver el bloqueo de extensiones en test.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.2 sync)

* Completado: F2.2 confirmado por el usuario (bootstrap ejecutado y `.env` local completado; no se verificaron secretos ni se tocaron credenciales). Repositorio local y remoto sincronizados.
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: en la DB local del usuario deben existir roles/bases/extensiones del bootstrap (no verificado por el agente). Sin cambios en código.
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F2.3 (runner de migraciones) — esperando OK del usuario.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.1)

* Completado: F2.1 (`db/bootstrap.sql` y `db/README.md` según docs/02 §6.1)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: se agregan artefactos de bootstrap (`mapa_owner`, `mapa_app`, bases `mapa_hurtos_dev`/`mapa_hurtos_test`); extensiones PostGIS/pgcrypto quedan para ejecutar en F2.2. Sin tablas ni endpoints nuevos.
* Pendientes o bloqueos: sin bloqueos. F2.2 requiere acción manual del usuario (elegir contraseñas y ejecutar bootstrap).
* Próximo paso: F2.2 [TUTORIAL] (ejecutar bootstrap y completar `.env` local).

### Cierre de sesión 22/12/2026 — OpenCode / Big Pickle

* Pasos hechos: F0.1, F0.2, F0.4, F0.5, F0.8, F0.9, F0.10 (F0.3, F0.6 y F0.7 no aplican); F1.1–F1.10 completos.
* Decisiones nuevas: ninguna en el cierre (D-033 registrada en F1.4: TypeScript 6.0.3 por compatibilidad con typescript-eslint).
* Cambios en esquema / variables / endpoints: `GET /api/health` → `{"status":"ok"}`; `.env.example` con variables de docs/02 §5 (valores ficticios); `.env` creado en local e ignorado por Git. Sin tablas de base todavía.
* Pendientes: F2 en adelante. Las contraseñas y secretos reales los elige y carga el usuario en su `.env` (F2.2), sin compartirlos en el chat.
* Bloqueos: ninguno.
* Próximo paso: F2.1 (`db/bootstrap.sql` y `db/README.md`), previo OK del usuario.
* Verificación del cierre: `npm run check` verde (lint, typecheck, 1 test, build); `git status` limpio; `.env` ignorado y no rastreado; sin secretos en commits.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.10)

* Completado: F1.10 (el usuario creó el repo público `JDMino/mapa-hurtos` y subió `main`; cierre de F1)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. Verificado `git remote -v` → `https://github.com/JDMino/mapa-hurtos.git` y `git status` limpio. Usuario pidió **no avanzar a F2 todavía**.
* Próximo paso: F2.1 (previo OK del usuario)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.8 y F1.9)

* Completado: F1.8 (`apps/api/src/app.test.ts` con `app.request('/api/health')`) y F1.9 (commit + estado)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. `npm run check` verde (1 test pasado). Nota: el criterio "API OK en el navegador" se verificó por respuestas HTTP del proxy y la página, no abriendo visualmente el navegador.
* Próximo paso: F1.10 \[TUTORIAL] (opcional) repositorio remoto en GitHub

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.7)

* Completado: F1.7 (`GET /api/health`, proxy `/api` → 8787 en Vite, página con "API OK", `npm run dev` levanta ambos)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: endpoint nuevo `GET /api/health` → `{"status":"ok"}`.
* Pendientes o bloqueos: sin bloqueos. Verificación real: `npm run check` verde; `npm run dev` + peticiones HTTP a `http://localhost:8787/api/health`, `http://localhost:5173/api/health` (ambas 200 `{"status":"ok"}`) y `http://localhost:5173/` (200, título correcto).
* Próximo paso: F1.8 (test de humo de la API)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.6)

* Completado: F1.6 (`.opencode/commands/{siguiente,verificar,cerrar}.md` según docs/05 §5)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. `npm run check` verde.
* Próximo paso: F1.7 ("Hola mundo" de punta a punta)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.5)

* Completado: F1.5 (`.env.example` con todas las variables de docs/02 §5; `.env` creado como copia y verificado ignorado)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: se documentan las variables de entorno en `.env.example` (valores ficticios); aún no hay valores reales cargados.
* Pendientes o bloqueos: sin bloqueos. `git status` muestra solo `.env.example`; `git check-ignore -v .env` confirma `.gitignore:10`. `npm run check` verde.
* Próximo paso: F1.6 (comandos de OpenCode)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.4)

* Completado: F1.4 (ESLint 10 + typescript-eslint 8.77 + react-hooks, Prettier 3.10, `.editorconfig`, scripts raíz y `npm run check`)
* Decisiones nuevas: D-033 (TypeScript 6.0.3 por compatibilidad con typescript-eslint)
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. Verificación: `npm run check` verde (lint, typecheck, test sin archivos aún, build) y `npm run format:check` verde.
* Próximo paso: F1.5 (`.env.example` y `.env`)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.3)

* Completado: F1.3 (dependencias de web, api y raíz; Tailwind 4.3.5 con plugin oficial de Vite)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. Nota técnica: `otplib@13.6.0` usa API funcional (`generateSecret`, `generate`, `verify`, `generateURI`), no `authenticator` de versiones anteriores; se usará esa API en F8.2. Verificación: `npm run build -w @mapa/web` OK e imports de todas las dependencias OK. `npm run check` aún no existe (F1.4).
* Próximo paso: F1.4 (calidad)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.2)

* Completado: F1.2 (workspaces `@mapa/web`, `@mapa/api`, `@mapa/shared`; Vite 8.4.5 + React 19.3.1 + Hono 5.0.5 + TS 7.1.2)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. Verificación: build de `@mapa/web` OK, typecheck de `@mapa/api` y `@mapa/shared` OK, import de `@mapa/shared` desde `tsx` OK. `npm run check` aún no existe (F1.4).
* Próximo paso: F1.3 (dependencias)

### Sesión 22/12/2026 — OpenCode / Big Pickle (F1.1)

* Completado: F1.1 (`git init -b main`, `.gitignore`, primer commit con `AGENTS.md`, `opencode.json` y `docs/`)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos
* Próximo paso: F1.2 (monorepo con npm workspaces)

### Sesión 22/12/2026 — OpenCode / Big Pickle

* Completado: F0.8, F0.9, F0.10 (cierre de F0)
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. Aún no hay repo Git (F1.1), por eso no hay commit de la F0.
* Próximo paso: F1.1 (previo OK del usuario)

### Sesión 21/12/2026 — OpenCode / Big Pickle

* Completado: F0.1, F0.2
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: —
* Pendientes o bloqueos: sin bloqueos. El usuario actualizó Node 24.14.1 → 24.24.0 (npm 11.21.3); verificado con `node -v`, `npm -v` y `Get-Command node`. El directorio aún no es repo Git (F1.1), por eso estos pasos no tienen commit. F0.4 confirmado por el usuario (servicio `postgresql-x64-18` Running, puerto 5432 en escucha). F0.5 confirmado: PostGIS 3.7.0 disponible (`postgis.control` y `postgis-3.dll` en `D:\\\\Program Files\\\\PostgreSQL\\\\18`).
* Próximo paso: F0.8 (cuentas recomendadas)

