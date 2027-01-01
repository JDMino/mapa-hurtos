# 04 · Estado y decisiones

> **Fuente de verdad del progreso.** El agente lo lee al empezar cada sesión y lo actualiza al terminar cada paso. Si otro documento lo contradice, manda este.

Última actualización: 01/01/2027 · Documentación v3 (desarrollo local con OpenCode, sin Docker, API propia). F6 y F7 cerradas y confirmadas visualmente; F8.1–F8.9 completos (auth de API, MFA TOTP, script local de creación del único admin, activación real del MFA, rutas protegidas del front, dashboard inicial, cola de moderación, listado de reportes y edición de reporte) con F8.6–F8.8 confirmados visualmente y F8.9 pendiente de confirmación visual. Verificación verde.

## 1\. Entorno (completar en F0)

|Dato|Valor|
|-|-|
|Sistema operativo / shell|Windows (`win32 x64`) · PowerShell 5.1.26100.10248 (Desktop)|
|Git (versión) · identidad configurada|2.49.0.windows.1 · `JDMino <jdminogomez@gmail.com>`|
|Node.js · npm (versión)|v24.24.0 · 11.21.3 · rama 24 en LTS, ≥ 20 ✓ (parche aplicado y verificado el 21/12/2026)|
|PostgreSQL (versión) · servidor activo|18.6 (≥ 14 ✓) · servicio `postgresql-x64-18` Running, puerto 5432 en escucha y conexión `psql -U postgres` confirmada por el usuario (F0.4)|
|PostGIS disponible (versión)|3.7.0 · instalado y disponible para PG 18 (verificado: `postgis.control` con `default_version = 3.7.0` y `postgis-3.dll`; consulta `pg_available_extensions` confirmada por el usuario)|
|VS Code|1.151.1 (x64) · extensiones ESLint, Prettier y Tailwind CSS IntelliSense instaladas (F0.9)|
|OpenCode y modelo en uso|OpenCode · modelo `opencode/deepseek-v4.1-flash-free` (DeepSeek V4.1 Flash 1214 Free)|
|Docker|**No se usa** (PC de baja potencia)|
|Repositorio remoto|GitHub: `https://github.com/JDMino/mapa-hurtos.git` (público, rama `main`, F1.10)|
|Geocerca final validada|bbox `minLng -59.08, maxLng -58.875, minLat -27.545, maxLat -27.378`; centro `-58.9775, -27.4615`; zoom 12; `maxBounds` = bbox + 0,01° (F4.2, ajustada tras validación visual del usuario: cubre Resistencia, Barranqueras, Fontana y Puerto Vilelas con ~0,6 km de margen y excluye Puerto Tirol y Corrientes Capital)|
|Hosting elegido|*(F12.2)*|
|Email de contacto del proyecto|*(F9.3)*|

> No guardar acá claves, contraseñas ni secretos.

## 2\. Resumen del estado

* **Hecho:** idea validada, alcance definido, prototipo visual (`docs/referencia-prototipo.html`), documentación v3, F0 completo, F1 completo (repo/workspaces/calidad/env/health test/remoto GitHub), F2 completo (bootstrap, migraciones 0001–0005, seed, tests DB, purge), F3 completo (`env.ts`+`db.ts`, middlewares de seguridad/origin/body-limit/errores, `packages/shared` con catálogos+zod+geo/snap, `GET /api/settings` y `GET /api/reports` con filtros validados y lista blanca, tests API), F4 completo (`MapView` en MapLibre, geocerca ajustada, hook `useReports(filters)`, calor/puntos con popup, selector de vista, leyenda/aviso, estados/banner y botón "mi ubicación"), F5 completo (F5.1–F5.4: filtros y vista en la URL, UI mobile first, tests de mapeo y botón "copiar enlace"), F6.1 completo (claves de prueba de Turnstile cargadas en `.env` por el usuario), F6.2 completo (`POST /api/reports` con flujo completo de `docs/02` §7 y tests) y F6.3 completo (UI del reporte: selección de ubicación, hoja inferior con catálogos, widget Turnstile y confirmación, validada visualmente por el usuario), y F6.4 completo (mensajes claros y recuperación ante 429, 503, 422 y fallos de red, validado visualmente), y F6.5 completo (aviso de reportes parecidos a ≤ 100 m en las últimas 24 h con sugerencia de confirmar los existentes, validado visualmente), y F6.6 completo (tests de API con DB falsa y tests de integración contra `mapa_hurtos_test`), y F7.1 completo (`POST /api/reports/:id/vote` con `voting_enabled`, hash diario de IP, límite diario y unicidad por reporte+huella; botones Confirmar/Marcar en el popup con Turnstile y recuerdo local UX), y F7.2 completo (tests contra DB real de conteos, pesos de `public_reports` y paso a `pending` al alcanzar el umbral de marcas, más rango completo de peso en el heatmap), y F7.3 completo (`POST /api/takedowns` con Turnstile, límite diario por huella y email opcional; hoja "Solicitar baja" desde el popup y desde el overlay), y F7.4 completo (tests de límite diario de bajas y de no exposición del email en rutas y vistas públicas; `fileParallelism: false` en Vitest para evitar carreras sobre `app_settings`), y F8.1 completo (`POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`, `requireAdmin`; sesión parcial hasta MFA, hash HMAC-SHA256 con `SESSION_SECRET`, bloqueo por cuenta y por huella y auditoría de login/logout en la misma transacción), y F8.2 completo (`POST /api/admin/mfa/enroll`, `confirm` y `verify`; TOTP v13, QR y secreto cifrado AES-256-GCM con clave derivada de `TOTP_ENC_KEY`, límite de códigos por huella y auditoría), y F8.3 completo (`scripts/admin-create.mjs` + `npm run admin:create`: prompt con ocultamiento en TTY, validación de email y fortaleza, bcrypt 12 rondas, alta única y auditoría), y F8.4 completo (administrador único creado y MFA TOTP activado y verificado en `mapa_hurtos_dev`: `totp_enabled = true`, secreto cifrado, respaldo guardado por el usuario), y F8.5 completo (rutas `/admin/*` en el front con React Router, guarda por `/api/admin/me`, redirección a `/admin/login`, pantalla de acceso denegado y `noindex`; módulo admin con carga diferida), y F8.6 completo (`GET /api/admin/stats` protegido con `requireAdmin`: totales excluyendo `deleted`, creados en las últimas 24 h, pendientes, marcados con `flags > 0`, bajas abiertas y desglose completo por tipo y fuente; `AdminHomePage` muestra tarjetas, barras y estados de carga/error), y F8.7 completo (`GET /api/admin/reports?status=…` con lista blanca de campos y `POST /api/admin/reports/status` para aprobar/ocultar/eliminar en lote, con `for update` y auditoría `status` por reporte en la misma transacción; `/admin/moderacion` muestra mapa MapLibre con los `pending`, tarjetas con catálogos, selección múltiple, acciones individuales y en lote, y estados de carga/error), y F8.8 completo (`GET /api/admin/reports` ampliado con filtros `status`, `tipo`, `source`, `from`/`to` sobre `occurred_on` (fechas ISO validadas), búsqueda parcial por ID (`q`), paginación (`page`, `pageSize` hasta 100) y respuesta `{ items, total, page, pageSize, totalPages }`; `/admin/reportes` con formulario de filtros, rango de fechas, búsqueda por ID, lista paginada, selección de toda la página y acciones masivas Aprobar/Ocultar/Eliminar con confirmación y auditoría; nueva etiqueta `REPORT_STATUS_LABELS` en `packages/shared`; ajuste pedido por el usuario: la barra de selección incluye "Ver en mapa", que abre un mapa con los reportes de la página, resalta los tildados, enfoca el primero y permite tildar tocando un punto), y F8.9 completo (`GET/PUT /api/admin/reports/:id` protegidos con sesión + MFA: vista del reporte sin hashes ni emails y edición de todos los campos de catálogo, estado, nota interna (máx. 500, vacía → null) y ubicación con validación de geocerca y snap a 0,0005°; fecha no futura; transacción con `for update`, `updated_by` y auditoría `update` con antes/después; front `/admin/reportes/:id` con formulario completo, mapa `AdminReportEditMap` de carga diferida para mover el punto con snap y enlace "Editar reporte" en el listado).
* **En curso:** —
* **Decisiones nuevas en esta sesión:** ninguna (vigentes D-001–D-029 y D-033; D-030–D-032 pendientes para F12/F13).
* **Pendientes:** F8.10–F15. Todas las validaciones visuales de F4–F8.8 confirmadas por el usuario (incluido F7 completo y F8.6–F8.8: login/panel, dashboard, cola de moderación y listado de reportes con "Ver en mapa"). Falta confirmación visual de F8.9 (edición de reporte y mapa para mover la ubicación).
* **Próximo paso:** F8.10 [AGENTE] (eliminación: borrado lógico con "restaurar" y borrado definitivo con doble confirmación), previo OK del usuario.
* **Bloqueos:** ninguno

## 3\. Avance por fase

* [x] **F0** Verificación del entorno (F0.1–F0.10)
* [x] **F1** Repositorio y esqueleto (F1.1–F1.10)
* [x] **F2** Base de datos local (F2.1–F2.7) — completa
* [x] **F3** API base (F3.1–F3.5) — completa
* [x] **F4** Mapa (F4.1–F4.8) — completa
* [x] **F5** Filtros (F5.1–F5.4) — completa
* [x] **F6** Reporte ciudadano (F6.1–F6.6) — completa
* [x] **F7** Votos y bajas (F7.1–F7.4) — completa
* [ ] **F8** Panel de administración (F8.1–F8.17)
* [ ] **F9** Contenido, legal y marca (F9.1–F9.5)
* [ ] **F10** PWA, accesibilidad, rendimiento (F10.1–F10.4)
* [ ] **F11** Pruebas y seguridad (F11.1–F11.6) → **Hito: MVP local**
* [ ] **F12** Preparar el despliegue (F12.1–F12.5)
* [ ] **F13** Despliegue gratuito (F13.1–F13.9)
* [ ] **F14** Siembra y lanzamiento (F14.1–F14.6)
* [ ] **F15** Portfolio (F15.1–F15.4)

Pasos hechos: F0.1, F0.2, F0.4, F0.5, F0.8, F0.9, F0.10 (F0.3, F0.6 y F0.7 no aplican), F1.1, F1.2, F1.3, F1.4, F1.5, F1.6, F1.7, F1.8, F1.9, F1.10, F2.1, F2.2, F2.3, F2.4, F2.5, F2.6, F2.7, F3.1, F3.2, F3.3, F3.4, F3.5, F4.1, F4.2, F4.3, F4.4, F4.5, F4.6, F4.7, F4.8, F5.1, F5.2, F5.3, F5.4, F6.1, F6.2, F6.3, F6.4, F6.5, F6.6, F7.1, F7.2, F7.3, F7.4, F8.1, F8.2, F8.3, F8.4, F8.5, F8.6, F8.7, F8.8, F8.9

## 4\. Registro de decisiones

|ID|Decisión|Motivo|Estado|
|-|-|-|-|
|D-001|Alcance: Gran Resistencia (Resistencia, Barranqueras, Fontana, Vilelas)|Acotar el arranque en frío|Tomada|
|D-002|Reportes anónimos, sin cuentas públicas|Menos fricción y menos datos personales|Tomada|
|D-003|**Sin texto libre**: solo campos con opciones predefinidas|Evitar datos personales y acusaciones; datos limpios|Tomada|
|D-004|Ubicación ajustada en el servidor a grilla de 0,0005° (~50 m)|Proteger domicilios|Tomada|
|D-005|Hora como franja y fecha, no hora exacta|Reducir reidentificación|Tomada|
|D-006|Frontend: React + TS + Vite + Tailwind + MapLibre GL + TanStack Query|Estándar y liviano|Tomada|
|D-007|**Desarrollo local primero, sin Docker**; despliegue online gratuito después|PC de baja potencia|Tomada|
|D-008|**Backend propio: API Hono (TypeScript) sobre PostgreSQL + PostGIS**, reemplaza el plan inicial con Supabase local|Supabase local exige Docker; la API propia corre con lo ya instalado y es portable|Tomada|
|D-009|API siempre en `/api` y mismo origen (proxy de Vite en dev)|Cookies `SameSite=Strict` sin CORS|Tomada|
|D-010|Código de la API separado en `app.ts` (sin servidor) y `server.ts` (Node); acceso a base solo vía `lib/db.ts`|Portabilidad al despliegue|Tomada|
|D-011|La API usa el rol `mapa_app` de permisos mínimos; migraciones con `mapa_owner`|Defensa en profundidad|Tomada|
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
|D-025|Tiles: MapTiler (capa gratuita); alternativa Protomaps|No usar tiles públicos de OSM|Tomada (clave local F4.1: estilos `dataviz-v4` claro / `dataviz-v4-dark` oscuro; restricción por dominio `localhost` y `127.0.0.1`)|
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
|20/12/2026|**v3:** desarrollo local con OpenCode y modelo gratuito, sin Docker; backend propio Hono + PostgreSQL local; auth de admin propia con MFA; plan local-first con etiquetas [AGENTE]/[TUTORIAL]; se agregan `AGENTS.md`, `opencode.json` y `docs/05-GUIA-OPENCODE.md`|

## 8\. Registro de sesiones

### Sesión 01/01/2027 — OpenCode / DeepSeek V4.1 Flash (F8.9)

* El usuario pidió seguir la rutina de inicio y ejecutar el próximo paso pendiente (F8.9).
* Completado: F8.9 [AGENTE]. API `apps/api/src/routes/admin/reports.ts`: nuevos `GET /api/admin/reports/:id` y `PUT /api/admin/reports/:id` (exigen sesión + MFA). El GET devuelve el reporte con ubicación, catálogos y `admin_note` (sin hashes ni emails), con 400 `invalid_id` y 404 `not_found`. El PUT valida enums de catálogo, estado (`REPORT_STATUSES`), `admin_note` (recorta espacios, vacía → null, máx. 500), `occurred_on` ISO no futura (422 `invalid_date`), geocerca (422 `outside_geofence`) y ajusta la ubicación con `snapPoint` a grilla de 0,0005°; dentro de una transacción bloquea la fila (`for update`), actualiza los campos y `updated_by`, y audita `update` con `old_data`/`new_data` de los campos editables (sin `reporter_hash`).
* Front: `adminApi.ts` suma `getAdminReport`, `updateAdminReport`, `AdminReportUpdateInput` y `normalizeAdminNote`; `AdminReportEditPage` en `/admin/reportes/:id` (enlace "Editar reporte" en cada fila del listado) con campos de catálogo, fecha, estado, nota interna y mapa `AdminReportEditMap` (carga diferida) para mover el punto con snap y validación de geocerca en el cliente; estados de carga/error, mensajes de éxito/error y acciones que invalidan reportes y estadísticas al guardar.
* Tests: `apps/api/src/routes/adminReportEdit.test.ts` nuevo (5: sesión/MFA, GET/404/id, validaciones y rechazos, edición con snap y auditoría, 404 al editar inexistente), `tests/adminReports.db.test.ts` ampliado con la edición real contra `mapa_hurtos_test` (GET/PUT, snap, `updated_by`, auditoría, rechazos y `reporter_hash` intacto) y `apps/web/src/features/admin/adminApi.test.ts` ampliado (4: nota normalizada, GET codificado, PUT y error de API).
* Verificación real: `npx vitest run apps/api/src/routes/adminReportEdit.test.ts apps/web/src/features/admin/adminApi.test.ts` 11/11, `npx vitest run tests/adminReports.db.test.ts` 2/2 y `npm run check` verde (check:docs, lint, typecheck, 38 archivos / 202 tests, build con `AdminReportEditMap` en chunk aparte).
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: endpoints nuevos `GET /api/admin/reports/:id` y `PUT /api/admin/reports/:id`; sin migraciones ni variables nuevas.
* Pendientes o bloqueos: F8.10–F15; falta confirmación visual de la edición en `/admin/reportes/:id` (campos, nota, estado y mover ubicación en el mapa). Próximo paso: F8.10 [AGENTE] (eliminación lógica con "restaurar" y definitiva con doble confirmación), previo OK del usuario.
* Cierre de sesión: árbol de trabajo limpio y sin secretos (`.env` ignorado y fuera del repo); `npm run check` verde y `git push origin main` sincroniza `origin/main` con `HEAD`.

### Sesión 01/01/2027 — OpenCode / Big Pickle (F8.8)

* El usuario confirmó visualmente F8.7 y dio OK para avanzar con F8.8.
* Completado: F8.8 [AGENTE]. API `apps/api/src/routes/admin/reports.ts`: `GET /api/admin/reports` ahora acepta `status`, `tipo` (crime_type), `source`, `from`/`to` (rango inclusivo sobre `occurred_on`, fechas ISO validadas), `q` (búsqueda parcial por ID, sin distinguir mayúsculas, máx. 36), `page` y `pageSize` (1–100, 20 por defecto); responde `{ items, total, page, pageSize, totalPages }` y ordena por `created_at desc, id desc`. Parámetros inválidos devuelven 400 `invalid_query`. La cola (`/admin/moderacion`) pide `status=pending&pageSize=100`.
* Front: `packages/shared` suma `REPORT_STATUS_LABELS`; `adminApi.ts` suma `AdminReportsQuery`, `buildAdminReportsSearchParams` y `getAdminReports(query)`; hook `useAdminReports`; `AdminReportsPage` en `/admin/reportes` (enlace "Reportes") con formulario de filtros (estado, tipo, fuente, fechas del hecho desde/hasta con validación de orden y búsqueda por ID), lista paginada con totales, selección de la página y acciones masivas Aprobar/Ocultar/Eliminar (confirmación al eliminar), invalida reportes y estadísticas tras cada acción.
* Tests: `apps/api/src/routes/adminReports.test.ts` ampliado (5: sesión/MFA, listado y validación de query, filtros/paginación/búsqueda, cuerpo inválido, lote con auditoría), `tests/adminReports.db.test.ts` ampliado (filtros por tipo/fuente/fecha/ID parcial, paginación y fecha inválida contra `mapa_hurtos_test`) y `apps/web/src/features/admin/adminApi.test.ts` nuevo (2: serialización de filtros/paginación y omisión de vacíos).
* Verificación real: `npx vitest run apps/api/src/routes/adminReports.test.ts tests/adminReports.db.test.ts` 6/6, `npx vitest run apps/web/src/features/admin/adminApi.test.ts` 2/2 y `npm run check` verde (check:docs, lint, typecheck, 37 archivos / 192 tests, build), repetido tras el ajuste de "Ver en mapa".
* Ajuste pedido por el usuario (sin avanzar a F8.9): en `/admin/reportes` la barra de selección suma "Ver en mapa"; abre un mapa (`AdminReportsMap`, carga diferida, antes `AdminPendingMap`, ahora reutilizado por la cola y el listado) con los reportes de la página actual, resalta los tildados, enfoca el primero y permite tildar tocando un punto; se oculta con "Ocultar mapa" y se resetea al cambiar filtros o página.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin migraciones; `GET /api/admin/reports` ampliado (filtros, búsqueda, paginación y nueva forma de respuesta).
* Confirmación visual: el usuario confirmó F8.7 y F8.8, incluido el listado en `/admin/reportes` (filtros, búsqueda por ID, paginación, acciones masivas y "Ver en mapa").
* Pendientes o bloqueos: F8.9–F15; sin bloqueos. Próximo paso: F8.9 [AGENTE] (edición de reporte), previo OK del usuario.

### Sesión 31/12/2026 — OpenCode / Big Pickle (F8.7)

* El usuario confirmó visualmente F8.6 y dio OK para avanzar con F8.7.
* Completado: F8.7 [AGENTE]. API nueva `apps/api/src/routes/admin/reports.ts`: `GET /api/admin/reports?status=…` (requiere sesión + MFA; estados validados contra `REPORT_STATUSES`, límite 500, orden por `created_at` desc, lista blanca con lat/lng y catálogos, sin hashes ni emails) y `POST /api/admin/reports/status` (`{ ids: uuid[1..100], status: visible|hidden|deleted }`; deduplica ids, bloquea filas con `for update`, actualiza `status` y `updated_by` y audita `status` con `old_data`/`new_data` por reporte en la misma transacción; 404 si ningún id existe). Registrado en `apps/api/src/app.ts`.
* Front: `adminApi.ts` suma `AdminReport`, `getAdminReports` y `updateAdminReportsStatus`; hook `useAdminPendingReports`; `AdminPendingPage` en `/admin/moderacion` (enlace "Moderación" en `AdminLayout`) con mapa `AdminPendingMap` (MapLibre con carga diferida, puntos por tipo, selección desde mapa y "Ver en mapa" con `easeTo`), tarjetas con catálogos, nota interna y fuente, selección individual/todas, acciones Aprobar/Ocultar/Eliminar (confirmación en Eliminar) y en lote, mensajes de éxito/error y estados de carga/error; invalida `admin/reports/pending` y `admin/stats` al terminar.
* Tests: `apps/api/src/routes/adminReports.test.ts` (4: sesión/MFA, listado y validación de query, validación de cuerpo, aprobación en lote con auditoría) y `tests/adminReports.db.test.ts` (1 contra `mapa_hurtos_test`: listado de `pending` con ubicación sin `reporter_hash`, aprobar/ocultar/eliminar, `updated_by` y auditoría por reporte).
* Verificación real: `npx vitest run apps/api/src/routes/adminReports.test.ts` 4/4, `npx vitest run tests/adminReports.db.test.ts` 1/1 y `npm run check` verde (check:docs, lint, typecheck, 36 archivos / 189 tests, build).
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: endpoints nuevos `GET /api/admin/reports` y `POST /api/admin/reports/status`; sin migraciones nuevas.
* Pendientes o bloqueos: F8.8–F15. Falta confirmación visual de la cola en `/admin/moderacion` (mapa, tarjetas, acciones individuales y en lote). Próximo paso: F8.8 [AGENTE] (listado de reportes con filtros, búsqueda por ID, paginación y selección múltiple), previo OK del usuario.

### Sesión 31/12/2026 — OpenCode / Big Pickle (F8.6)

* El usuario dio OK explícito para avanzar con F8.6.
* Completado: F8.6 [AGENTE]. `apps/api/src/routes/admin/stats.ts` agrega `GET /api/admin/stats` protegido con `requireAdmin` (exige sesión con MFA): devuelve `total_reports` (excluye `deleted`), `reports_last_24h` (creados en las últimas 24 h, excluye `deleted`), `pending_reports`, `flagged_reports` (`flags > 0`, excluye `deleted`), `open_takedowns` (`status = 'open'`) y desglose completo `by_type` (los 6 `CRIME_TYPES`) y `by_source` (`citizen`/`press`) con ceros incluidos. Registrado en `apps/api/src/app.ts`.
* Front: `adminApi.ts` suma tipos `AdminStats` y `getAdminStats`; `useAdminStats` (TanStack Query, `staleTime` 30 s); `AdminHomePage` reemplaza el placeholder con 5 tarjetas y dos desgloses en barras con porcentaje, más estados de carga, error con reintento y botón de actualizar. Sin `admin_note`, emails ni hashes en la respuesta.
* Tests: `apps/api/src/routes/adminStats.test.ts` (2: exige sesión/MFA y devuelve el contrato completo) y `tests/adminStats.db.test.ts` (1 contra `mapa_hurtos_test`: verifica totales, 24 h, pendientes, marcados, bajas abiertas, desglose y que no se filtran hashes/email).
* Verificación real: `npx vitest run apps/api/src/routes/adminStats.test.ts` 2/2, `npx vitest run tests/adminStats.db.test.ts` 1/1 y `npm run check` verde (check:docs, lint, typecheck, 34 archivos / 184 tests, build).
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: endpoint nuevo `GET /api/admin/stats`.
* Pendientes o bloqueos: F8.7–F15. Falta confirmación visual del dashboard en `/admin` (tarjetas, desgloses y actualización). Próximo paso: F8.7 [AGENTE] (cola de moderación de reportes `pending`), previo OK del usuario.

### Sesión 31/12/2026 — OpenCode / Big Pickle (diagnóstico MFA tras F8.5)

* El usuario reportó que al ingresar el código MFA en `/admin/login` recibía "El MFA no está activado todavía" y el código no funcionaba.
* Diagnóstico (solo lectura, sin exponer secretos): la tabla `admin_users` tiene 1 fila con `totp_enabled = true` y `totp_secret_enc` con formato válido, pero el secreto no se descifra con la `TOTP_ENC_KEY` actual; `.env` se modificó después de `mfa_confirm` (auditoría). El secreto quedó cifrado con una clave anterior: hay que re-enrolar con `npm run admin:mfa-recover -- --reset` (TUTORIAL) o restaurar la `TOTP_ENC_KEY` anterior.
* Fix: la API ahora devuelve `mfa_unavailable` (500) cuando el secreto existe pero no se descifra, en lugar de `mfa_not_enrolled`; `AdminLoginPage` muestra un mensaje específico indicando re-enrolar con `admin:mfa-recover -- --reset`. Test nuevo en `adminMfa.test.ts` para secreto cifrado con otra clave.
* Segundo reporte del usuario al correr el tutorial: en la terminal TTY de Windows la contraseña se mostraba duplicada (eco de readline + `*`) y el prompt siguiente (`RESET`) quedaba trabado. Causa: `createPrompter` mantenía un readline `terminal: true` abierto mientras `promptPassword` hacía su propio raw mode y pausaba stdin. Se reescribió `scripts/lib/prompt.mjs` en TTY con un lector raw propio que maneja preguntas normales y contraseñas ocultas en secuencia (y mantiene el modo piped para tests/automatización); nuevo `tests/prompt.test.mjs` (3).
* Verificación: `npx vitest run tests/prompt.test.mjs tests/adminCreate.test.mjs tests/adminMfaRecover.test.mjs` 12/12, `npx vitest run apps/api/src/routes/adminMfa.test.ts` 6/6 y `npm run check` verde (check:docs, lint, typecheck, 32 archivos / 181 tests, build).
* Resuelto: el usuario re-enroló el MFA con el tutorial y confirmó "listo". Verificación de solo lectura en `mapa_hurtos_dev`: `totp_enabled = true`, el secreto descifra con la `TOTP_ENC_KEY` actual y la auditoría registra `mfa_recovery_reset` → `mfa_recovery_confirm` → `login` → `mfa_verify` → `logout` (login real exitoso desde `/admin/login`); 0 sesiones activas. Se eliminó el PNG temporal `admin-mfa-recover-qr.png` que había quedado en la raíz (ignorado por Git, contenía el secreto).
* Pendiente: la contraseña del admin quedó visible en la captura del usuario; se recomienda cambiarla en F8.16 o antes si se agrega un script local. Próximo paso: F8.6 [AGENTE] (dashboard admin), previo OK del usuario.

### Sesión 31/12/2026 — OpenCode / Big Pickle (F8.5)

* El usuario levantó el freno y dio OK explícito para avanzar con F8.5.
* Completado: F8.5 [AGENTE]. Front con React Router (`BrowserRouter` en `main.tsx`, rutas en `App.tsx`): `/` mantiene el mapa público (`pages/PublicMapPage.tsx`); `/admin/*` carga diferida (`lazy` + `Suspense`) desde `features/admin/AdminApp.tsx` (chunk separado en build).
* `AdminGuard` consulta `GET /api/admin/me`: sin sesión (401) redirige a `/admin/login` (conserva ruta destino), sesión sin `mfa_passed` redirige al paso MFA, error de red muestra mensaje; `AdminLayout` muestra sesión y cierre (`POST /api/admin/logout` + invalidación de `admin/me`). `AdminLoginPage` hace login y verificación MFA (`/api/admin/mfa/verify`) y redirige al destino; `AdminAccessDeniedPage` para rutas admin desconocidas. Hook `useNoIndex` aplica `noindex,nofollow,noarchive` en pantallas admin.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: ninguno (consume endpoints de F8.1/F8.2).
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 31 archivos / 177 tests, build). Build: `AdminApp-*.js` separado (11.23 kB gzip 3.27 kB).
* Pendientes o bloqueos: F8.6–F15. Falta confirmación visual del flujo `/admin/login` (login + MFA + redirección + acceso denegado + noindex). Próximo paso: F8.6 [AGENTE] (dashboard admin / `GET /api/admin/stats`), previo OK del usuario.

### Sesión 31/12/2026 — OpenCode / Big Pickle (F8.4)

* El usuario ejecutó el tutorial de F8.4 en su propia terminal y confirmó "Listo"; pidió explícitamente **no avanzar con F8.5** y cerrar antes todos los commits y documentación pendientes.
* Completado: F8.4 [TUTORIAL]. Administrador único creado con `npm run admin:create` y MFA TOTP activado vía la API local (la pantalla `/admin/login` todavía no existe; se construye en F8.5), con QR escaneado, código confirmado y secreto de respaldo guardado por el usuario en su gestor de contraseñas. Verificación en `mapa_hurtos_dev` (solo lectura, sin exponer secretos): 1 fila en `admin_users` con `totp_enabled = true` y `totp_secret_enc` cifrado; auditoría `admin_create`, `login`, `login`, `mfa_enroll`, `mfa_confirm`.
* Diagnóstico del tutorial: el primer intento de `enroll` devolvió `unauthorized` porque Windows PowerShell 5.1 ignora la cabecera `Cookie` enviada a mano en `-Headers` (comprobado con servidor local de prueba); se corrigió el tutorial para usar `-SessionVariable ws` en el login y `-WebSession $ws` en los pedidos siguientes. Se borró el PNG temporal `admin-mfa-qr.png` (contenía el secreto TOTP) y se agregó a `.gitignore` para evitar commits accidentales.
* Recuperación de MFA definida e implementada (sin avanzar a F8.5): `npm run admin:mfa-recover` pide la contraseña del admin (la misma, verificada con bcrypt), descifra `totp_secret_enc` con `TOTP_ENC_KEY` y muestra el secreto/QR para reconfigurar una app autenticadora; con `--reset` (confirmación `RESET`) re-enrola, desactiva MFA temporalmente, invalida sesiones y exige confirmar un código nuevo antes de reactivar. Audita `mfa_recovery_read` / `mfa_recovery_reset` / `mfa_recovery_confirm`. `.env.example` y `docs/02` se alinearon al formato real (secreto aleatorio largo; la app deriva AES-256 internamente).
* Decisiones nuevas: ninguna. Cambios en esquema / endpoints: ninguno. Comando nuevo `admin:mfa-recover`; `TOTP_ENC_KEY` sigue siendo obligatoria y debe resguardarse.
* Verificación real: consulta de solo lectura a `mapa_hurtos_dev` (estado de admin y auditoría) y `npm run check` verde.
* Pendientes o bloqueos: F8.5–F15, con F8.5 **frenado a pedido explícito del usuario**. Próximo paso: F8.5 [AGENTE] (rutas protegidas del front, guardas, redirección al login, acceso denegado y `noindex`), previo OK del usuario.

### Sesión 31/12/2026 — OpenCode / Big Pickle (F8.3)

* El usuario dio OK para avanzar con F8.3 tras F8.2.
* Completado: F8.3 [AGENTE]. Script nuevo `scripts/admin-create.mjs` y comando raíz `npm run admin:create`: pide email (zod) y contraseña dos veces (oculta con `*` en TTY, con cola de líneas cuando stdin está redirigido), valida fortaleza (≥ 12 caracteres, ≤ 72 bytes para bcrypt, mayúscula, minúscula, número, símbolo y sin el local-part del email), rechaza crear un segundo administrador, guarda `bcryptjs` con 12 rondas y escribe auditoría `admin_create` en la misma transacción. Usa `DATABASE_URL_OWNER` por defecto (admite `--url-env=`). No imprime contraseña ni hash.
* Decisiones nuevas: ninguna. Cambios en esquema / variables: ninguno; comando nuevo `admin:create`.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 30 archivos / 173 tests, build); tests nuevos `tests/adminCreate.test.mjs` (5: 2 de validación y 3 ejecutando el script real contra `mapa_hurtos_test` con limpieza por email/actor).
* Pendientes o bloqueos: F8.4–F15; falta crear el administrador y activar MFA (F8.4, tutorial). Próximo paso: F8.4 [TUTORIAL] (crear el administrador y activar MFA), a la espera de que el usuario lo ejecute.

### Sesión 31/12/2026 — OpenCode / Big Pickle (F8.2)

* El usuario dio OK para avanzar con F8.2 tras F8.1.
* Completado: F8.2 [AGENTE]. Archivo nuevo `apps/api/src/lib/totp.ts` (secreto base32 con `otplib` v13, URI `otpauth://`, QR PNG con `qrcode`, cifrado AES-256-GCM `iv:tag:ciphertext` con clave SHA-256 derivada de `TOTP_ENC_KEY`, verificación con `epochTolerance: 30`) y `apps/api/src/routes/admin/mfa.ts` (`POST /api/admin/mfa/enroll`, `confirm`, `verify`). Registrado en `apps/api/src/app.ts` (`AppOptions` admite `totpEncKey`). Se amplió el response de `POST /api/admin/login` a `{ mfa_required: true, mfa_enabled }` para que el front sepa si debe verificar o enrolar.
* `enroll` exige sesión y rechaza si MFA ya está activo (409); guarda el secreto cifrado sin activar MFA y audita `mfa_enroll`. `confirm` valida el código, activa `totp_enabled` y marca `mfa_passed` en la sesión en la misma transacción con auditoría `mfa_confirm`. `verify` exige MFA activado y confirmado, completa la sesión con auditoría `mfa_verify` y es idempotente; ambos limitan códigos fallidos a 10 / 15 min por huella en `auth_attempts`.
* Decisiones nuevas: ninguna. Cambios en esquema / variables: ninguno; endpoints nuevos `/api/admin/mfa/enroll`, `/api/admin/mfa/confirm`, `/api/admin/mfa/verify`.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 29 archivos / 168 tests, build); tests nuevos `apps/api/src/routes/adminMfa.test.ts` (5 con DB falsa, TOTP y cifrado reales) y `tests/adminMfa.db.test.ts` (2 contra `mapa_hurtos_test` con `mapa_app`, flujo completo enroll→confirm→login→verify→requireAdmin y limpieza por actor/huellas RFC 5737).
* Pendientes o bloqueos: F8.3–F15; aún no existe el usuario admin ni MFA activado (F8.3–F8.4). Próximo paso: F8.3 [AGENTE] (`scripts/admin-create.mjs`), previo OK del usuario.

### Sesión 30/12/2026 — OpenCode / Big Pickle (F8.1)

* El usuario pidió seguir la rutina de inicio y ejecutar el próximo paso pendiente, levantando el freno explícito sobre F8.1.
* Completado: F8.1 [AGENTE]. Archivos nuevos: `apps/api/src/lib/audit.ts` (`insertAudit` reutilizable dentro de una transacción), `apps/api/src/lib/session.ts` (token aleatorio de 32 bytes, HMAC-SHA256 con `SESSION_SECRET`, cookie `httpOnly`/`SameSite=Strict`/`Secure` en producción o https, vencimiento 8 h con renovación por actividad, `loadAdminSession` y `requireAdmin` que exige sesión y `mfa_passed`), `apps/api/src/routes/admin/auth.ts` (`POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`). Registrado en `apps/api/src/app.ts` (`AppOptions` admite `sessionSecret` y `secureCookie`).
* Login: zod, comparación bcrypt contra hash ficticio si el email no existe, límite por huella en `auth_attempts` (10 / 15 min → 429 `too_many_attempts`), bloqueo de cuenta tras 5 fallos (15 min), error genérico `invalid_credentials` 401 sin revelar existencia ni bloqueo, sesión parcial (`mfa_passed = false`) y respuesta `{ mfa_required: true }`. Login y logout auditan en la misma transacción. `me` devuelve solo `id`, `email`, `mfa_enabled`, `mfa_passed`.
* Decisiones nuevas: ninguna. Nota operativa: el hash del token de sesión usa HMAC-SHA256 con `SESSION_SECRET` (refuerza "sha256 en base" y da uso a la variable ya prevista). Cambios en esquema / variables: ninguno; endpoints nuevos `/api/admin/login`, `/api/admin/me`, `/api/admin/logout`.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 27 archivos / 161 tests, build); tests nuevos `apps/api/src/routes/adminAuth.test.ts` (8 con DB falsa) y `tests/adminAuth.db.test.ts` (4 contra `mapa_hurtos_test` con `mapa_app`, bcrypt real, verificación de `token_hash`/auditoría/bloqueos y limpieza por `actor` y huellas RFC 5737).
* Pendientes o bloqueos: F8.2–F15; falta activar MFA en F8.2–F8.4 antes de usar el panel. Próximo paso: F8.2 [AGENTE] (MFA TOTP: `enroll`, `confirm` y `verify` en login), previo OK del usuario.

### Cierre de sesión 29/12/2026 — OpenCode / Big Pickle (F7 confirmada)

* El usuario confirmó visualmente F7 completa (popup con Confirmar/Marcar, hoja "Solicitar baja" desde el popup, overlay mobile reacomodado y botón "Ocultar"/"Filtros" en azul `sky-700`).
* Se revisaron tres mensajes de consola reportados por el usuario y se concluyó que son esperables, sin cambios de código: `Tracking Prevention blocked access to storage` (bloqueo de `localStorage` por el navegador; `readLocalVote`/`saveLocalVote` ya usan `try/catch` y el voto se guarda igual en la API), `409 Conflict` en `POST /api/reports/:id/vote` (`already_voted` del control anti-duplicado, que el usuario vuelve a intentar al no recordar el voto local) y `GL_INVALID_VALUE`/`Framebuffer is incomplete: Attachment has zero size` (aviso transitorio de WebGL/MapLibre cuando el canvas se inicializa o redimensiona con tamaño 0; sin impacto si el mapa se renderiza bien).
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: ninguno.
* Verificación del cierre: `npm run check` verde (check:docs, lint, typecheck, 25 archivos / 149 tests, build). Sincronización con `origin/main` vía `git push`.
* Pendientes o bloqueos: **F8.1 frenado a pedido explícito del usuario**; no avanzar sin OK. Próximo paso (cuando el usuario lo autorice): F8.1 [AGENTE] (autenticación de la API).

### Sesión 29/12/2026 — OpenCode / Big Pickle (ajuste de botón y F7.4)

* El usuario confirmó visualmente el reacomodo mobile del overlay y pidió destacar el botón "Ocultar"/"Filtros": se cambió su fondo a `bg-sky-700` (blanco de alto contraste; `dark:bg-sky-700`) en `apps/web/src/features/map/MapOverlay.tsx`, diferenciándolo de los botones grises.
* Completado: F7.4 [AGENTE]. Se amplió `tests/takedown.db.test.ts` con 2 tests contra `mapa_hurtos_test`: límite diario por huella (`max_votes_per_day = 1`, segundo envío 429 `rate_limited` y una sola fila en `takedown_requests`) y no exposición del `contact_email` en `/api/health`, `/api/settings`, `/api/reports`, `POST /api/reports/:id/vote`, `POST /api/takedowns`, ni en las columnas de `public_reports`/`public_settings` (verificando que sí queda guardado en la tabla privada). IP de documentación RFC 5737, restauración de `app_settings` y limpieza por `requester_hash`.
* `vitest.config.ts`: `fileParallelism: false` para que los suites de integración que modifican `app_settings` no compitan por la misma fila.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npx vitest run tests/takedown.db.test.ts --reporter=verbose` 4/4; `npm run check` verde (check:docs, lint, typecheck, 25 archivos / 149 tests, build).
* Pendientes o bloqueos: falta confirmación visual del color azul del botón "Ocultar"/"Filtros". F7 queda completa. Próximo paso: F8.1 [AGENTE] (autenticación de la API), previo OK del usuario.

### Sesión 29/12/2026 — OpenCode / Big Pickle (F7.3)

* Completado: F7.3 [AGENTE]. Endpoint nuevo `POST /api/takedowns` en `apps/api/src/routes/takedowns.ts` (registrado en `app.ts`): zod `takedownSchema` (`report_id?`, `reason` de catálogo, `contact_email?`, `turnstileToken`) → `max_votes_per_day` de `app_settings` → Turnstile (403 `captcha_failed`) → `dailyIpHash` guardado en `requester_hash` con límite diario (429 `rate_limited`) → si hay `report_id`, exige reporte `visible` (404 `report_not_found`) → insert en `takedown_requests` y `201 { ok: true }`. No depende de `voting_enabled` para mantener el canal de baja siempre disponible.
* Frontend: `apps/web/src/features/takedowns/takedownApi.ts` (cliente y mensajes claros) y `TakedownSheet.tsx` (hoja inferior con motivo de lista, email opcional con aviso de uso y retención de 90 días, Turnstile y confirmación). Botón "Solicitar baja" solo en el popup de cada punto (`data-takedown-action` en `popupContent.ts`), conectado desde `MapView.tsx` y `App.tsx` (sin botón general en el overlay: no tenía punto de referencia). Ajuste visual tras prueba del usuario: `MapOverlay.tsx` muestra el aviso a ancho completo y los botones (Reportar / Copiar enlace / Filtros) en una fila debajo, para que no se comprima el texto en mobile.
* Decisiones nuevas: ninguna. Nota operativa: la baja reutiliza `max_votes_per_day` como límite diario por huella (sin nueva columna ni variable). Cambios en esquema / variables: ninguno; endpoint nuevo `POST /api/takedowns`.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 25 archivos / 147 tests, build). Tests nuevos: `apps/api/src/routes/takedown.test.ts` (10), `tests/takedown.db.test.ts` (2 contra `mapa_hurtos_test` con IP RFC 5737 y limpieza por `requester_hash`), `takedownApi.test.ts` (5), más 2 aserciones en `popupContent.test.ts`.
* Pendientes o bloqueos: falta confirmación visual de la hoja "Solicitar baja" y del botón en el popup. Próximo paso: F7.4 [AGENTE] (tests de límites y de no exposición del email), frenado a pedido del usuario hasta validar la UI.

### Sesión 29/12/2026 — OpenCode / Big Pickle (F7.2)

* El usuario confirmó visualmente F7.1 (popup con Confirmar/Marcar y Turnstile, todo bien).
* Completado: F7.2 [AGENTE]. Se amplió `tests/vote.db.test.ts` con 4 tests de integración contra `mapa_hurtos_test` usando `mapa_app` (API) y `mapa_owner` (verificación/ajuste de settings, limpieza): suma de `confirmations` y `weight` de `public_reports` / `GET /api/reports` sin duplicar por huella (0.5 → 0.75 → 1.25), reducción por marcas hasta el piso 0.1 sin ocultar antes del umbral, paso a `pending` al llegar a `flag_threshold` con `flags > confirmations` (desaparece de `public_reports` y `GET /api/reports`) y permanencia `visible` cuando las confirmaciones igualan las marcas. IP de documentación RFC 5737 (`203.0.113.80`–`.97`) y restauración de `app_settings` (`voting_enabled`, `max_votes_per_day`, `flag_threshold`).
* Ajuste mínimo: `apps/web/src/features/map/heatmapLayer.ts` extendió el dominio de `heatmap-weight` de `0..1` a `0..1.25` para cubrir todo el rango de `weight` de `public_reports` (antes las confirmaciones 4 y 5 saturaban el peso del heatmap); se actualizó `heatmapLayer.test.ts`.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 22 archivos / 130 tests, build); `npx vitest run tests/vote.db.test.ts --reporter=verbose` 9/9 tests contra DB real.
* Pendientes o bloqueos: sin bloqueos. Próximo paso: F7.3 [AGENTE] (`POST /api/takedowns` y UI "Solicitar baja"), previo OK del usuario.

### Sesión 29/12/2026 — OpenCode / Big Pickle (F7.1)

* Completado: F7.1 [AGENTE]. API nueva `POST /api/reports/:id/vote` en `apps/api/src/routes/votes.ts` (registrada en `app.ts`, reutiliza `clientIp` exportado de `public.ts`): zod de UUID + `voteSchema` → `voting_enabled` (503 `voting_paused`) → Turnstile (403 `captcha_failed`) → hash diario de IP con `HASH_PEPPER` y límite `max_votes_per_day` (429 `rate_limited`) → reporte `visible` (404 `report_not_found`) → insert en `report_votes` con `on conflict (report_id, voter_hash) do nothing` (409 `already_voted` si ya votó) → `201 { ok: true }`. El trigger `apply_vote` actualiza contadores y estado.
* Frontend: `apps/web/src/features/votes/voteApi.ts` (cliente, mensajes claros y recuerdo local `mapa:vote:<id>` solo UX), `popupVoteActions.ts` (widget Turnstile bajo demanda al pulsar Confirmar/Marcar en el popup, feedback y limpieza al cerrar), `popupContent.ts` (sección de votos condicionada a `votingEnabled` y voto local), `MapView.tsx` y `App.tsx` conectados a `voting_enabled` e invalidación de `['reports']` tras votar. Se exportó `loadTurnstileScript` desde `TurnstileWidget.tsx`.
* Decisiones nuevas: ninguna; códigos de error del endpoint registrados para el front. Cambios en esquema / variables / endpoints: endpoint nuevo `POST /api/reports/:id/vote`; sin cambios de esquema ni variables.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 22 archivos / 126 tests, build). Tests nuevos: `apps/api/src/routes/vote.test.ts` (11 casos con DB falsa), `tests/vote.db.test.ts` (5 casos contra `mapa_hurtos_test` confirmando hash sin IP, conteo por trigger, duplicado 409, pausa 503, límite 429 y no visible 404), `voteApi.test.ts` (8) y `popupVoteActions.test.ts` (3), más 2 tests nuevos en `popupContent.test.ts`.
* Pendientes o bloqueos: falta confirmación visual del popup con botones Confirmar/Marcar y Turnstile. Próximo paso: F7.2 [AGENTE] (conteos, pesos del heatmap y paso a `pending`), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (cierre)

* Pasos hechos: F6.6 y cierre de F6 (F6.1–F6.6), con validaciones visuales de F4, F5 y F6.3–F6.5 confirmadas por el usuario.
* Decisiones nuevas: ninguna; sin cambios de esquema, variables ni endpoints en el cierre (los de F6.2–F6.5 ya están registrados arriba).
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 18 archivos / 95 tests, build); `git status` limpio y sin `.env` ni secretos en los commits; `git push origin main` sincroniza `origin/main` con `HEAD`.
* Pendientes o bloqueos: F7–F15 pendientes; sin bloqueos. Próximo paso: F7.1 [AGENTE] (votación / confirmación de reportes), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (F6.6)

* El usuario confirmó visualmente F6.5 (todo bien).
* Completado: F6.6 [AGENTE] (tests de API del alta). Se amplió `apps/api/src/routes/createReport.test.ts` con 10 casos de enums inválidos (sin consultar DB), 4 límites de geocerca, 3 casos de ajuste a la grilla de 0,0005°, hash diario de 64 hex sin IP, pausa sin fila de `app_settings` y JSON malformado; se corrigió el helper `postReport` para permitir `x-forwarded-for`.
* Suite nueva `tests/createReport.db.test.ts` (5 tests de integración contra `mapa_hurtos_test` usando `mapa_app` y Turnstile simulado, con IP de documentación RFC 5737 y limpieza por `reporter_hash`): enums inválidos 400 sin insert, geocerca 422 sin insert, pausa 503, límite diario 429 en el segundo envío, y verificación en DB de coordenadas ajustadas `(-27.46, -58.9845)`, `source='citizen'`, hash de 64 hex y ausencia de columna de IP. Restaura `app_settings` y borra las filas de prueba al terminar.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 18 archivos / 95 tests, build); `npx vitest run tests/createReport.db.test.ts --reporter=verbose` confirmó los 5 tests de DB real ejecutados y aprobados.
* Pendientes o bloqueos: sin bloqueos. Próximo paso: F7.1 [AGENTE] (votación / confirmación de reportes), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (F6.5)

* El usuario confirmó visualmente F6.4 (todo bien).
* Completado: F6.5 [AGENTE]. Nuevo `apps/web/src/features/reports/duplicates.ts` con `distanceMeters` (haversine), `todayAr` (zona `America/Argentina/Buenos_Aires`) y `findNearDuplicates` (mismo `crime_type`, ≤ 100 m, `occurred_on` de hoy o ayer, ordenado por distancia), más `duplicates.test.ts` (4 tests). `ReportSheet.tsx` consulta `/api/reports?dias=1` vía TanStack Query al abrirse y, al elegir tipo de delito, muestra un aviso con hasta 3 reportes cercanos (tipo, fecha, franja y distancia) y el botón "Volver al mapa para confirmar". La acción de votar queda para F7.1; no se bloquea el envío si el usuario decide crear el reporte igual.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios; reutiliza `GET /api/reports` (sin nuevos campos ni datos personales).
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 17 archivos / 70 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del aviso de duplicados. Próximo paso: F6.6 [AGENTE] (tests de API), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (F6.4)

* El usuario confirmó visualmente F6.3 (todo bien).
* Completado: F6.4 [AGENTE]. Se extrajo `reportErrorMessage(code)` a `apps/web/src/features/reports/createReportApi.ts` con mensajes claros en español rioplatense para `rate_limited` (429), `reporting_paused` (503), `outside_geofence` y `invalid_date` (422), `captcha_failed` (403), `network_error` y respuestas inválidas, sin exponer detalles técnicos. `ReportSheet.tsx` muestra el error en un bloque `role="alert"` con `aria-live="assertive"`, ofrece "Elegir otra ubicación" cuando el error es `outside_geofence`, preserva el formulario para reintentar y resetea Turnstile tras `captcha_failed`/`rate_limited`. `MapOverlay.tsx` muestra un aviso visible cuando `reporting_enabled` es false (sin parpadeo durante la carga, usando `settingsLoading` desde `App.tsx`). `TurnstileWidget.tsx` declara `reset()` en la interfaz global. Tests nuevos en `createReportApi.test.ts`.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 16 archivos / 66 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual de F6.4. Próximo paso: F6.5 [AGENTE] (aviso de duplicados), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (F6.3)

* Completado: F6.3 [AGENTE] (UI del reporte). `MapOverlay.tsx` agrega el botón "Reportar" (se desactiva si `reporting_enabled` es false y cambia a "Cancelar" durante la selección); `MapView.tsx` entra en modo elección de ubicación con cursor crosshair, aviso de ajuste a la cuadra (~50 m), validación de geocerca en el cliente, supresión del popup de puntos mientras se elige y opción de cancelar; `App.tsx` coordina el flujo e invalida `['reports']` al confirmar.
* Hoja inferior `ReportSheet.tsx`: 9 campos cerrados con catálogos de `@mapa/shared` (sin texto libre), vista de la ubicación ya ajustada con `snapPoint`, widget `TurnstileWidget.tsx` (carga única del script `api.js?render=explicit`, render/remove controlados), envío vía `createReportApi.ts` (`CreateReportError` con códigos de la API) y pantalla de confirmación. `vite-env.d.ts` declara `VITE_TURNSTILE_SITEKEY`.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios; consume `GET /api/settings` y `POST /api/reports`, y la variable `VITE_TURNSTILE_SITEKEY` ya documentada en `docs/02` §5.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 15 archivos / 58 tests, build). Prueba con `npm run dev`: `/` 200, módulo de `ReportSheet` 200 con `VITE_TURNSTILE_SITEKEY` inyectado y `/api/settings` 200 (`reporting_enabled: true`); servidores detenidos al terminar.
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del flujo completo (elegir punto, completar campos, Turnstile de prueba, envío y confirmación). Próximo paso: F6.4 [AGENTE] (errores claros 429/503/422/red), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (F6.1 y F6.2)

* Completado: F6.1 (el usuario cargó las claves de prueba de Turnstile en `.env`, sin compartir secretos) y F6.2 (`POST /api/reports`). Archivos nuevos: `apps/api/src/lib/hash.ts` (`todayAr` en `America/Argentina/Buenos_Aires` y `dailyIpHash` HMAC-SHA256 con pepper, sin guardar IP), `apps/api/src/lib/turnstile.ts` (verificación contra `siteverify` con timeout de 5 s y fail-closed; sin comparar `hostname` porque las claves de prueba devuelven `example.com`), `apps/api/src/routes/createReport.test.ts`. Modificados: `app.ts` y `routes/public.ts`.
* Flujo implementado en el orden de `docs/02` §7: zod (lat/lng finitos en esta etapa) → `reporting_enabled` (503 `reporting_paused`) → Turnstile (403 `captcha_failed`) → hash + límite diario contra `max_reports_per_day` (429 `rate_limited`) → geocerca (422 `outside_geofence`) → `occurred_on` desde `occurred_when` ≤ `max_days_back` (422 `invalid_date`) → snap 0,0005° → insert con `reporter_hash`, `source='citizen'` y `201 { id }`. Errores de cuerpo: 400 `invalid_body` / `invalid_json`. `AppOptions` admite inyección de `db`, `hashPepper`, `turnstileSecret` y `verifyTurnstile` para tests; la IP se toma de `x-forwarded-for` o del socket y nunca se registra.
* Decisiones nuevas: ninguna (se registran los códigos de error de `POST /api/reports` para que F6.4 muestre mensajes claros). Cambios en esquema / variables / endpoints: endpoint nuevo `POST /api/reports`; sin cambios de esquema ni de variables (usa `HASH_PEPPER` y `TURNSTILE_SECRET` ya documentadas).
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 15 archivos de test / 58 tests, build). Prueba end-to-end contra `mapa_hurtos_dev` con token dummy de Cloudflare: `201 {"id": ...}`, coordenadas guardadas ajustadas a `(-27.4605, -58.984)` y `reporter_hash` presente; fila de prueba eliminada al final.
* Pendientes o bloqueos: sin bloqueos. Próximo paso: F6.3 [AGENTE] (UI del reporte), previo OK del usuario.

### Sesión 28/12/2026 — OpenCode / Big Pickle (confirmación F5 y tutorial F6.1)

* El usuario confirmó visualmente F5.1–F5.4 (todo OK) y pidió avanzar con `/siguiente`. F5 queda validada sin observaciones.
* Se verificaron los valores vigentes de las claves de prueba de Cloudflare Turnstile en la documentación oficial (`developers.cloudflare.com/turnstile/troubleshooting/testing/`, actualizada 05/11/2026): sitekey visible que siempre pasa `1x00000000000000000000AA` y secreto que siempre valida `1x0000000000000000000000000000000AA`. Se entregan como TUTORIAL para que el usuario las cargue en su `.env` (según docs/04; manda sobre el `[AGENTE]` de docs/03).
* Nota técnica para F6.2: la validación con el secreto de prueba devuelve `hostname: "example.com"`, por eso en local no se debe comparar el hostname contra `APP_ORIGIN`.
* Decisiones nuevas: ninguna. Cambios en esquema / variables / endpoints: sin cambios de código; quedan documentadas las dos variables de `.env` ya previstas en `docs/02` §5 y `.env.example`.
* Verificación: no se ejecutó `npm run check` en esta sesión (solo cambio de documentación; se ejecutará al terminar F6.2).
* Próximo paso: esperar el "listo" del usuario tras el tutorial de F6.1; luego F6.2 (`POST /api/reports`).

### Cierre de sesión 28/12/2026 — OpenCode / Big Pickle

* Pasos hechos: reparación UTF-8 de `docs/03-PLAN-DE-EJECUCION.md`, `docs/04-ESTADO-Y-DECISIONES.md` y §6.6 de `docs/02-ARQUITECTURA-Y-DATOS.md`; casillas F5.1–F5.4 marcadas en `docs/03` (F5 completa); guarda `scripts/check-docs-encoding.mjs` integrada en `npm run check`, `.gitattributes` y regla en `AGENTS.md`. Commits: `603b465`, `73824ee`.
* Decisiones nuevas: ninguna (se mantienen D-024 y D-025 y el resto de `§4`).
* Cambios en esquema / variables / endpoints: sin cambios.
* Pendientes: F6–F15; confirmación visual del usuario de F5.1–F5.4. **F6.1 frenado por pedido explícito del usuario** (no avanzar sin OK).
* Bloqueos: ninguno.
* Próximo paso: esperar OK del usuario; si lo da, F6.1 [TUTORIAL] (Turnstile en modo prueba: obtener claves de prueba de Cloudflare y cargarlas en `.env`).
* Verificación del cierre: `npm run check` verde (check:docs sobre 6 archivos, lint, typecheck, 14 archivos de test / 50 tests, build); `git status` limpio; `.env` ignorado y sin secretos en archivos rastreados ni commits.

### Sesión 28/12/2026 — OpenCode / Big Pickle (docs/02 y casillas F5)

* Completado: se corrigieron los caracteres corruptos de `docs/02-ARQUITECTURA-Y-DATOS.md` §6.6 (signos `?` en lugar de tildes en `más`, `días`, `día`, `ejecución` y `sección`) y se marcaron con `[x]` los pasos F5.1–F5.4 en `docs/03-PLAN-DE-EJECUCION.md` (F5 completa). Se amplió `scripts/check-docs-encoding.mjs` y la regla de `AGENTS.md` a todo `AGENTS.md` y `docs/*.md`.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (check:docs sobre los 6 archivos, lint, typecheck, 14 archivos de test / 50 tests, build); `git status` limpio salvo los archivos de esta tarea; `.env` ignorado y sin secretos.
* Pendientes o bloqueos: sin bloqueos. Se mantiene el freno explícito del usuario: **no avanzar a F6.1** sin OK; falta confirmación visual de F5.1–F5.4.
* Próximo paso: esperar OK del usuario; si lo da, F6.1 [TUTORIAL] (Turnstile en modo prueba).

### Sesión 27/12/2026 — OpenCode / Big Pickle (reparación de codificación de docs)

* Completado: se reconstruyeron `docs/03-PLAN-DE-EJECUCION.md` y `docs/04-ESTADO-Y-DECISIONES.md` en UTF-8 limpio a partir de las últimas versiones sin corromper del historial (`38acc30` y `3bdf672`) más los cambios legítimos posteriores (casillas F4.2–F4.8, geocerca final, resumen de estado, D-025 y registro de sesiones F2.4–F5.4). Se corrigieron tildes, caracteres de control, signos `?` y escapados Markdown sobredoblados; se unificaron los saltos de línea y se preservaron decisiones y estados (F5 completa, próximo paso F6.1 frenado por el usuario).
* Prevención: nuevo `scripts/check-docs-encoding.mjs` integrado en `npm run check` (`check:docs`), `.gitattributes` (`* text=auto`) y regla en `AGENTS.md` para editar ambos docs solo en UTF-8 (sin `Set-Content`/`Out-File` de PowerShell 5.1).
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (check:docs, lint, typecheck, 14 archivos de test / 50 tests, build); `git status` limpio salvo los archivos de esta tarea; `.env` ignorado y sin secretos en archivos rastreados.
* Pendientes o bloqueos: sin bloqueos. Se mantiene el freno explícito del usuario: **no avanzar a F6.1** sin OK; falta confirmación visual de F5.1–F5.4.
* Próximo paso: esperar OK del usuario; si lo da, F6.1 [TUTORIAL] (Turnstile en modo prueba).

### Cierre de sesión 26/12/2026 - OpenCode / Big Pickle

* Pasos hechos: F4.3-F4.8 completados (hook useReports, calor, puntos+popup, selector/leyenda/aviso, estados+banner, mi ubicación) + ajustes mobile del overlay validados por el usuario. Commits: aa3a0be, 389c639, a429ae7, b2fed75, 0803034, 99f7cd3, c72298d, c2bbfd9.
* Decisiones nuevas: ninguna (modo de vista sigue local; F5.1 lo pasa a URL).
* Cambios en esquema / variables / endpoints: sin cambios. Se consumen endpoints existentes /api/reports y /api/settings.
* Pendientes: F5-F15. Sin confirmaciones visuales pendientes de F4.
* Bloqueos: ninguno.
* Próximo paso: F5.1 [AGENTE] (estado de filtros en la URL: días, tipos, franja, violencia, vista).
* Verificación del cierre: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build); git status limpio; .env ignorado; sin secretos en archivos rastreados.

### Sesión 27/12/2026 - OpenCode / Big Pickle (F5.4)

* Completado: F5.4 [AGENTE] (botón "copiar enlace"): `apps/web/src/features/map/MapOverlay.tsx` agrega un botón siempre visible junto a "Filtros"/"Ocultar" que arma la URL canónica de la vista actual (`origin + pathname + buildViewStateSearch(viewState) + hash`) y la copia con `navigator.clipboard.writeText`; muestra confirmación o un mensaje claro si el navegador no permite copiar, con limpieza del timer al desmontar. F5 queda completa.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 14 archivos de test / 50 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (copiar enlace y pegarlo en otra pestaña para verificar la vista).
* Próximo paso: F6.1 [TUTORIAL] (Turnstile en modo prueba), previo OK del usuario.

### Sesión 27/12/2026 - OpenCode / Big Pickle (F5.3)

* Completado: F5.3 [AGENTE] (tests del mapeo filtros ↔ URL ↔ parámetros de API): nuevo `apps/web/src/features/filters/urlFilters.test.ts` con 7 tests que cubren defaults, URL completa del ejemplo de docs/02, descarta de valores inválidos, límites de días, deduplicación/orden canónico de tipos, round-trip URL → estado → URL, y validación de los parámetros generados contra `reportFiltersSchema` de `@mapa/shared` (sin filtrar `vista`).
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 14 archivos de test / 50 tests, build).
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F5.4 [AGENTE] (botón "copiar enlace" de la vista actual), previo OK del usuario.

### Sesión 27/12/2026 - OpenCode / Big Pickle (F5.2)

* Completado: F5.2 [AGENTE] (UI mobile first de filtros): nuevo `apps/web/src/features/filters/FilterPanel.tsx` con período (24 h / semana / mes / año), tipos en chips multiselección, franja horaria, modalidad (violencia), vista (calor/puntos/ambos) y botón "Restablecer"; `MapOverlay.tsx` recibe `viewState`/`onViewStateChange`, integra el panel dentro del bloque colapsable (botón "Filtros"/"Ocultar") y limita su alto con scroll en pantallas chicas; `App.tsx` conecta el estado de la URL al panel y a la consulta de reportes.
* Decisiones nuevas: ninguna. Períodos 1/7/30/365 días según docs/01; si la URL trae un período personalizado se muestra el número de días y ningún preset queda presionado.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (panel en mobile/desktop, filtros y restablecer).
* Próximo paso: F5.3 [AGENTE] (tests del mapeo filtros ↔ URL ↔ parámetros de API), previo OK del usuario.

### Sesión 27/12/2026 - OpenCode / Big Pickle (F5.1)

* Completado: F5.1 [AGENTE] (estado de filtros en la URL): `apps/web/src/features/filters/urlFilters.ts` (parseo y serialización canónica de `dias`, `tipos`, `franja`, `violencia`, `vista` con defaults 30 días / `ambos`, descartando valores inválidos y deduplicando/ordenando tipos) y `useUrlFilters.ts` (sincronización con `location.search` vía `replaceState` en carga inicial y `pushState` en cambios, con soporte de `popstate`); `App.tsx` conecta ese estado a `useReports(toReportFilters(viewState))` y al selector de vista del mapa.
* Decisiones nuevas: ninguna (D-024 se implementa sin agregar router).
* Cambios en esquema / variables / endpoints: sin cambios; se consumen `/api/reports` y `/api/settings` existentes.
* Verificación real: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build); además se probó el parseo/serializado con `tsx` (URL con filtros válidos, valores inválidos y defaults).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (cambiar vista y recargar / compartir enlace).
* Próximo paso: F5.2 [AGENTE] (UI mobile first de filtros), previo OK del usuario.

### Sesión 26/12/2026 — OpenCode / Big Pickle (F4.8)

* Completado: F4.8 [AGENTE] (botón "mi ubicación"): `apps/web/src/features/map/MapView.tsx` agrega un control discreto (debajo de +/-) que pide ubicación al navegador solo al hacer click (`navigator.geolocation.getCurrentPosition`), centra el mapa en la posición obtenida y muestra mensaje claro si falta soporte o se deniega/falla el permiso. Sin tracking continuo.
* Decisiones nuevas: ninguna. Permiso opcional, sin guardar coordenadas del usuario.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (botón mi ubicación y comportamiento de permiso). F4 queda completa.
* Próximo paso: F5.1 [AGENTE] (filtros en la URL), previo OK del usuario.

### Sesión 26/12/2026 — OpenCode / Big Pickle (F4.7)

* Completado: F4.7 [AGENTE] (estados y banner): `apps/web/src/features/settings/settingsApi.ts` + `useSettings.ts` consumen `GET /api/settings`; `apps/web/src/App.tsx` conecta estados de `useReports` y banner de settings; `apps/web/src/features/map/MapOverlay.tsx` muestra cargando/error/sin resultados/contador de resultados y `banner_text` cuando existe. Test: `settingsApi.test.ts`.
* Decisiones nuevas: ninguna. El contador usa `count` de la API; el banner se muestra solo si `banner_text` no es nulo.
* Cambios en esquema / variables / endpoints: sin cambios. Consume `GET /api/settings` existente.
* Verificación real: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (estados y banner).
* Próximo paso: F4.8 [AGENTE] (botón "mi ubicación"), previo OK del usuario.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.6 overlay mobile colapsable)

* Completado: segundo ajuste visual de F4.6 en mobile (también en horizontal). `apps/web/src/features/map/MapOverlay.tsx` ahora muestra siempre el aviso compacto + botón `Controles`/`Ocultar`; el selector y la leyenda arrancan colapsados en pantallas chicas/rotadas (se abren por defecto solo desde 1024px de ancho) y el panel más angosto (`max-w-sm`), sin tapar los botones de zoom. Accesible con `aria-expanded`/`aria-controls`.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 12 archivos de test / 41 tests, build).
* Pendientes o bloqueos: sin bloqueos. F4.7 no iniciado (esperando OK).
* Próximo paso: F4.7 [AGENTE] (estados y banner desde `/api/settings`), previo OK del usuario.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.6 ajuste mobile)

* Completado: ajuste visual de F4.6 en mobile. `apps/web/src/features/map/MapOverlay.tsx` ahora reserva espacio a la derecha en pantallas chicas (`left-0 right-14 ... sm:right-0`) para no tapar los botones de zoom (`+`/`-`) de MapLibre ubicados arriba a la derecha; en desktop no cambia el layout. Confirmaciones visuales pendientes de F4.1-F4.6: todas OK según el usuario.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 12 archivos de test / 41 tests, build).
* Pendientes o bloqueos: sin bloqueos. F4.7 no iniciado (esperando OK).
* Próximo paso: F4.7 [AGENTE] (estados y banner desde `/api/settings`), previo OK del usuario.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.6)

* Completado: F4.6 [AGENTE] (selector calor/puntos, leyenda y aviso): `apps/web/src/features/map/mapViewMode.ts` (modo `calor|puntos|ambos`, default `ambos`), `layerVisibility.ts` + test, `reportsLayers.ts` aplica visibilidad por modo, `MapView.tsx` recibe `mode`, `MapOverlay.tsx` (selector con `aria-pressed`, aviso "Reportes ciudadanos no verificados. Las ubicaciones son aproximadas.", leyenda por tipo con colores y nota de borde prensa/ciudadano), `App.tsx` maneja estado local del modo.
* Decisiones nuevas: ninguna. El modo queda en estado local por ahora; F5.1 lo llevará a la URL (`vista=`).
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 12 archivos de test / 41 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (selector/leyenda/aviso).
* Próximo paso: F4.7 [AGENTE] (estados y banner desde `/api/settings`), previo OK del usuario.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.5)

* Completado: F4.5 [AGENTE] (capa de puntos a zoom alto + popup): `apps/web/src/features/map/pointLayer.ts` (circle layer `reports-points`, visible desde zoom 14, color por tipo + variación de radio/contorno por tipo; borde oscuro para `source=press`), `apps/web/src/features/map/popupContent.ts` (HTML escapado con tipo/fecha/franja/violencia/confirmaciones, aviso "Reporte ciudadano no verificado" y enlace "Ver fuente (prensa)" solo para URL http/https), `apps/web/src/features/map/reportsLayers.ts` (crea/actualiza source+heat+puntos) y `MapView.tsx` (popup al click + cursor pointer). Tests: `pointLayer.test.ts`, `popupContent.test.ts`.
* Decisiones nuevas: ninguna. Se usa circle layer (sin assets de iconos) y se diferencia prensa por borde/enlace; acciones Confirmar/Marcar/Baja quedan para F6/F7.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificación real: `npm run check` verde (lint, typecheck, 11 archivos de test / 38 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (puntos, popup, enlace de prensa).
* Próximo paso: F4.6 [AGENTE] (selector calor/puntos, leyenda y aviso), previo OK del usuario.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.4)

* Completado: F4.4 [AGENTE] (capa de calor en MapLibre): `apps/web/src/features/reports/reportsGeoJson.ts` (GeoJSON con `weight` y propiedades públicas), `apps/web/src/features/map/heatmapLayer.ts` (paint: weight desde `["get","weight"]`, intensidad/radio por zoom, rampa azul->cian->amarillo->naranja->rojo), `apps/web/src/features/map/reportsHeatLayer.ts` (source/layer `reports`/`reports-heat`), `MapView.tsx` recibe `reports` y actualiza la capa al cargar/cambiar datos, `App.tsx` conecta `useReports()` al mapa. Tests: `reportsGeoJson.test.ts`, `heatmapLayer.test.ts`.
* Decisiones nuevas: ninguna. La capa de calor usa `maxzoom: 17` y opacidad que baja al acercar para preparar F4.5 (puntos a zoom alto).
* Cambios en esquema / variables / endpoints: sin cambios. Consume datos ya expuestos por `useReports`/`GET /api/reports`.
* Verificación real: `npm run check` verde (lint, typecheck, 9 archivos de test / 31 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmación visual del usuario (geocerca + calor con seed) y F4.5-F4.8.
* Próximo paso: F4.5 [AGENTE] (capa de puntos), previo OK del usuario.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.3)

* Completado: F4.3 [AGENTE] (`apps/web/src/features/reports/useReports.ts` hook con TanStack Query contra `/api/reports`; `apps/web/src/features/reports/reportsApi.ts` con tipos `PublicReport`/`ReportsResponse`, `DEFAULT_REPORT_FILTERS` (30 días), `buildReportsSearchParams` y `fetchReports`; `apps/web/src/features/reports/reportsApi.test.ts`).
* Decisiones nuevas: ninguna. El hook usa queryKey `['reports', filters]`, `staleTime` 60 s y respeta `AbortSignal` de TanStack Query; la serialización de filtros coincide con la API (`días`, `tipos` CSV, `franja`, `violencia`).
* Cambios en esquema / variables / endpoints: sin cambios. Consume GET /api/reports existente.
* Verificación real: `npm run check` verde (lint, typecheck, 7 archivos de test / 28 tests, build).
* Pendientes o bloqueos: sin bloqueos. El hook aún no se conecta a la UI del mapa (eso queda para F4.4/F4.5).
* Próximo paso: F4.4 [AGENTE] (capa de calor), previo OK del usuario.

### Cierre de sesión 26/12/2026 - OpenCode / DeepSeek V4.1 Flash

* Pasos hechos: F4.2 completo (componente `MapView` en MapLibre, corrección de carga de `.env` raíz en API y Vite, corrección de URL del worker de MapLibre para Vite, geocerca ajustada tras validación visual a `-59.08..-58.875`, `-27.545..-27.378` con test de regresión y seed alineado). Commits: `4c02ab9`, `6148b31`, `933dfd9`, `381efde`.
* Decisiones nuevas: ninguna. Se confirman los valores finales de la geocerca en §1 y se mantiene D-025 (MapTiler `dataviz-v4`/`dataviz-v4-dark`, restricción a `localhost`/`127.0.0.1`).
* Cambios en esquema / variables / endpoints: sin cambios de esquema ni endpoints. `.env` sigue en la raíz e ignorado por Git; `apps/web/vite.config.ts` usa `envDir: '../..'` y `apps/api/src/server.ts` carga `../../../.env` explícitamente.
* Pendientes: F4.3-F4.8 (mapa), F5 (filtros), F6 (reporte ciudadano), F7 (votos y bajas), F8 (admin), F9-F15; falta que el usuario confirme visualmente el rectángulo ajustado o dé OK para seguir.
* Bloqueos: ninguno. Repositorio remoto `origin/main` actualizado con `git push`.
* Próximo paso: F4.3 [AGENTE] (hook `useReports(filters)` con TanStack Query contra `/api/reports`), previo OK del usuario.
* Verificación del cierre: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build); `git status` limpio; `.env` ignorado y sin secretos en archivos rastreados ni en commits.

### Sesión 25/12/2026 - OpenCode / Big Pickle (F4.2)

* Completado: F4.2 [AGENTE]: `apps/web/src/features/map/MapView.tsx` (MapLibre GL v6: centro `-58.9775, -27.4615`, zoom 12, `minZoom` 10, `maxBounds` = geocerca + 0,01°, controles de zoom y escala, atribución MapTiler/OSM siempre visible, estilos `dataviz-v4`/`dataviz-v4-dark` según `prefers-color-scheme`, `fadeDuration: 0` con `prefers-reduced-motion`, contorno punteado de la geocerca para validación visual, mensaje accesible si falta `VITE_MAPTILER_KEY`), `apps/web/src/vite-env.d.ts` y `apps/web/src/App.tsx` (reemplaza el placeholder "API OK" por el mapa).
* Validación de la geocerca: se comparó `GRAN_RESISTENCIA_BBOX` con los bboxes devueltos por MapTiler Geocoding para Resistencia `[-59.0743, -27.5137, -58.8990, -27.3801]`, Barranqueras `[-58.9721, -27.5331, -58.8807, -27.4533]`, Fontana `[-59.0664, -27.4375, -59.0099, -27.3976]` y Puerto Vilelas `[-58.9576, -27.5397, -58.8888, -27.5020]`; la primera bbox (`-59.12..-58.85`, `-27.56..-27.36`) los contenía, pero la validación visual del usuario mostró que incluía Puerto Tirol y parte de Corrientes Capital, así que se ajustó a `-59.08..-58.875`, `-27.545..-27.378` (ver sesión 26/12 abajo).
* Corrección de carga de `.env` (reportada por el usuario al probar F4.2): `.env` está en la raíz del monorepo, pero Vite lo buscaba en `apps/web` y `dotenv/config` en `apps/api` (cwd del workspace), por eso el frontend no veía `VITE_MAPTILER_KEY` y la API fallaba con variables `undefined`. Se agregó `envDir: '../..'` en `apps/web/vite.config.ts` y carga explícita de `../../../.env` desde `apps/api/src/server.ts` (sin exponer secretos: Vite solo inyecta variables `VITE_`). Verificado en `npm run dev`: `[api] injected env (13) from ..\..\.env`, `/api/health` 200, `/api/reports?dias=30` 200 (`count=8`) y `VITE_MAPTILER_KEY` inyectado en el módulo transformado de `MapView` (20 caracteres, valor nunca impreso).
* Corrección del worker de MapLibre (reportada por el usuario: mapa gris y `Error: Worker failed to load`): Vite preempaqueta `maplibre-gl` en dev y la URL relativa que calcula la librería (`./maplibre-gl-worker.mjs`) deja de existir. Se agregó `setWorkerUrl(maplibreWorkerUrl)` en `MapView.tsx` usando `import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'` (soportado por Vite 8 en dev y build). Verificado: build emite `dist/assets/maplibre-gl-worker-*.js` (506 kB) y en dev la URL del worker responde 200 `text/javascript`.
* Decisiones nuevas: ninguna. Valores finales registrados en §1 y arriba; se usa `Map` como import nombrado porque maplibre-gl 6.23.1 no tiene export default.
* Cambios en esquema / variables / endpoints: sin cambios de esquema ni endpoints; se consume `VITE_MAPTILER_KEY` (F4.1) desde el frontend.
* Verificación real: `npm run check` verde (lint, typecheck, 6 archivos de test / 23 tests, build); estilos `dataviz-v4` y `dataviz-v4-dark` respondieron 200 con la clave local; tiles raster z11 descargadas correctamente. Tras los fixes de `.env` y worker, el bundle de `web` pasó de 329 kB a 1.326 kB (antes MapLibre se eliminaba por dead-code al ser la clave `undefined`), se emite el worker aparte (506 kB) y `npm run dev` respondió 200 en `/`, `/src/features/map/MapView.tsx`, la URL del worker, `/api/health` y `/api/reports?dias=30`.
* Pendientes o bloqueos: sin bloqueos. El modelo no puede ver imágenes, por eso la validación cuantitativa se hizo con geocodificación y la confirmación visual se delega al usuario (tutorial en el chat).
* Próximo paso: F4.3 [AGENTE] (hook `useReports`), previo OK del usuario tras confirmar el contorno de la geocerca.

### Sesión 26/12/2026 - OpenCode / Big Pickle (F4.2 ajuste de geocerca)

* Completado: ajuste de la geocerca tras la validación visual del usuario (el mapa ya cargaba bien, pero el rectángulo abarcaba Puerto Tirol arriba a la izquierda y parte de Corrientes Capital a la derecha).
* Cambios: `packages/shared/src/geo.ts` → `GRAN_RESISTENCIA_BBOX = { minLng: -59.08, minLat: -27.545, maxLng: -58.875, maxLat: -27.378 }` y `GRAN_RESISTENCIA_CENTER = { lng: -58.9775, lat: -27.4615 }`. La nueva bbox cubre los distritos municipales de las 4 localidades (según MapTiler Geocoding) con ~0,6 km de margen y deja fuera los centros de Puerto Tirol (`-27.3751, -59.0875`) y Corrientes Capital (`-27.4687, -58.8312`). Se agregó un test de regresión en `packages/shared/src/shared.test.ts` (4 localidades dentro, Puerto Tirol y Corrientes fuera), se bajó `BOUNDS_MARGIN` a 0,01 en `MapView.tsx` y se alineó el `BBOX` de `scripts/seed.mjs` con la geocerca nueva.
* Decisiones nuevas: ninguna; quedan registrados los valores finales de la geocerca en §1.
* Verificación real: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta que el usuario confirme visualmente que el rectángulo ajustado ya no incluye Puerto Tirol ni Corrientes.
* Próximo paso: F4.3 [AGENTE] (hook `useReports`), previo OK del usuario.

### Cierre de sesión 25/12/2026 - OpenCode / Big Pickle

* Pasos hechos: F3.1, F3.2, F3.3, F3.4, F3.5 (F3 completa) y F4.1 (completado por el usuario). Detalle en el registro de sesiones de abajo.
* Decisiones nuevas: ninguna. Registro operativo bajó D-025 (MapTiler: estilos `dataviz-v4` claro / `dataviz-v4-dark` oscuro; restricción Allowed HTTP Origins a `localhost` y `127.0.0.1`); geocerca inicial de `packages/shared` marcada como provisional hasta F4.2.
* Cambios en esquema / variables / endpoints: sin cambios de esquema. Endpoints nuevos `GET /api/settings` y `GET /api/reports`; `VITE_MAPTILER_KEY` configurada en `.env` local (ignorado por Git, nunca compartida).
* Pendientes: F4.2-F4.8 (mapa), F5 (filtros), F6 (reporte ciudadano), F7 (votos y bajas), F8 (admin), F9-F15; validar geocerca a ojo en F4.2.
* Bloqueos: ninguno. El usuario pidió no avanzar a F4.2 por ahora.
* Próximo paso: F4.2 [AGENTE] (componente `MapView` con MapLibre, validación visual de la geocerca), previo OK del usuario.
* Verificación del cierre: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build); `git status` limpio salvo documentación de cierre; `.env` ignorado y no rastreado; sin secretos en commits.

### Sesión 25/12/2026 - OpenCode / Big Pickle / Usuario (F4.1)

- Completado: F4.1 [TUTORIAL] por el usuario: API key de MapTiler creada y restringida en Allowed HTTP Origins a `localhost` y `127.0.0.1` (el panel no acepta `http://` ni `:5173`), estilos base `dataviz-v4` (claro) y `dataviz-v4-dark` (oscuro), clave guardada en `.env` como `VITE_MAPTILER_KEY` y verificada en PowerShell (`VITE_MAPTILER_KEY: configurada`, sin exponer el valor).
- Decisiones nuevas: ninguna (se registra la restricción de dominios y estilos elegidos bajó D-025).
- Cambios en esquema / variables / endpoints: sin cambios de esquema ni endpoints; `VITE_MAPTILER_KEY` configurada en `.env` local (ignorado por Git, clave nunca compartida).
- Pendientes o bloqueos: sin bloqueos. El usuario pidió **no avanzar a F4.2** por ahora.
- Próximo paso: F4.2 (componente `MapView`, validación visual de la geocerca), previo OK del usuario.

### Sesión 25/12/2026 - OpenCode / Big Pickle (F3.5)

- Completado: F3.5 (tests de API para filtros/límites y no-filtración de campos sensibles en JSON público; refuerzo de `apps/api/src/routes/public.test.ts`).
- Decisiones nuevas: ninguna.
- Cambios en esquema / variables / endpoints: sin cambios.
- Pendientes o bloqueos: sin bloqueos.
- Verificación real: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build). Prueba real local contra DB dev: `GET /api/reports?dias=30` respondió 200 con `count=8` y solo campos de lista blanca (sin `reporter_hash`/notas/emails).
- Próximo paso: F4.1 [TUTORIAL] (MapTiler), previo OK del usuario.

### Sesión 25/12/2026 - OpenCode / Big Pickle (F3.4)

- Completado: F3.4 (`GET /api/settings` y `GET /api/reports` en `apps/api/src/routes/public.ts`, registrados desde `createApp`).
- Decisiones nuevas: ninguna. Los filtros se validan con zod (`días` default 30, `tipos` CSV validado contra catálogo, `franja`/`violencia` enums); respuesta de reportes usa lista blanca (`publicReportSchema`) y nunca expone `reporter_hash`/notas/emails.
- Cambios en esquema / variables / endpoints: endpoints nuevos `GET /api/settings` (lee `public_settings`) y `GET /api/reports` (lee `reports_in_range`). Sin cambios de esquema.
- Pendientes o bloqueos: sin bloqueos.
- Verificación real: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build). Tests de ruta cubren filtros inválidos, defaults y no-filtración de campos sensibles.
- Próximo paso: F3.5 (tests de API), previo OK del usuario.

### Sesión 25/12/2026 - OpenCode / Big Pickle (F3.3)

- Completado: F3.3 (`packages/shared`: catálogos/tipos/labels de docs/01 §6, geocerca bbox + `snap` 0.0005°, esquemas zod para reporte/filtros/voto/baja).
- Decisiones nuevas: geocerca inicial = bbox Gran Resistencia (lng -59.12..-58.85, lat -27.56..-27.36, centro -58.9839/-27.4606) marcada como provisional hasta validación visual en F4.2.
- Cambios en esquema / variables / endpoints: sin cambios de esquema. `@mapa/shared` ahora exporta catálogos/geo/schemas y depende de zod; `packages/shared/tsconfig.json` habilita `allowImportingTsExtensions`.
- Pendientes o bloqueos: sin bloqueos.
- Verificación real: `npm run check` verde (lint, typecheck, 5 archivos de test / 19 tests, build).
- Próximo paso: F3.4 (GET /api/settings y GET /api/reports), previo OK del usuario.

### Sesión 24/12/2026 - OpenCode / Big Pickle (F3.2)

- Completado: F3.2 (middlewares en `apps/api/src/lib/middleware.ts` + `security.ts`: cabeceras de seguridad y `no-store`, límite de cuerpo 16 KB, verificación de `Origin` en métodos que modifican, manejo de errores genérico/`internal_error` sin filtrar detalles ni cuerpos/IP).
- Decisiones nuevas: ninguna. Nota técnica: se agregó `vitest.config.ts` con `testTimeout: 30000` porque los tests DB de F2.6 daban timeout por arranque/entorno (pasaban en corrida aislada).
- Cambios en esquema / variables / endpoints: sin cambios de esquema. `createApp` acepta `appOrigin` opcional para tests; runtime usa `APP_ORIGIN` validado.
- Pendientes o bloqueos: sin bloqueos.
- Verificación real: `npm run check` verde (lint, typecheck, 4 archivos de test / 14 tests, build).
- Próximo paso: F3.3 (packages/shared: catálogos, tipos, esquemas zod, geocerca y snap), previo OK del usuario.

### Sesión 24/12/2026 - OpenCode / Big Pickle (F3.1)

- Completado: F3.1 (`apps/api/src/lib/env.ts` con validación zod y error claro; `apps/api/src/lib/db.ts` con conexión postgres usando `DATABASE_URL`; `server.ts` carga env validado y cierra DB al apagar).
- Decisiones nuevas: ninguna (se aplicó docs/02 sección 5). Variables de fases futuras (Turnstile/MapTiler) quedan opcionales en el schema hasta F4.1/F6.1; las requeridas para runtime actual fallan con mensaje claro.
- Cambios en esquema / variables / endpoints: sin cambios de esquema. Nuevo módulo de env/db en API; sin endpoints nuevos.
- Pendientes o bloqueos: sin bloqueos. `.env` local tiene placeholders en secretos (no verificados por el agente); `loadEnv` los acepta por longitud pero el usuario debe usar valores reales antes de producción.
- Verificación real: `npm run check` verde (lint, typecheck, 3 archivos de test / 8 tests, build).
- Próximo paso: F3.2 (middlewares), previo OK del usuario.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.7)

* Completado: F2.7 (`scripts/purge.mjs` + script `job:purge`, prueba real contra `mapa_hurtos_test`).
* Decisiones nuevas: la purga de `report_votes` elimina filas >7 días (no nulifica `voter_hash`) porque `voter_hash` es NOT NULL y parte de la PK; los contadores ya están materializados en `reports`. `contact_email` se limpia en bajas cerradas (`accepted`/`rejected`) con `resolved_at` > 90 días.
* Cambios en esquema / variables / endpoints: sin cambios de esquema. Nuevo comando `npm run job:purge`.
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F3.1 (API base), previo OK del usuario. Fase 2 completa.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.6)

* Completado: F2.6 (pruebas de base de datos en `tests/db.test.ts` contra `mapa_hurtos_test`).
* Decisiones nuevas: los tests DB se saltean si faltan `DATABASE_URL_OWNER_TEST`/`DATABASE_URL_TEST`; la aserción de permiso acepta mensaje en español/inglés según locale de Postgres.
* Cambios en esquema / variables / endpoints: sin cambios.
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F2.7 (commit/cierre de fase DB), previo OK del usuario.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.5)

* Completado: F2.5 (`scripts/seed.mjs` + script `db:seed`).
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: sin cambios de esquema. Seed inserta ~150 reportes ficticios en `mapa_hurtos_dev` (dentro de bbox Gran Resistencia, coords ajustadas a grilla 0,0005°, fechas últimos ~360 días, mezcla visible/pending/hidden, algunos `source=press` con URL de ejemplo). Marcados con `admin_note='SEED: dato de prueba'`; el script rechaza DB no dev/test y evita duplicar salvo `--force`.
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F2.6 (pruebas de base de datos), previo OK del usuario.

### Sesión 22/12/2026 — OpenCode / Big Pickle (F2.4)

* Completado: F2.4 (migraciones `0001_extensions.sql`–`0005_permissions.sql` según docs/02 §6.2–6.5, aplicadas en dev y test).
* Decisiones nuevas: —
* Cambios en esquema / variables / endpoints: enums (13), tablas (`admin_users`, `admin_sessions`, `reports`, `report_votes`, `app_settings`, `takedown_requests`, `auth_attempts`, `admin_audit_log`), funciones/vistas/triggers (`today_ar`, `touch_updated_at`, `apply_vote`, `public_reports`, `public_settings`, `reports_in_range`) y permisos de `mapa_app` (sin UPDATE/DELETE en `admin_audit_log`).
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F2.5 (semillas de desarrollo), previo OK del usuario.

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
* Próximo paso: F1.10 [TUTORIAL] (opcional) repositorio remoto en GitHub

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
* Pendientes o bloqueos: sin bloqueos. El usuario actualizó Node 24.14.1 → 24.24.0 (npm 11.21.3); verificado con `node -v`, `npm -v` y `Get-Command node`. El directorio aún no es repo Git (F1.1), por eso estos pasos no tienen commit. F0.4 confirmado por el usuario (servicio `postgresql-x64-18` Running, puerto 5432 en escucha). F0.5 confirmado: PostGIS 3.7.0 disponible (`postgis.control` y `postgis-3.dll` en `D:\\Program Files\\PostgreSQL\\18`).
* Próximo paso: F0.8 (cuentas recomendadas)
