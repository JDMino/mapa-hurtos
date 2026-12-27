뿯붿# 04 ┬뿯½ Estado y decisiones

> \\\*\\\*Fuente de verdad del progreso.\\\*\\\* El agente lo lee al empezar cada sesi├│n y lo actualiza al terminar cada paso. Si otro documento lo contradice, manda este.

Ultima actualizacion: 27/12/2026 - Documentacion v3 (desarrollo local con OpenCode, sin Docker, API propia). Cierre de sesion: F5.4 completo (copiar enlace). F5 completa.

## 1\. Entorno (completar en F0)

|Dato|Valor|
|-|-|
|Sistema operativo / shell|Windows (`win32 x64`) ┬뿯½ PowerShell 5.1.26100.10248 (Desktop)|
|Git (versi├│n) ┬뿯½ identidad configurada|2.49.0.windows.1 ┬뿯½ `JDMino <jdminogomez@gmail.com>`|
|Node.js ┬뿯½ npm (versi├│n)|v24.24.0 ┬뿯½ 11.21.3 ┬뿯½ rama 24 en LTS, 뿯½뿯½뿯½ 20 뿯½뿯½뿯½ (parche aplicado y verificado el 21/12/2026)|
|PostgreSQL (versi├│n) ┬뿯½ servidor activo|18.6 (뿯½뿯½뿯½ 14 뿯½뿯½뿯½) ┬뿯½ servicio `postgresql-x64-18` Running, puerto 5432 en escucha y conexi├│n `psql -U postgres` confirmada por el usuario (F0.4)|
|PostGIS disponible (versi├│n)|3.7.0 ┬뿯½ instalado y disponible para PG 18 (verificado: `postgis.control` con `default\\\_version = 3.7.0` y `postgis-3.dll`; consulta `pg\\\_available\\\_extensions` confirmada por el usuario)|
|VS Code|1.151.1 (x64) ┬뿯½ extensiones ESLint, Prettier y Tailwind CSS IntelliSense instaladas (F0.9)|
|OpenCode y modelo en uso|OpenCode ┬뿯½ modelo `opencode/big-pickle` (Big Pickle)|
|Docker|**No se usa** (PC de baja potencia)|
|Repositorio remoto|GitHub: `https://github.com/JDMino/mapa-hurtos.git` (p├║blico, rama `main`, F1.10)|
|Geocerca final validada|bbox `minLng -59.08, maxLng -58.875, minLat -27.545, maxLat -27.378`; centro `-58.9775, -27.4615`; zoom 12; `maxBounds` = bbox + 0,01° (F4.2, ajustada tras validacion visual del usuario: cubre Resistencia, Barranqueras, Fontana y Puerto Vilelas con ~0,6 km de margen y excluye Puerto Tirol y Corrientes Capital)|
|Hosting elegido|*(F12.2)*|
|Email de contacto del proyecto|*(F9.3)*|

> No guardar ac├뿯½ claves, contrase├뿯▽as ni secretos.

## 2\. Resumen del estado

* **Hecho:** idea validada, alcance definido, prototipo visual (`docs/referencia-prototipo.html`), documentacion v3, F0 completo, F1 completo (repo/workspaces/calidad/env/health test/remoto GitHub), F2 completo (bootstrap, migraciones 0001-0005, seed, tests DB, purge), F3 completo (`env.ts`+`db.ts`, middlewares de seguridad/origin/body-limit/errores, `packages/shared` con catalogos+zod+geo/snap, `GET /api/settings` y `GET /api/reports` con filtros validados y lista blanca, tests API) y F4 completo (`MapView` en MapLibre, geocerca ajustada, hook `useReports(filters)`, calor/puntos con popup, selector de vista, leyenda/aviso, estados/banner y boton "mi ubicacion"), F5.1 completo (estado de filtros y vista en la URL), F5.2 completo (UI mobile first de filtros con panel colapsable y restablecer), F5.3 completo (tests del mapeo filtros ↔ URL ↔ parámetros de API) y F5.4 completo (botón "copiar enlace" de la vista actual).
* **En curso:** ---
* **Pendientes:** F6-F15. Validaciones visuales de F4.1-F4.8 confirmadas por el usuario (geocerca, calor, puntos/popup, selector/leyenda/aviso, overlay mobile, estados/banner y mi ubicacion); falta confirmacion visual de F5.1-F5.4.
* **Proximo paso:** F6.1 [TUTORIAL] (Turnstile en modo prueba: obtener claves de prueba de Cloudflare y cargarlas en `.env`), previo OK del usuario.
* **Bloqueos:** ninguno

## 3\. Avance por fase

* \[x] **F0** Verificaci├│n del entorno (F0.1뿯½뿯½뿯½F0.10)
* \[x] **F1** Repositorio y esqueleto (F1.1뿯½뿯½뿯½F1.10)
* [x] **F2** Base de datos local (F2.1?F2.7) ? completa
* [x] **F3** API base (F3.1-F3.5) — completa
* [x] **F4** Mapa (F4.1-F4.8) - completa
* [x] **F5** Filtros (F5.1뿯½뿯½뿯½F5.4)
* \[ ] **F6** Reporte ciudadano (F6.1뿯½뿯½뿯½F6.6)
* \[ ] **F7** Votos y bajas (F7.1뿯½뿯½뿯½F7.4)
* \[ ] **F8** Panel de administraci├│n (F8.1뿯½뿯½뿯½F8.17)
* \[ ] **F9** Contenido, legal y marca (F9.1뿯½뿯½뿯½F9.5)
* \[ ] **F10** PWA, accesibilidad, rendimiento (F10.1뿯½뿯½뿯½F10.4)
* \[ ] **F11** Pruebas y seguridad (F11.1뿯½뿯½뿯½F11.6) 뿯½뿯½뿯½ **Hito: MVP local**
* \[ ] **F12** Preparar el despliegue (F12.1뿯½뿯½뿯½F12.5)
* \[ ] **F13** Despliegue gratuito (F13.1뿯½뿯½뿯½F13.9)
* \[ ] **F14** Siembra y lanzamiento (F14.1뿯½뿯½뿯½F14.6)
* \[ ] **F15** Portfolio (F15.1뿯½뿯½뿯½F15.4)

Pasos hechos: F0.1, F0.2, F0.4, F0.5, F0.8, F0.9, F0.10 (F0.3, F0.6 y F0.7 no aplican), F1.1, F1.2, F1.3, F1.4, F1.5, F1.6, F1.7, F1.8, F1.9, F1.10, F2.1, F2.2, F2.3, F2.4, F2.5, F2.6, F2.7, F3.1, F3.2, F3.3, F3.4, F3.5, F4.1, F4.2, F4.3, F4.4, F4.5, F4.6, F4.7, F4.8, F5.1, F5.2, F5.3, F5.4

## 4\. Registro de decisiones

|ID|Decisi├│n|Motivo|Estado|
|-|-|-|-|
|D-001|Alcance: Gran Resistencia (Resistencia, Barranqueras, Fontana, Vilelas)|Acotar el arranque en fr├뿯½o|Tomada|
|D-002|Reportes an├│nimos, sin cuentas p├║blicas|Menos fricci├│n y menos datos personales|Tomada|
|D-003|**Sin texto libre**: solo campos con opciones predefinidas|Evitar datos personales y acusaciones; datos limpios|Tomada|
|D-004|Ubicaci├│n ajustada en el servidor a grilla de 0,0005┬뿯▽ (\~50 m)|Proteger domicilios|Tomada|
|D-005|Hora como franja y fecha, no hora exacta|Reducir reidentificaci├│n|Tomada|
|D-006|Frontend: React + TS + Vite + Tailwind + MapLibre GL + TanStack Query|Est├뿯½ndar y liviano|Tomada|
|D-007|**Desarrollo local primero, sin Docker**; despliegue online gratuito despu├뿯½s|PC de baja potencia|Tomada|
|D-008|**Backend propio: API Hono (TypeScript) sobre PostgreSQL + PostGIS**, reemplaza el plan inicial con Supabase local|Supabase local exige Docker; la API propia corre con lo ya instalado y es portable|Tomada|
|D-009|API siempre en `/api` y mismo origen (proxy de Vite en dev)|Cookies `SameSite=Strict` sin CORS|Tomada|
|D-010|C├│digo de la API separado en `app.ts` (sin servidor) y `server.ts` (Node); acceso a base solo v├뿯½a `lib/db.ts`|Portabilidad al despliegue|Tomada|
|D-011|La API usa el rol `mapa\\\_app` de permisos m├뿯½nimos; migraciones con `mapa\\\_owner`|Defensa en profundidad|Tomada|
|D-012|Escrituras p├║blicas solo v├뿯½a API con validaci├│n, Turnstile y l├뿯½mites|Seguridad y antiabuso|Tomada|
|D-013|Hash de IP con pepper y rotaci├│n diaria; purga a los 7 d├뿯½as|Limitar abuso sin guardar IP|Tomada|
|D-014|**Un ├║nico administrador**, creado por script local, sin registro p├║blico|Superficie de ataque m├뿯½nima|Tomada|
|D-015|Auth del admin propia: bcrypt + sesi├│n en cookie `httpOnly` (token hasheado en base) + **MFA TOTP obligatorio** + bloqueo por intentos|Seguridad sin depender de Supabase Auth|Tomada|
|D-016|Panel en `/admin`, carga diferida, `noindex`, sin enlaces p├║blicos|No pesa en el bundle p├║blico ni se indexa|Tomada|
|D-017|Borrado en dos niveles: l├│gico (`deleted`) y definitivo con doble confirmaci├│n|Evitar p├뿯½rdidas accidentales|Tomada|
|D-018|Auditor├뿯½a de acciones del admin escrita por la API en la misma transacci├│n; el rol de la app no puede modificarla ni borrarla|Trazabilidad e inmutabilidad pr├뿯½ctica|Tomada|
|D-019|Configuraci├│n operable desde el panel (interruptores, banner, umbrales, l├뿯½mites)|Reaccionar a abuso sin desplegar|Tomada|
|D-020|Moderaci├│n en dos capas: ocultamiento autom├뿯½tico por marcas + revisi├│n del admin|Poca carga operativa|Tomada|
|D-021|Bajas con email opcional visible solo al admin; retenci├│n 90 d├뿯½as tras resolver|Canal de reclamos con m├뿯½nimo dato personal|Tomada|
|D-022|Reportes de prensa cargados solo por el admin, con URL de fuente, sin copiar texto ni nombres|Sembrar sin riesgo de derechos de autor ni datos personales|Tomada|
|D-023|Filtros de tiempo por fecha ("24 h" = hoy y ayer)|Guardamos fecha y franja|Tomada|
|D-024|Estado de filtros en la URL|Compartir vistas|Tomada|
|D-025|Tiles: MapTiler (capa gratuita); alternativa Protomaps|No usar tiles p├║blicos de OSM|Tomada (clave local F4.1: estilos `dataviz-v4` claro / `dataviz-v4-dark` oscuro; restriccion por dominio `localhost` y `127.0.0.1`)|
|D-026|Turnstile con claves de prueba en local; reales en despliegue|Probar sin cuenta de producci├│n|Tomada|
|D-027|Migraciones SQL con runner propio (`scripts/migrate.mjs`)|Pocas dependencias, f├뿯½cil de auditar|Tomada|
|D-028|Pruebas con Vitest; Playwright opcional y al final|PC de baja potencia|Tomada|
|D-029|Trabajo con OpenCode y modelo gratuito: `AGENTS.md` corto, pasos chicos, permisos en `ask`, protocolo de tutorial|Mitigar limitaciones del modelo|Tomada|
|D-030|Hosting y base online|Depende de condiciones vigentes|**Pendiente** (F12.2)|
|D-031|Nombre definitivo del proyecto|뿯½뿯½뿯½|**Pendiente** (F9.3)|
|D-032|Dominio propio o subdominio gratuito de la plataforma|뿯½뿯½뿯½|**Pendiente** (F13.3)|
|D-033|TypeScript 6.0.3 (en vez del 7.1.2 de create-vite 9)|`typescript-eslint@8.77` exige `typescript <6.1.0`; mantener ESLint oficial y TS estricto|Tomada|

## 5\. Preguntas abiertas

* ┬┐Hay datos georreferenciados abiertos del Ministerio de Seguridad de Chaco o de la Municipalidad de Resistencia? (consultar).
* Compatibilidad del driver SQL con la plataforma de despliegue (F12.1).
* L├뿯½mites vigentes de planes gratuitos: tiles, base de datos, solicitudes, pausas por inactividad (F12.1).
* Estrategia de respaldo en plan gratuito (F13.7).
* Revisi├│n legal de T├뿯½rminos y Privacidad (F9.3).

## 6\. Formato para registrar el avance

```
### Sesi├│n <fecha> 뿯½뿯½뿯½ <modelo usado>
- Completado: F?.?, F?.?
- Decisiones nuevas: D-0xx ...
- Cambios en esquema / variables / endpoints: ...
- Pendientes o bloqueos: ...
- Pr├│ximo paso: F?.?
```

## 7\. Historial de la documentaci├│n

|Fecha|Cambio|
|-|-|
|20/12/2026|v1뿯½뿯½뿯½v2: descripci├│n, plan y administraci├│n (enfoque con Supabase y Docker)|
|20/12/2026|**v3:** desarrollo local con OpenCode y modelo gratuito, sin Docker; backend propio Hono + PostgreSQL local; auth de admin propia con MFA; plan local-first con etiquetas \[AGENTE]/\[TUTORIAL]; se agregan `AGENTS.md`, `opencode.json` y `docs/05-GUIA-OPENCODE.md`|

## 8. Registro de sesiones

### Cierre de sesion 26/12/2026 - OpenCode / Big Pickle

* Pasos hechos: F4.3-F4.8 completados (hook useReports, calor, puntos+popup, selector/leyenda/aviso, estados+banner, mi ubicacion) + ajustes mobile del overlay validados por el usuario. Commits: aa3a0be, 389c639, a429ae7, b2fed75, 0803034, 99f7cd3, c72298d, c2bbfd9.
* Decisiones nuevas: ninguna (modo de vista sigue local; F5.1 lo pasa a URL).
* Cambios en esquema / variables / endpoints: sin cambios. Se consumen endpoints existentes /api/reports y /api/settings.
* Pendientes: F5-F15. Sin confirmaciones visuales pendientes de F4.
* Bloqueos: ninguno.
* Proximo paso: F5.1 [AGENTE] (estado de filtros en la URL: dias, tipos, franja, violencia, vista).
* Verificacion del cierre: 
pm run check verde (lint, typecheck, 13 archivos de test / 43 tests, build); git status limpio; .env ignorado; sin secretos en archivos rastreados.

### Sesion 27/12/2026 - OpenCode / Big Pickle (F5.4)

* Completado: F5.4 [AGENTE] (botón "copiar enlace"): `apps/web/src/features/map/MapOverlay.tsx` agrega un botón siempre visible junto a "Filtros"/"Ocultar" que arma la URL canónica de la vista actual (`origin + pathname + buildViewStateSearch(viewState) + hash`) y la copia con `navigator.clipboard.writeText`; muestra confirmación o un mensaje claro si el navegador no permite copiar, con limpieza del timer al desmontar. F5 queda completa.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 14 archivos de test / 50 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (copiar enlace y pegarlo en otra pestaña para verificar la vista).
* Proximo paso: F6.1 [TUTORIAL] (Turnstile en modo prueba), previo OK del usuario.

### Sesion 27/12/2026 - OpenCode / Big Pickle (F5.3)

* Completado: F5.3 [AGENTE] (tests del mapeo filtros ↔ URL ↔ parámetros de API): nuevo `apps/web/src/features/filters/urlFilters.test.ts` con 7 tests que cubren defaults, URL completa del ejemplo de docs/02, descarta de valores inválidos, límites de días, deduplicación/orden canónico de tipos, round-trip URL → estado → URL, y validación de los parámetros generados contra `reportFiltersSchema` de `@mapa/shared` (sin filtrar `vista`).
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 14 archivos de test / 50 tests, build).
* Pendientes o bloqueos: sin bloqueos.
* Proximo paso: F5.4 [AGENTE] (botón "copiar enlace" de la vista actual), previo OK del usuario.

### Sesion 27/12/2026 - OpenCode / Big Pickle (F5.2)

* Completado: F5.2 [AGENTE] (UI mobile first de filtros): nuevo `apps/web/src/features/filters/FilterPanel.tsx` con período (24 h / semana / mes / año), tipos en chips multiselección, franja horaria, modalidad (violencia), vista (calor/puntos/ambos) y botón "Restablecer"; `MapOverlay.tsx` recibe `viewState`/`onViewStateChange`, integra el panel dentro del bloque colapsable (botón "Filtros"/"Ocultar") y limita su alto con scroll en pantallas chicas; `App.tsx` conecta el estado de la URL al panel y a la consulta de reportes.
* Decisiones nuevas: ninguna. Períodos 1/7/30/365 días según docs/01; si la URL trae un período personalizado se muestra el número de días y ningún preset queda presionado.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (panel en mobile/desktop, filtros y restablecer).
* Proximo paso: F5.3 [AGENTE] (tests del mapeo filtros ↔ URL ↔ parámetros de API), previo OK del usuario.

### Sesion 27/12/2026 - OpenCode / Big Pickle (F5.1)

* Completado: F5.1 [AGENTE] (estado de filtros en la URL): `apps/web/src/features/filters/urlFilters.ts` (parseo y serializacion canonica de `dias`, `tipos`, `franja`, `violencia`, `vista` con defaults 30 dias / `ambos`, descartando valores invalidos y deduplicando/ordenando tipos) y `useUrlFilters.ts` (sincronizacion con `location.search` via `replaceState` en carga inicial y `pushState` en cambios, con soporte de `popstate`); `App.tsx` conecta ese estado a `useReports(toReportFilters(viewState))` y al selector de vista del mapa.
* Decisiones nuevas: ninguna (D-024 se implementa sin agregar router).
* Cambios en esquema / variables / endpoints: sin cambios; se consumen `/api/reports` y `/api/settings` existentes.
* Verificacion real: `npm run check` verde (lint, typecheck, 13 archivos de test / 43 tests, build); ademas se probo el parseo/serializado con `tsx` (URL con filtros validos, valores invalidos y defaults).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (cambiar vista y recargar / compartir enlace).
* Proximo paso: F5.2 [AGENTE] (UI mobile first de filtros), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.8)

* Completado: F4.8 [AGENTE] (boton "mi ubicacion"): pps/web/src/features/map/MapView.tsx agrega un control discreto (debajo de +/-) que pide ubicacion al navegador solo al hacer click (
avigator.geolocation.getCurrentPosition), centra el mapa en la posicion obtenida y muestra mensaje claro si falta soporte o se deniega/falla el permiso. Sin tracking continuo.
* Decisiones nuevas: ninguna. Permiso opcional, sin guardar coordenadas del usuario.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: 
pm run check verde (lint, typecheck, 13 archivos de test / 43 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (boton mi ubicacion y comportamiento de permiso). F4 queda completa.
* Proximo paso: F5.1 [AGENTE] (filtros en la URL), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.7)

* Completado: F4.7 [AGENTE] (estados y banner): pps/web/src/features/settings/settingsApi.ts + useSettings.ts consumen GET /api/settings; pps/web/src/App.tsx conecta estados de useReports y banner de settings; pps/web/src/features/map/MapOverlay.tsx muestra cargando/error/sin resultados/contador de resultados y anner_text cuando existe. Test: settingsApi.test.ts.
* Decisiones nuevas: ninguna. El contador usa count de la API; el banner se muestra solo si anner_text no es nulo.
* Cambios en esquema / variables / endpoints: sin cambios. Consume GET /api/settings existente.
* Verificacion real: 
pm run check verde (lint, typecheck, 13 archivos de test / 43 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (estados y banner).
* Proximo paso: F4.8 [AGENTE] (boton "mi ubicacion"), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.6 overlay mobile colapsable)

* Completado: segundo ajuste visual de F4.6 en mobile (tambien en horizontal). `apps/web/src/features/map/MapOverlay.tsx` ahora muestra siempre el aviso compacto + boton `Controles`/`Ocultar`; el selector y la leyenda arrancan colapsados en pantallas chicas/rotadas (se abren por defecto solo desde 1024px de ancho) y el panel queda mas angosto (`max-w-sm`), sin tapar los botones de zoom. Accesible con `aria-expanded`/`aria-controls`.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 12 archivos de test / 41 tests, build).
* Pendientes o bloqueos: sin bloqueos. F4.7 no iniciado (esperando OK).
* Proximo paso: F4.7 [AGENTE] (estados y banner desde `/api/settings`), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.6 ajuste mobile)

* Completado: ajuste visual de F4.6 en mobile. `apps/web/src/features/map/MapOverlay.tsx` ahora reserva espacio a la derecha en pantallas chicas (`left-0 right-14 ... sm:right-0`) para no tapar los botones de zoom (`+`/`-`) de MapLibre ubicados arriba a la derecha; en desktop no cambia el layout. Confirmaciones visuales pendientes de F4.1-F4.6: todas OK segun el usuario.
* Decisiones nuevas: ninguna.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 12 archivos de test / 41 tests, build).
* Pendientes o bloqueos: sin bloqueos. F4.7 no iniciado (esperando OK).
* Proximo paso: F4.7 [AGENTE] (estados y banner desde `/api/settings`), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.6)

* Completado: F4.6 [AGENTE] (selector calor/puntos, leyenda y aviso): `apps/web/src/features/map/mapViewMode.ts` (modo `calor|puntos|ambos`, default `ambos`), `layerVisibility.ts` + test, `reportsLayers.ts` aplica visibilidad por modo, `MapView.tsx` recibe `mode`, `MapOverlay.tsx` (selector con `aria-pressed`, aviso "Reportes ciudadanos no verificados. Las ubicaciones son aproximadas.", leyenda por tipo con colores y nota de borde prensa/ciudadano), `App.tsx` maneja estado local del modo.
* Decisiones nuevas: ninguna. El modo queda en estado local por ahora; F5.1 lo llevará a la URL (`vista=`).
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 12 archivos de test / 41 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (selector/leyenda/aviso).
* Proximo paso: F4.7 [AGENTE] (estados y banner desde `/api/settings`), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.5)

* Completado: F4.5 [AGENTE] (capa de puntos a zoom alto + popup): `apps/web/src/features/map/pointLayer.ts` (circle layer `reports-points`, visible desde zoom 14, color por tipo + variacion de radio/contorno por tipo; borde oscuro para `source=press`), `apps/web/src/features/map/popupContent.ts` (HTML escapado con tipo/fecha/franja/violencia/confirmaciones, aviso "Reporte ciudadano no verificado" y enlace "Ver fuente (prensa)" solo para URL http/https), `apps/web/src/features/map/reportsLayers.ts` (crea/actualiza source+heat+puntos) y `MapView.tsx` (popup al click + cursor pointer). Tests: `pointLayer.test.ts`, `popupContent.test.ts`.
* Decisiones nuevas: ninguna. Se usa circle layer (sin assets de iconos) y se diferencia prensa por borde/enlace; acciones Confirmar/Marcar/Baja quedan para F6/F7.
* Cambios en esquema / variables / endpoints: sin cambios.
* Verificacion real: `npm run check` verde (lint, typecheck, 11 archivos de test / 38 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (puntos, popup, enlace de prensa).
* Proximo paso: F4.6 [AGENTE] (selector calor/puntos, leyenda y aviso), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.4)

* Completado: F4.4 [AGENTE] (capa de calor en MapLibre): `apps/web/src/features/reports/reportsGeoJson.ts` (GeoJSON con `weight` y propiedades publicas), `apps/web/src/features/map/heatmapLayer.ts` (paint: weight desde `["get","weight"]`, intensidad/radio por zoom, rampa azul->cian->amarillo->naranja->rojo), `apps/web/src/features/map/reportsHeatLayer.ts` (source/layer `reports`/`reports-heat`), `MapView.tsx` recibe `reports` y actualiza la capa al cargar/cambiar datos, `App.tsx` conecta `useReports()` al mapa. Tests: `reportsGeoJson.test.ts`, `heatmapLayer.test.ts`.
* Decisiones nuevas: ninguna. La capa de calor usa `maxzoom: 17` y opacidad que baja al acercar para preparar F4.5 (puntos a zoom alto).
* Cambios en esquema / variables / endpoints: sin cambios. Consume datos ya expuestos por `useReports`/`GET /api/reports`.
* Verificacion real: `npm run check` verde (lint, typecheck, 9 archivos de test / 31 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta confirmacion visual del usuario (geocerca + calor con seed) y F4.5-F4.8.
* Proximo paso: F4.5 [AGENTE] (capa de puntos), previo OK del usuario.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.3)

* Completado: F4.3 [AGENTE] (`apps/web/src/features/reports/useReports.ts` hook con TanStack Query contra `/api/reports`; `apps/web/src/features/reports/reportsApi.ts` con tipos `PublicReport`/`ReportsResponse`, `DEFAULT_REPORT_FILTERS` (30 dias), `buildReportsSearchParams` y `fetchReports`; `apps/web/src/features/reports/reportsApi.test.ts`).
* Decisiones nuevas: ninguna. El hook usa queryKey `['reports', filters]`, `staleTime` 60 s y respeta `AbortSignal` de TanStack Query; la serializacion de filtros coincide con la API (`dias`, `tipos` CSV, `franja`, `violencia`).
* Cambios en esquema / variables / endpoints: sin cambios. Consume GET /api/reports existente.
* Verificacion real: 
pm run check verde (lint, typecheck, 7 archivos de test / 28 tests, build).
* Pendientes o bloqueos: sin bloqueos. El hook aun no se conecta a la UI del mapa (eso queda para F4.4/F4.5).
* Proximo paso: F4.4 [AGENTE] (capa de calor), previo OK del usuario.

### Cierre de sesion 26/12/2026 - OpenCode / DeepSeek V4.1 Flash

* Pasos hechos: F4.2 completo (componente `MapView` en MapLibre, correccion de carga de `.env` raiz en API y Vite, correccion de URL del worker de MapLibre para Vite, geocerca ajustada tras validacion visual a `-59.08..-58.875`, `-27.545..-27.378` con test de regresion y seed alineado). Commits: `4c02ab9`, `6148b31`, `933dfd9`, `381efde`.
* Decisiones nuevas: ninguna. Se confirman los valores finales de la geocerca en §1 y se mantiene D-025 (MapTiler `dataviz-v4`/`dataviz-v4-dark`, restriccion a `localhost`/`127.0.0.1`).
* Cambios en esquema / variables / endpoints: sin cambios de esquema ni endpoints. `.env` sigue en la raiz e ignorado por Git; `apps/web/vite.config.ts` usa `envDir: '../..'` y `apps/api/src/server.ts` carga `../../../.env` explicitamente.
* Pendientes: F4.3-F4.8 (mapa), F5 (filtros), F6 (reporte ciudadano), F7 (votos y bajas), F8 (admin), F9-F15; falta que el usuario confirme visualmente el rectangulo ajustado o dé OK para seguir.
* Bloqueos: ninguno. Repositorio remoto `origin/main` actualizado con `git push`.
* Proximo paso: F4.3 [AGENTE] (hook `useReports(filters)` con TanStack Query contra `/api/reports`), previo OK del usuario.
* Verificacion del cierre: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build); `git status` limpio; `.env` ignorado y sin secretos en archivos rastreados ni en commits.

### Sesion 25/12/2026 - OpenCode / Big Pickle (F4.2)

* Completado: F4.2 [AGENTE]: `apps/web/src/features/map/MapView.tsx` (MapLibre GL v6: centro `-58.9775, -27.4615`, zoom 12, `minZoom` 10, `maxBounds` = geocerca + 0,01°, controles de zoom y escala, atribucion MapTiler/OSM siempre visible, estilos `dataviz-v4`/`dataviz-v4-dark` segun `prefers-color-scheme`, `fadeDuration: 0` con `prefers-reduced-motion`, contorno punteado de la geocerca para validacion visual, mensaje accesible si falta `VITE_MAPTILER_KEY`), `apps/web/src/vite-env.d.ts` y `apps/web/src/App.tsx` (reemplaza el placeholder "API OK" por el mapa).
* Validacion de la geocerca: se comparo `GRAN_RESISTENCIA_BBOX` con los bboxes devueltos por MapTiler Geocoding para Resistencia `[-59.0743, -27.5137, -58.8990, -27.3801]`, Barranqueras `[-58.9721, -27.5331, -58.8807, -27.4533]`, Fontana `[-59.0664, -27.4375, -59.0099, -27.3976]` y Puerto Vilelas `[-58.9576, -27.5397, -58.8888, -27.5020]`; la primera bbox (`-59.12..-58.85`, `-27.56..-27.36`) los contenía, pero la validacion visual del usuario mostró que incluía Puerto Tirol y parte de Corrientes Capital, así que se ajustó a `-59.08..-58.875`, `-27.545..-27.378` (ver sesión 26/12 abajo).
* Correccion de carga de `.env` (reportada por el usuario al probar F4.2): `.env` esta en la raiz del monorepo, pero Vite lo buscaba en `apps/web` y `dotenv/config` en `apps/api` (cwd del workspace), por eso el frontend no veia `VITE_MAPTILER_KEY` y la API fallaba con variables `undefined`. Se agrego `envDir: '../..'` en `apps/web/vite.config.ts` y carga explicita de `../../../.env` desde `apps/api/src/server.ts` (sin exponer secretos: Vite solo inyecta variables `VITE_`). Verificado en `npm run dev`: `[api] injected env (13) from ..\..\.env`, `/api/health` 200, `/api/reports?dias=30` 200 (`count=8`) y `VITE_MAPTILER_KEY` inyectado en el modulo transformado de `MapView` (20 caracteres, valor nunca impreso).
* Correccion del worker de MapLibre (reportada por el usuario: mapa gris y `Error: Worker failed to load`): Vite preempaqueta `maplibre-gl` en dev y la URL relativa que calcula la libreria (`./maplibre-gl-worker.mjs`) deja de existir. Se agrego `setWorkerUrl(maplibreWorkerUrl)` en `MapView.tsx` usando `import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'` (soportado por Vite 8 en dev y build). Verificado: build emite `dist/assets/maplibre-gl-worker-*.js` (506 kB) y en dev la URL del worker responde 200 `text/javascript`.
* Decisiones nuevas: ninguna. Valores finales registrados en §1 y arriba; se usa `Map` como import nombrado porque maplibre-gl 6.23.1 no tiene export default.
* Cambios en esquema / variables / endpoints: sin cambios de esquema ni endpoints; se consume `VITE_MAPTILER_KEY` (F4.1) desde el frontend.
* Verificacion real: `npm run check` verde (lint, typecheck, 6 archivos de test / 23 tests, build); estilos `dataviz-v4` y `dataviz-v4-dark` respondieron 200 con la clave local; tiles raster z11 descargadas correctamente. Tras los fixes de `.env` y worker, el bundle de `web` paso de 329 kB a 1.326 kB (antes MapLibre se eliminaba por dead-code al ser la clave `undefined`), se emite el worker aparte (506 kB) y `npm run dev` respondio 200 en `/`, `/src/features/map/MapView.tsx`, la URL del worker, `/api/health` y `/api/reports?dias=30`.
* Pendientes o bloqueos: sin bloqueos. El modelo no puede ver imagenes, por eso la validacion cuantitativa se hizo con geocodificacion y la confirmacion visual se delega al usuario (tutorial en el chat).
* Proximo paso: F4.3 [AGENTE] (hook `useReports`), previo OK del usuario tras confirmar el contorno de la geocerca.

### Sesion 26/12/2026 - OpenCode / Big Pickle (F4.2 ajuste de geocerca)

* Completado: ajuste de la geocerca tras la validacion visual del usuario (el mapa ya cargaba bien, pero el rectangulo abarcaba Puerto Tirol arriba a la izquierda y parte de Corrientes Capital a la derecha).
* Cambios: `packages/shared/src/geo.ts` → `GRAN_RESISTENCIA_BBOX = { minLng: -59.08, minLat: -27.545, maxLng: -58.875, maxLat: -27.378 }` y `GRAN_RESISTENCIA_CENTER = { lng: -58.9775, lat: -27.4615 }`. La nueva bbox cubre los distritos municipales de las 4 localidades (segun MapTiler Geocoding) con ~0,6 km de margen y deja fuera los centros de Puerto Tirol (`-27.3751, -59.0875`) y Corrientes Capital (`-27.4687, -58.8312`). Se agrego un test de regresion en `packages/shared/src/shared.test.ts` (4 localidades dentro, Puerto Tirol y Corrientes fuera), se bajo `BOUNDS_MARGIN` a 0,01 en `MapView.tsx` y se alineo el `BBOX` de `scripts/seed.mjs` con la geocerca nueva.
* Decisiones nuevas: ninguna; quedan registrados los valores finales de la geocerca en §1.
* Verificacion real: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build).
* Pendientes o bloqueos: sin bloqueos. Falta que el usuario confirme visualmente que el rectangulo ajustado ya no incluye Puerto Tirol ni Corrientes.
* Proximo paso: F4.3 [AGENTE] (hook `useReports`), previo OK del usuario.

### Cierre de sesion 25/12/2026 - OpenCode / Big Pickle

* Pasos hechos: F3.1, F3.2, F3.3, F3.4, F3.5 (F3 completa) y F4.1 (completado por el usuario). Detalle en el registro de sesiones de abajo.
* Decisiones nuevas: ninguna. Registro operativo bajo D-025 (MapTiler: estilos `dataviz-v4` claro / `dataviz-v4-dark` oscuro; restriccion Allowed HTTP Origins a `localhost` y `127.0.0.1`); geocerca inicial de `packages/shared` marcada como provisional hasta F4.2.
* Cambios en esquema / variables / endpoints: sin cambios de esquema. Endpoints nuevos `GET /api/settings` y `GET /api/reports`; `VITE_MAPTILER_KEY` configurada en `.env` local (ignorado por Git, nunca compartida).
* Pendientes: F4.2-F4.8 (mapa), F5 (filtros), F6 (reporte ciudadano), F7 (votos y bajas), F8 (admin), F9-F15; validar geocerca a ojo en F4.2.
* Bloqueos: ninguno. El usuario pidio no avanzar a F4.2 por ahora.
* Proximo paso: F4.2 [AGENTE] (componente `MapView` con MapLibre, validacion visual de la geocerca), previo OK del usuario.
* Verificacion del cierre: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build); `git status` limpio salvo documentacion de cierre; `.env` ignorado y no rastreado; sin secretos en commits.

### Sesion 25/12/2026 - OpenCode / Big Pickle / Usuario (F4.1)

- Completado: F4.1 [TUTORIAL] por el usuario: API key de MapTiler creada y restringida en Allowed HTTP Origins a `localhost` y `127.0.0.1` (el panel no acepta `http://` ni `:5173`), estilos base `dataviz-v4` (claro) y `dataviz-v4-dark` (oscuro), clave guardada en `.env` como `VITE_MAPTILER_KEY` y verificada en PowerShell (`VITE_MAPTILER_KEY: configurada`, sin exponer el valor).
- Decisiones nuevas: ninguna (se registra la restriccion de dominios y estilos elegidos bajo D-025).
- Cambios en esquema / variables / endpoints: sin cambios de esquema ni endpoints; `VITE_MAPTILER_KEY` configurada en `.env` local (ignorado por Git, clave nunca compartida).
- Pendientes o bloqueos: sin bloqueos. El usuario pidió **no avanzar a F4.2** por ahora.
- Proximo paso: F4.2 (componente `MapView`, validacion visual de la geocerca), previo OK del usuario.

### Sesion 25/12/2026 - OpenCode / Big Pickle (F3.5)

- Completado: F3.5 (tests de API para filtros/limites y no-filtracion de campos sensibles en JSON publico; refuerzo de `apps/api/src/routes/public.test.ts`).
- Decisiones nuevas: ninguna.
- Cambios en esquema / variables / endpoints: sin cambios.
- Pendientes o bloqueos: sin bloqueos.
- Verificacion real: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build). Prueba real local contra DB dev: `GET /api/reports?dias=30` respondio 200 con `count=8` y solo campos de lista blanca (sin `reporter_hash`/notas/emails).
- Proximo paso: F4.1 [TUTORIAL] (MapTiler), previo OK del usuario.

### Sesion 25/12/2026 - OpenCode / Big Pickle (F3.4)

- Completado: F3.4 (`GET /api/settings` y `GET /api/reports` en `apps/api/src/routes/public.ts`, registrados desde `createApp`).
- Decisiones nuevas: ninguna. Los filtros se validan con zod (`dias` default 30, `tipos` CSV validado contra catalogo, `franja`/`violencia` enums); respuesta de reportes usa lista blanca (`publicReportSchema`) y nunca expone `reporter_hash`/notas/emails.
- Cambios en esquema / variables / endpoints: endpoints nuevos `GET /api/settings` (lee `public_settings`) y `GET /api/reports` (lee `reports_in_range`). Sin cambios de esquema.
- Pendientes o bloqueos: sin bloqueos.
- Verificacion real: `npm run check` verde (lint, typecheck, 6 archivos de test / 24 tests, build). Tests de ruta cubren filtros invalidos, defaults y no-filtracion de campos sensibles.
- Proximo paso: F3.5 (tests de API), previo OK del usuario.

### Sesion 25/12/2026 - OpenCode / Big Pickle (F3.3)

- Completado: F3.3 (`packages/shared`: catálogos/tipos/labels de docs/01 §6, geocerca bbox + `snap` 0.0005°, esquemas zod para reporte/filtros/voto/baja).
- Decisiones nuevas: geocerca inicial = bbox Gran Resistencia (lng -59.12..-58.85, lat -27.56..-27.36, centro -58.9839/-27.4606) marcada como provisional hasta validación visual en F4.2.
- Cambios en esquema / variables / endpoints: sin cambios de esquema. `@mapa/shared` ahora exporta catálogos/geo/schemas y depende de zod; `packages/shared/tsconfig.json` habilita `allowImportingTsExtensions`.
- Pendientes o bloqueos: sin bloqueos.
- Verificacion real: `npm run check` verde (lint, typecheck, 5 archivos de test / 19 tests, build).
- Proximo paso: F3.4 (GET /api/settings y GET /api/reports), previo OK del usuario.

### Sesion 24/12/2026 - OpenCode / Big Pickle (F3.2)

- Completado: F3.2 (middlewares en `apps/api/src/lib/middleware.ts` + `security.ts`: cabeceras de seguridad y `no-store`, limite de cuerpo 16 KB, verificacion de `Origin` en metodos que modifican, manejo de errores generico/`internal_error` sin filtrar detalles ni cuerpos/IP).
- Decisiones nuevas: ninguna. Nota tecnica: se agrego `vitest.config.ts` con `testTimeout: 30000` porque los tests DB de F2.6 daban timeout por arranque/entorno (pasaban en corrida aislada).
- Cambios en esquema / variables / endpoints: sin cambios de esquema. `createApp` acepta `appOrigin` opcional para tests; runtime usa `APP_ORIGIN` validado.
- Pendientes o bloqueos: sin bloqueos.
- Verificacion real: `npm run check` verde (lint, typecheck, 4 archivos de test / 14 tests, build).
- Proximo paso: F3.3 (packages/shared: catalogos, tipos, esquemas zod, geocerca y snap), previo OK del usuario.

### Sesion 24/12/2026 - OpenCode / Big Pickle (F3.1)

- Completado: F3.1 (`apps/api/src/lib/env.ts` con validacion zod y error claro; `apps/api/src/lib/db.ts` con conexion postgres usando `DATABASE_URL`; `server.ts` carga env validado y cierra DB al apagar).
- Decisiones nuevas: ninguna (se aplico docs/02 seccion 5). Variables de fases futuras (Turnstile/MapTiler) quedan opcionales en el schema hasta F4.1/F6.1; las requeridas para runtime actual fallan con mensaje claro.
- Cambios en esquema / variables / endpoints: sin cambios de esquema. Nuevo modulo de env/db en API; sin endpoints nuevos.
- Pendientes o bloqueos: sin bloqueos. `.env` local tiene placeholders en secretos (no verificados por el agente); `loadEnv` los acepta por longitud pero el usuario debe usar valores reales antes de produccion.
- Verificacion real: `npm run check` verde (lint, typecheck, 3 archivos de test / 8 tests, build).
- Proximo paso: F3.2 (middlewares), previo OK del usuario.







### Sesi?n 22/12/2026 ? OpenCode / Big Pickle (F2.7)

* Completado: F2.7 (`scripts/purge.mjs` + script `job:purge`, prueba real contra `mapa_hurtos_test`).
* Decisiones nuevas: la purga de `report_votes` elimina filas >7 d?as (no nulifica `voter_hash`) porque `voter_hash` es NOT NULL y parte de la PK; los contadores ya est?n materializados en `reports`. `contact_email` se limpia en bajas cerradas (`accepted`/`rejected`) con `resolved_at` > 90 d?as.
* Cambios en esquema / variables / endpoints: sin cambios de esquema. Nuevo comando `npm run job:purge`.
* Pendientes o bloqueos: sin bloqueos.
* Pr?ximo paso: F3.1 (API base), previo OK del usuario. Fase 2 completa.
### Sesi?n 22/12/2026 ? OpenCode / Big Pickle (F2.6)

* Completado: F2.6 (pruebas de base de datos en `tests/db.test.ts` contra `mapa_hurtos_test`).
* Decisiones nuevas: los tests DB se saltean si faltan `DATABASE_URL_OWNER_TEST`/`DATABASE_URL_TEST`; la aserci?n de permiso acepta mensaje en espa?ol/ingl?s seg?n locale de Postgres.
* Cambios en esquema / variables / endpoints: sin cambios.
* Pendientes o bloqueos: sin bloqueos.
* Pr?ximo paso: F2.7 (commit/cierre de fase DB), previo OK del usuario.
### Sesi?n 22/12/2026 ? OpenCode / Big Pickle (F2.5)

* Completado: F2.5 (`scripts/seed.mjs` + script `db:seed`).
* Decisiones nuevas: ?
* Cambios en esquema / variables / endpoints: sin cambios de esquema. Seed inserta ~150 reportes ficticios en `mapa_hurtos_dev` (dentro de bbox Gran Resistencia, coords ajustadas a grilla 0.0005?, fechas ?ltimos ~360 d?as, mezcla visible/pending/hidden, algunos `source=press` con URL de ejemplo). Marcados con `admin_note='SEED: dato de prueba'`; el script rechaza DB no dev/test y evita duplicar salvo `--force`.
* Pendientes o bloqueos: sin bloqueos.
* Próximo paso: F2.6 (pruebas de base de datos), previo OK del usuario.
### Sesi?n 22/12/2026 ? OpenCode / Big Pickle (F2.4)

* Completado: F2.4 (migraciones `0001_extensions.sql`?`0005_permissions.sql` seg?n docs/02 ?6.2?6.5, aplicadas en dev y test).
* Decisiones nuevas: ?
* Cambios en esquema / variables / endpoints: enums (13), tablas (`admin_users`, `admin_sessions`, `reports`, `report_votes`, `app_settings`, `takedown_requests`, `auth_attempts`, `admin_audit_log`), funciones/vistas/triggers (`today_ar`, `touch_updated_at`, `apply_vote`, `public_reports`, `public_settings`, `reports_in_range`) y permisos de `mapa_app` (sin UPDATE/DELETE en `admin_audit_log`).
* Pendientes o bloqueos: sin bloqueos.
* Pr?ximo paso: F2.5 (semillas de desarrollo), previo OK del usuario.

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F2.3)

* Completado: F2.3 (`scripts/migrate.mjs`, scripts `db:migrate` y `db:reset:test`, `db/migrations/.gitkeep`, actualizaci├│n de `.env.example` y `db/README.md`).
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: se crea/usa la tabla `schema_migrations` (name PK + applied_at). Runner aplica `db/migrations/*.sql` en orden, en transacci├│n por archivo, idempotente por nombre; usa `DATABASE_URL_OWNER` por defecto y `--url-env`/`--reset` para test. Se documenta `DATABASE_URL_OWNER_TEST` en `.env.example`.
* Pendientes o bloqueos: **bloqueo parcial para F2.6+**: `npm run db:reset:test` falla porque `mapa_hurtos_test` no tiene `postgis`/`pgcrypto` (el usuario debe ejecutar el paso de extensiones de F2.2 en la base de test como superusuario). `npm run db:migrate` (dev) s├뿯½ funciona y reporta "No hay migraciones en db/migrations/"; `schema_migrations` qued├│ creada en `mapa_hurtos_dev`.
* Pr├│ximo paso: F2.4 (migraciones `0001`뿯½뿯½뿯½`0005`), previo OK del usuario. Antes de F2.6 tambi├뿯½n habr├뿯½ que resolver el bloqueo de extensiones en test.

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F2.2 sync)

* Completado: F2.2 confirmado por el usuario (bootstrap ejecutado y `.env` local completado; no se verificaron secretos ni se tocaron credenciales). Repositorio local y remoto sincronizados.
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: en la DB local del usuario deben existir roles/bases/extensiones del bootstrap (no verificado por el agente). Sin cambios en c├│digo.
* Pendientes o bloqueos: sin bloqueos.
* Pr├│ximo paso: F2.3 (runner de migraciones) 뿯½뿯½뿯½ esperando OK del usuario.

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F2.1)

* Completado: F2.1 (`db/bootstrap.sql` y `db/README.md` seg├║n docs/02 ┬뿯½6.1)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: se agregan artefactos de bootstrap (`mapa_owner`, `mapa_app`, bases `mapa_hurtos_dev`/`mapa_hurtos_test`); extensiones PostGIS/pgcrypto quedan para ejecutar en F2.2. Sin tablas ni endpoints nuevos.
* Pendientes o bloqueos: sin bloqueos. F2.2 requiere acci├│n manual del usuario (elegir contrase├뿯▽as y ejecutar bootstrap).
* Pr├│ximo paso: F2.2 [TUTORIAL] (ejecutar bootstrap y completar `.env` local).

### Cierre de sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle

* Pasos hechos: F0.1, F0.2, F0.4, F0.5, F0.8, F0.9, F0.10 (F0.3, F0.6 y F0.7 no aplican); F1.1뿯½뿯½뿯½F1.10 completos.
* Decisiones nuevas: ninguna en el cierre (D-033 registrada en F1.4: TypeScript 6.0.3 por compatibilidad con typescript-eslint).
* Cambios en esquema / variables / endpoints: `GET /api/health` 뿯½뿯½뿯½ `{"status":"ok"}`; `.env.example` con variables de docs/02 ┬뿯½5 (valores ficticios); `.env` creado en local e ignorado por Git. Sin tablas de base todav├뿯½a.
* Pendientes: F2 en adelante. Las contrase├뿯▽as y secretos reales los elige y carga el usuario en su `.env` (F2.2), sin compartirlos en el chat.
* Bloqueos: ninguno.
* Pr├│ximo paso: F2.1 (`db/bootstrap.sql` y `db/README.md`), previo OK del usuario.
* Verificaci├│n del cierre: `npm run check` verde (lint, typecheck, 1 test, build); `git status` limpio; `.env` ignorado y no rastreado; sin secretos en commits.

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.10)

* Completado: F1.10 (el usuario cre├│ el repo p├║blico `JDMino/mapa-hurtos` y subi├│ `main`; cierre de F1)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. Verificado `git remote -v` 뿯½뿯½뿯½ `https://github.com/JDMino/mapa-hurtos.git` y `git status` limpio. Usuario pidi├│ **no avanzar a F2 todav├뿯½a**.
* Pr├│ximo paso: F2.1 (previo OK del usuario)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.8 y F1.9)

* Completado: F1.8 (`apps/api/src/app.test.ts` con `app.request('/api/health')`) y F1.9 (commit + estado)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. `npm run check` verde (1 test pasado). Nota: el criterio "API OK en el navegador" se verific├│ por respuestas HTTP del proxy y la p├뿯½gina, no abriendo visualmente el navegador.
* Pr├│ximo paso: F1.10 \[TUTORIAL] (opcional) repositorio remoto en GitHub

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.7)

* Completado: F1.7 (`GET /api/health`, proxy `/api` 뿯½뿯½뿯½ 8787 en Vite, p├뿯½gina con "API OK", `npm run dev` levanta ambos)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: endpoint nuevo `GET /api/health` 뿯½뿯½뿯½ `{"status":"ok"}`.
* Pendientes o bloqueos: sin bloqueos. Verificaci├│n real: `npm run check` verde; `npm run dev` + peticiones HTTP a `http://localhost:8787/api/health`, `http://localhost:5173/api/health` (ambas 200 `{"status":"ok"}`) y `http://localhost:5173/` (200, t├뿯½tulo correcto).
* Pr├│ximo paso: F1.8 (test de humo de la API)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.6)

* Completado: F1.6 (`.opencode/commands/{siguiente,verificar,cerrar}.md` seg├║n docs/05 ┬뿯½5)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. `npm run check` verde.
* Pr├│ximo paso: F1.7 ("Hola mundo" de punta a punta)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.5)

* Completado: F1.5 (`.env.example` con todas las variables de docs/02 ┬뿯½5; `.env` creado como copia y verificado ignorado)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: se documentan las variables de entorno en `.env.example` (valores ficticios); a├║n no hay valores reales cargados.
* Pendientes o bloqueos: sin bloqueos. `git status` muestra solo `.env.example`; `git check-ignore -v .env` confirma `.gitignore:10`. `npm run check` verde.
* Pr├│ximo paso: F1.6 (comandos de OpenCode)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.4)

* Completado: F1.4 (ESLint 10 + typescript-eslint 8.77 + react-hooks, Prettier 3.10, `.editorconfig`, scripts ra├뿯½z y `npm run check`)
* Decisiones nuevas: D-033 (TypeScript 6.0.3 por compatibilidad con typescript-eslint)
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. Verificaci├│n: `npm run check` verde (lint, typecheck, test sin archivos a├║n, build) y `npm run format:check` verde.
* Pr├│ximo paso: F1.5 (`.env.example` y `.env`)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.3)

* Completado: F1.3 (dependencias de web, api y ra├뿯½z; Tailwind 4.3.5 con plugin oficial de Vite)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. Nota t├뿯½cnica: `otplib@13.6.0` usa API funcional (`generateSecret`, `generate`, `verify`, `generateURI`), no `authenticator` de versiones anteriores; se usar├뿯½ esa API en F8.2. Verificaci├│n: `npm run build -w @mapa/web` OK e imports de todas las dependencias OK. `npm run check` a├║n no existe (F1.4).
* Pr├│ximo paso: F1.4 (calidad)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.2)

* Completado: F1.2 (workspaces `@mapa/web`, `@mapa/api`, `@mapa/shared`; Vite 8.4.5 + React 19.3.1 + Hono 5.0.5 + TS 7.1.2)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. Verificaci├│n: build de `@mapa/web` OK, typecheck de `@mapa/api` y `@mapa/shared` OK, import de `@mapa/shared` desde `tsx` OK. `npm run check` a├║n no existe (F1.4).
* Pr├│ximo paso: F1.3 (dependencias)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle (F1.1)

* Completado: F1.1 (`git init -b main`, `.gitignore`, primer commit con `AGENTS.md`, `opencode.json` y `docs/`)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos
* Pr├│ximo paso: F1.2 (monorepo con npm workspaces)

### Sesi├│n 22/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle

* Completado: F0.8, F0.9, F0.10 (cierre de F0)
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. A├║n no hay repo Git (F1.1), por eso no hay commit de la F0.
* Pr├│ximo paso: F1.1 (previo OK del usuario)

### Sesi├│n 21/12/2026 뿯½뿯½뿯½ OpenCode / Big Pickle

* Completado: F0.1, F0.2
* Decisiones nuevas: 뿯½뿯½뿯½
* Cambios en esquema / variables / endpoints: 뿯½뿯½뿯½
* Pendientes o bloqueos: sin bloqueos. El usuario actualiz├│ Node 24.14.1 뿯½뿯½뿯½ 24.24.0 (npm 11.21.3); verificado con `node -v`, `npm -v` y `Get-Command node`. El directorio a├║n no es repo Git (F1.1), por eso estos pasos no tienen commit. F0.4 confirmado por el usuario (servicio `postgresql-x64-18` Running, puerto 5432 en escucha). F0.5 confirmado: PostGIS 3.7.0 disponible (`postgis.control` y `postgis-3.dll` en `D:\\\\Program Files\\\\PostgreSQL\\\\18`).
* Pr├│ximo paso: F0.8 (cuentas recomendadas)







