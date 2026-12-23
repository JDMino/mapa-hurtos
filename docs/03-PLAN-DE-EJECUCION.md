# 03 · Plan de ejecución (local primero, para trabajar con OpenCode)

> Cada paso tiene ID (F2.3), una \\\*\\\*etiqueta de quién lo hace\\\*\\\* y un \\\*\\\*"Hecho cuando"\\\*\\\* verificable.
> - \\\*\\\*\\\[AGENTE]\\\*\\\* lo hace el agente solo (código, archivos, comandos dentro del proyecto).
> - \\\*\\\*\\\[TUTORIAL]\\\*\\\* el agente \\\*\\\*no debe hacerlo solo\\\*\\\*: escribe un tutorial en el chat (formato en `AGENTS.md`), espera a que el usuario lo haga y confirme.
> - \\\*\\\*\\\[AMBOS]\\\*\\\* el agente prepara y el usuario ejecuta o completa una parte.
>
> Los comandos son orientativos: verificar contra la documentación oficial vigente. Marcar los pasos en `docs/04` al terminar cada uno.
>
> \\\*\\\*Modelo gratuito:\\\*\\\* los pasos son chicos a propósito. Un paso por vez; verificar; commit.

## Mapa de fases

|Fase|Tema|Etapa|
|-|-|-|
|F0|Verificación del entorno|Local|
|F1|Repositorio y esqueleto|Local|
|F2|Base de datos local|Local|
|F3|API base|Local|
|F4|Mapa|Local|
|F5|Filtros|Local|
|F6|Reporte ciudadano|Local|
|F7|Votos y bajas|Local|
|F8|Panel de administración|Local|
|F9|Contenido, legal y marca|Local|
|F10|PWA, accesibilidad, rendimiento|Local|
|F11|Pruebas y seguridad|Local|
|**Hito**|**MVP funcionando en la PC**||
|F12|Preparar el despliegue|Online|
|F13|Despliegue gratuito|Online|
|F14|Siembra y lanzamiento|Online|
|F15|Portfolio|Online|

**Ruta mínima si hay que acortar:** F0 → F1 → F2 → F3 → F4 → F6 → F8 (moderar, editar, borrar) → F9 → F12 → F13 → F14.

\---

## F0 · Verificación del entorno

**Objetivo:** confirmar qué hay instalado y dejarlo funcionando. El usuario ya tiene Git, Node, PostgreSQL y VS Code (a comprobar). **Sin Docker.**

* \[x] **F0.1 \[AGENTE] Inspección.** Ejecutar y reportar en una tabla ✓/✗ con la versión de cada uno:

  * SO y arquitectura: `node -p "process.platform + ' ' + process.arch"` y detectar la shell.
  * `git --version`, `node -v`, `npm -v`, `psql --version`, `code --version` (este último es opcional).
  * `git config --global user.name` y `user.email`.
  * Anotar todo en `docs/04` sección 1.
* \[x] **F0.2 \[AGENTE] Evaluar contra los mínimos:** Git cualquiera reciente; **Node: versión LTS vigente** (mínimo 20); **PostgreSQL ≥ 14** (recomendado 15 o superior); **PostGIS** compatible con esa versión. Si algo no cumple: tutorial de actualización (F0.3–F0.6).
* \[x] **F0.3 \[TUTORIAL] (No aplicaba) Si `psql` no se reconoce** (típico en Windows): agregar la carpeta `bin` de PostgreSQL (por ejemplo `C:\\\\Program Files\\\\PostgreSQL\\\\<versión>\\\\bin`) al PATH, **cerrar y abrir** la terminal y reintentar `psql --version`.
* \[x] **F0.4 \[TUTORIAL] Comprobar que el servidor PostgreSQL está en marcha.** El usuario ejecuta `psql -U postgres -c "select version();"` (pide su contraseña de `postgres`, que **no se comparte en el chat**). Si no conecta: iniciar el servicio (Windows: `services.msc` → servicio `postgresql-x64-<versión>` → Iniciar; macOS/Linux: según instalación).
* \[x] **F0.5 \[TUTORIAL] Comprobar PostGIS.** El usuario ejecuta `psql -U postgres -c "select name, default\\\_version from pg\\\_available\\\_extensions where name = 'postgis';"`. Si no devuelve filas, instalar PostGIS:

  * Windows: abrir **Application Stack Builder** (viene con PostgreSQL) → elegir el servidor → *Spatial Extensions* → **PostGIS** → instalar con las opciones por defecto.
  * Linux (Debian/Ubuntu): `sudo apt install postgresql-<versión>-postgis-3`.
  * macOS (Homebrew): `brew install postgis`.
  * Repetir la consulta: debe devolver una fila.
* \[x] **F0.6 \[TUTORIAL] (No aplicaba) Si Node es anterior al mínimo:** instalar la versión LTS vigente desde nodejs.org (o `nvm-windows`/`nvm`), reabrir la terminal y comprobar `node -v`.
* \[x] **F0.7 \[TUTORIAL] (No aplicaba) Si falta la identidad de Git:** `git config --global user.name "Tu Nombre"`, `git config --global user.email "tu@email"`, `git config --global init.defaultBranch main`.
* \[x] **F0.8 \[TUTORIAL] (Recomendado) Cuentas y herramientas que se usarán más adelante:**

  * Gestor de contraseñas (ej. Bitwarden) para guardar claves.
  * Una app autenticadora en el celular (Google Authenticator, Aegis, Authy u otra) para el MFA del admin (F8).
  * Cuenta de **MapTiler** (se necesita en F4).
  * Cuenta de **GitHub** (recomendado desde el principio como respaldo remoto del código).
  * Cuenta de **Cloudflare** (más adelante: despliegue y Turnstile real).
* \[x] **F0.9 \[TUTORIAL] (Opcional) Extensiones de VS Code:** ESLint, Prettier, Tailwind CSS IntelliSense.
* \[x] **F0.10 \[AGENTE] Recomendaciones para una PC modesta** (decirlas al usuario): cerrar programas pesados, correr solo lo necesario (web + API), dejar Playwright para el final, evitar abrir muchas pestañas del navegador de desarrollo.

**Hecho cuando:** la tabla de F0.1 está completa en `docs/04`, `psql` conecta, PostGIS figura disponible y el usuario confirmó las cuentas recomendadas (o las posterga a propósito).

\---

## F1 · Repositorio y esqueleto

* \[x] **F1.1 \[AGENTE] Repositorio local:** si no existe, `git init`; crear `.gitignore` (`node\\\_modules`, `dist`, `.env`, `.env.\\\*` salvo `.env.example`, logs, `.DS\\\_Store`); primer commit con `AGENTS.md`, `opencode.json` y `docs/`.
* \[x] **F1.2 \[AGENTE] Monorepo con npm workspaces:** `package.json` raíz con `workspaces: \\\["apps/\\\*", "packages/\\\*"]`. Crear `apps/web` (Vite + React + TS), `apps/api` (TypeScript + Hono), `packages/shared`. Usar `npm create vite@latest` con las opciones no interactivas disponibles.
* \[x] **F1.3 \[AGENTE] Dependencias** (verificar versiones vigentes al instalar):

  * web: `maplibre-gl`, `@tanstack/react-query`, `react-router-dom`, `zod`, Tailwind CSS (guía oficial para Vite).
  * api: `hono`, `@hono/node-server`, `zod`, `postgres` (o `pg`), `bcryptjs`, `otplib`, `qrcode`, `tsx`.
  * raíz (dev): `typescript`, `vitest`, `eslint`, `prettier`, `concurrently`, `dotenv`.
* \[x] **F1.4 \[AGENTE] Calidad:** TypeScript `strict`, ESLint, Prettier, `.editorconfig`; scripts de la sección 4 de `docs/02` (los que apliquen ahora); `npm run check` ejecuta lint + typecheck + test + build.
* \[x] **F1.5 \[AGENTE] `.env.example`** con todas las variables de `docs/02` §5 y valores de ejemplo **no reales**; crear `.env` copiándolo y **verificar con `git status` que `.env` no aparece**.
* \[x] **F1.6 \[AGENTE] Comandos de OpenCode:** crear `.opencode/commands/siguiente.md`, `cerrar.md` y `verificar.md` con el contenido de `docs/05` §5.
* \[x] **F1.7 \[AGENTE] "Hola mundo" de punta a punta:** `GET /api/health` en la API; proxy `/api` → `8787` en Vite; la página web muestra "API OK". `npm run dev` levanta ambos.
* \[x] **F1.8 \[AGENTE] Test de humo** de la API (`app.request('/api/health')`) con Vitest.
* \[x] **F1.9 \[AGENTE] Commit** y marcar el paso en `docs/04`.
* \[x] **F1.10 \[TUTORIAL] (Recomendado) Repositorio remoto en GitHub:** crear repo vacío (público, sin README), agregar el remoto y hacer el primer `git push`. Explicar autenticación (GitHub CLI `gh auth login` o administrador de credenciales).

**Hecho cuando:** `npm run dev` muestra "API OK" en el navegador y `npm run check` pasa.

\---

## F2 · Base de datos local

* \[x] **F2.1 \[AGENTE] Escribir `db/bootstrap.sql`** (doc 02 §6.1) y `db/README.md` explicando cómo usarlo.
* \[x] **F2.2 \[TUTORIAL] Ejecutar el bootstrap como superusuario.** El usuario elige dos contraseñas (una para `mapa\\\_owner` y otra para `mapa\\\_app`), las guarda en su gestor, corre `psql -U postgres -v owner\\\_pw="'...'" -v app\\\_pw="'...'" -f db/bootstrap.sql` y luego, en cada base (`mapa\\\_hurtos\\\_dev` y `mapa\\\_hurtos\\\_test`), `create extension if not exists postgis; create extension if not exists pgcrypto;`. Después completa **él mismo** las variables `DATABASE\\\_URL\\\*` en su `.env` (el agente le indica el formato, sin ver las claves).
* \[x] **F2.3 \[AGENTE] Runner de migraciones** `scripts/migrate.mjs`: aplica en orden `db/migrations/\\\*.sql`, registra en `schema\\\_migrations`, usa `DATABASE\\\_URL\\\_OWNER`, cada migración en transacción, es idempotente por nombre. Scripts `db:migrate` y `db:reset:test`.
* \[x] **F2.4 \[AGENTE] Migraciones** `0001`–`0005` según `docs/02` §6.2–6.5 (una por tema). Aplicar en `mapa\\\_hurtos\\\_dev`.
* \[x] **F2.5 \[AGENTE] Semillas de desarrollo:** `scripts/seed.mjs` con \~150 reportes ficticios dentro de la geocerca (focos, fechas del último año, varios estados incluyendo `pending`). Marcados como datos de prueba; **nunca** correr contra producción.
* \[x] **F2.6 \[AGENTE] Pruebas de base de datos** contra `mapa\\\_hurtos\\\_test`: el rol `mapa\\\_app` no puede modificar ni borrar `admin\\\_audit\\\_log`; el trigger de votos cuenta y pasa a `pending`; `reports\\\_in\\\_range` filtra bien; `public\\\_reports` no expone columnas sensibles.
* \[x] **F2.7 \[AGENTE] Script de purga** `scripts/purge.mjs` (doc 02 §6.6) con prueba.

**Hecho cuando:** `npm run db:migrate` y `npm run db:seed` funcionan, y los tests de base pasan.

\---

## F3 · API base

* \[ ] **F3.1 \[AGENTE] `lib/env.ts`** (validación con zod, error claro si falta algo) y `lib/db.ts` (conexión con `DATABASE\\\_URL`).
* \[ ] **F3.2 \[AGENTE] Middlewares:** cabeceras de seguridad, límite de tamaño de cuerpo, manejo de errores genérico, verificación de `Origin` en métodos que modifican, sin logs de IP/cuerpos.
* \[ ] **F3.3 \[AGENTE] `packages/shared`:** catálogos (doc 01 §6), tipos, esquemas zod, geocerca y función `snap`.
* \[ ] **F3.4 \[AGENTE] `GET /api/settings` y `GET /api/reports`** con validación de filtros y respuesta con lista blanca de campos.
* \[ ] **F3.5 \[AGENTE] Tests de API:** filtros, límites, y que el JSON público **no** incluya `reporter\\\_hash`, `admin\\\_note` ni emails.

**Hecho cuando:** `curl`/navegador a `/api/reports?dias=30` devuelve datos de la semilla y los tests pasan.

\---

## F4 · Mapa

* \[ ] **F4.1 \[TUTORIAL] MapTiler:** crear la clave, **restringirla por dominio** (`localhost` por ahora), elegir un estilo base claro y uno oscuro, y pegarla en `.env` como `VITE\\\_MAPTILER\\\_KEY`.
* \[ ] **F4.2 \[AGENTE] Componente `MapView`** (MapLibre): centro, zoom, `maxBounds`, controles, atribución visible. **Validar la geocerca** a ojo sobre el mapa (Resistencia, Barranqueras, Fontana, Vilelas) y ajustar `packages/shared` si hace falta; registrar valores finales en `docs/04`.
* \[ ] **F4.3 \[AGENTE] Hook `useReports(filters)`** con TanStack Query contra `/api/reports`.
* \[ ] **F4.4 \[AGENTE] Capa de calor** con `weight`, intensidad y radio por zoom, rampa de color accesible (no solo rojo).
* \[ ] **F4.5 \[AGENTE] Capa de puntos** a zoom alto (color + forma por tipo) y popup con detalle y enlace de fuente si es de prensa.
* \[ ] **F4.6 \[AGENTE] Selector calor/puntos, leyenda y aviso** "reportes ciudadanos no verificados".
* \[ ] **F4.7 \[AGENTE] Estados:** cargando, vacío, error, contador de resultados; banner desde `/api/settings`.
* \[ ] **F4.8 \[AGENTE] Botón "mi ubicación"** (permiso opcional del navegador).

**Hecho cuando:** el mapa muestra calor y puntos con la semilla, de forma fluida.

\---

## F5 · Filtros

* \[ ] **F5.1 \[AGENTE] Estado de filtros en la URL** (`dias`, `tipos`, `franja`, `violencia`, `vista`) con valores por defecto (30 días).
* \[ ] **F5.2 \[AGENTE] UI mobile first:** período (24 h / semana / mes / año), tipos (chips), franja, modalidad, vista; panel colapsable y botón "restablecer".
* \[ ] **F5.3 \[AGENTE] Tests** del mapeo filtros ↔ URL ↔ parámetros de API.
* \[ ] **F5.4 \[AGENTE] Botón "copiar enlace"** de la vista actual.

**Hecho cuando:** abrir una URL con filtros reproduce exactamente la misma vista.

\---

## F6 · Reporte ciudadano

* \[ ] **F6.1 \[AGENTE] Turnstile en modo prueba:** usar las claves de prueba que publica Cloudflare en su documentación (verificar los valores vigentes); cargarlas en `.env`. La verificación real se configura en F13.
* \[ ] **F6.2 \[AGENTE] `POST /api/reports`** con el flujo de `docs/02` §7: zod, `reporting\\\_enabled`, Turnstile, hash y límite diario, geocerca, `occurred\\\_on`, snap, insert.
* \[ ] **F6.3 \[AGENTE] UI del reporte:** botón "Reportar" → elegir ubicación en el mapa (indicar que se ajustará a la cuadra) → formulario en hoja inferior con todos los campos cerrados → Turnstile → envío → confirmación.
* \[ ] **F6.4 \[AGENTE] Errores claros** en la UI: 429 (límite), 503 (pausado), 422 (fuera de zona), red.
* \[ ] **F6.5 \[AGENTE] Aviso de duplicados:** si hay reportes parecidos cerca (≈100 m, últimas 24 h) sugerir confirmar en lugar de crear.
* \[ ] **F6.6 \[AGENTE] Tests de API:** enums inválidos, fuera de zona, límite diario, pausa, que la ubicación guardada esté ajustada a la grilla.

**Hecho cuando:** se crea un reporte desde la interfaz y aparece en el mapa con ubicación ajustada.

\---

## F7 · Votos y bajas

* \[ ] **F7.1 \[AGENTE] `POST /api/reports/:id/vote`** (un voto por huella y reporte, límite diario, `voting\\\_enabled`) y botones Confirmar/Marcar en el detalle; recordar localmente lo ya votado (solo UX).
* \[ ] **F7.2 \[AGENTE] Verificar** conteos, pesos del heatmap y paso a `pending` al alcanzar el umbral (tests).
* \[ ] **F7.3 \[AGENTE] `POST /api/takedowns`** y UI "Solicitar baja" (motivo de lista, email opcional con aviso de uso y retención).
* \[ ] **F7.4 \[AGENTE] Tests** de límites y de que el email no se exponga en rutas públicas.

**Hecho cuando:** un reporte marcado por varias huellas distintas deja de verse en el mapa.

\---

## F8 · Panel de administración

> En `apps/web/src/features/admin/` con carga diferida; API en `routes/admin/\\\*`. Sin enlaces desde la interfaz pública; `noindex`.

* \[ ] **F8.1 \[AGENTE] Autenticación en la API:** `login` (bcrypt, bloqueo por intentos, mensajes genéricos), sesiones (token aleatorio, `sha256` en base, cookie `httpOnly`), `me`, `logout`, middleware `requireAdmin` que exige sesión **y** MFA cumplido.
* \[ ] **F8.2 \[AGENTE] MFA TOTP:** `enroll` (secreto cifrado con `TOTP\\\_ENC\\\_KEY` + QR), `confirm`, `verify` en login.
* \[ ] **F8.3 \[AGENTE] Script `scripts/admin-create.mjs`** (pide email y contraseña por prompt de terminal; valida fortaleza; guarda el hash).
* \[ ] **F8.4 \[TUTORIAL] Crear el administrador y activar el MFA.** El usuario corre `npm run admin:create` **en su propia terminal** (el agente no puede teclear contraseñas), entra a `/admin/login`, escanea el QR con su app autenticadora y confirma un código. Guardar un **código de respaldo** / la clave en el gestor de contraseñas.
* \[ ] **F8.5 \[AGENTE] Rutas protegidas del front:** guardas, redirección al login, pantalla de acceso denegado, `noindex`.
* \[ ] **F8.6 \[AGENTE] Dashboard** (`GET /api/admin/stats`): totales, últimas 24 h, pendientes, marcados, bajas abiertas, desglose por tipo y fuente.
* \[ ] **F8.7 \[AGENTE] Cola de moderación:** lista de `pending` con vista en mapa; aprobar / ocultar / eliminar; acciones en lote.
* \[ ] **F8.8 \[AGENTE] Listado de reportes:** filtros (estado, tipo, fecha, fuente), búsqueda por ID, paginación, selección múltiple.
* \[ ] **F8.9 \[AGENTE] Edición de reporte:** campos de catálogo, estado, nota interna y **mover la ubicación** en el mapa (con snap).
* \[ ] **F8.10 \[AGENTE] Eliminación:** lógica (`deleted`, con "restaurar") y definitiva con doble confirmación.
* \[ ] **F8.11 \[AGENTE] Alta manual de prensa:** URL https obligatoria, fecha y campos de catálogo; `source = 'press'`. Guía en pantalla: no copiar texto de noticias ni cargar nombres.
* \[ ] **F8.12 \[AGENTE] Bandeja de bajas:** ver solicitud, reporte en mapa, aceptar (ocultar/eliminar) o rechazar con nota.
* \[ ] **F8.13 \[AGENTE] Configuración:** interruptores de reportes y votos, banner, umbral de marcas, límites diarios, días máximos.
* \[ ] **F8.14 \[AGENTE] Auditoría:** cada acción escribe en `admin\\\_audit\\\_log` en la misma transacción; visor paginado con diferencias antes/después.
* \[ ] **F8.15 \[AGENTE] Exportación CSV** sin hashes ni nota interna sensible.
* \[ ] **F8.16 \[AGENTE] Seguridad de cuenta:** cambio de contraseña, cerrar sesión, ver estado del MFA.
* \[ ] **F8.17 \[AGENTE] Tests:** sin sesión → 401; sesión sin MFA → 403; admin OK; el rol no puede alterar auditoría; la auditoría registra cada cambio; bloqueo por intentos.

**Hecho cuando:** moderás la cola, editás un reporte, pausás los reportes con un interruptor y todo queda en auditoría.

\---

## F9 · Contenido, legal y marca

* \[ ] **F9.1 \[AGENTE] Pantalla "Acerca de":** cómo funciona, de dónde salen los datos, que son reportes no verificados, el sesgo de reporte, que no reemplaza la denuncia.
* \[ ] **F9.2 \[AGENTE] Borradores de Términos y Política de privacidad** en español claro (qué se recopila y qué no, hashes, retención, bajas, contacto, referencia a la Ley 25.326). Marcar como **borrador pendiente de revisión profesional**.
* \[ ] **F9.3 \[TUTORIAL] Definir con el usuario:** nombre final, email de contacto del proyecto y revisión legal (profesional o asesoría disponible).
* \[ ] **F9.4 \[AGENTE] Tarjeta de contexto oficial** con cifras SNIC del departamento (datos.gob.ar), con fuente y año; **buscar en la web los datos vigentes** antes de cargarlos.
* \[ ] **F9.5 \[AGENTE] Revisión de textos de interfaz:** neutros, sin alarmismo, mensajes de error amigables.

\---

## F10 · PWA, accesibilidad y rendimiento

* \[ ] **F10.1 \[AGENTE] PWA:** manifiesto, íconos, service worker (plugin PWA de Vite), cobertura offline básica del shell.
* \[ ] **F10.2 \[AGENTE] Accesibilidad:** contraste, foco, etiquetas, teclado, modo oscuro, `prefers-reduced-motion`.
* \[ ] **F10.3 \[AGENTE] Rendimiento:** revisar tamaño del bundle (el admin debe quedar en chunk separado), memorizar GeoJSON, límite de 5000 puntos.
* \[ ] **F10.4 \[TUTORIAL] Auditoría con Lighthouse y axe** en Chrome DevTools (objetivo: ≥ 90 en móvil y sin problemas graves de accesibilidad); el usuario pega los resultados (sin datos sensibles) y el agente corrige.

\---

## F11 · Pruebas y seguridad

* \[ ] **F11.1 \[AGENTE] Completar cobertura:** unit, base de datos y API; `npm run check` verde.
* \[ ] **F11.2 \[AGENTE] Checklist de seguridad automatizable:** la API rechaza entradas inválidas; ninguna ruta pública devuelve campos sensibles; `/api/admin/\\\*` exige sesión y MFA; los límites funcionan; búsqueda de secretos en el repo (`git log -p`, patrones de claves) sin hallazgos.
* \[ ] **F11.3 \[TUTORIAL] Probar desde el celular en la red local:** iniciar Vite con acceso en red (`--host`), averiguar la IP de la PC, permitir el puerto en el firewall si hace falta y abrir la app desde el celular conectado al mismo Wi-Fi. Probar un reporte real y el admin.
* \[ ] **F11.4 \[AGENTE] Prueba de rendimiento** del mapa con 5000 puntos.
* \[ ] **F11.5 \[AGENTE] (Opcional) E2E con Playwright** de los flujos principales, solo si la PC lo tolera.
* \[ ] **F11.6 \[AGENTE] Lista de pendientes conocidos** para el README.

**Hito: MVP local completo.** Criterios: reporte en < 30 s sin escribir texto; filtros reflejados en la URL; ninguna ruta pública expone hashes/notas/emails; el admin modera, edita, borra, pausa y audita con MFA; `npm run check` verde.

\---

## F12 · Preparar el despliegue

* \[ ] **F12.1 \[AGENTE] Investigar en la web las condiciones vigentes** de las opciones de `docs/02` §10 (límites gratuitos, PostGIS disponible, pausas por inactividad, compatibilidad con Hono y con el driver SQL, respaldos). Presentar una **tabla comparativa corta** al usuario.
* \[ ] **F12.2 \[TUTORIAL] Decisión:** el usuario elige opción; el agente la registra como decisión en `docs/04` y crea un ADR en `docs/adr/`.
* \[ ] **F12.3 \[AGENTE] Adaptaciones:** entrada de despliegue de la API (sin tocar `app.ts`), driver y `lib/db.ts` según plataforma, `\\\_headers`/CSP (Supabase no, solo MapTiler, Turnstile y analítica), `\\\_redirects` SPA, `robots.txt` con `Disallow: /admin`, cookies `Secure`, variables de producción documentadas.
* \[ ] **F12.4 \[AGENTE] Build de producción local** y prueba de humo.
* \[ ] **F12.5 \[AGENTE] Documentar el procedimiento de migración a producción** (qué se corre, en qué orden, cómo hacer rollback).

\---

## F13 · Despliegue gratuito

* \[ ] **F13.1 \[TUTORIAL] Base de datos online** con PostGIS: crear cuenta y proyecto, habilitar PostGIS, obtener la cadena de conexión, crear rol limitado equivalente a `mapa\\\_app` y rol de migraciones; guardar todo en el gestor de contraseñas.
* \[ ] **F13.2 \[AGENTE→TUTORIAL] Migrar el esquema** a producción con el runner (`DATABASE\\\_URL\\\_OWNER` apuntando a producción, **solo para esa corrida**). **Nunca** ejecutar la semilla de pruebas en producción.
* \[ ] **F13.3 \[TUTORIAL] Alojar la app** (según la decisión de F12): conectar el repositorio, configurar variables y secretos de producción (`HASH\\\_PEPPER`, `SESSION\\\_SECRET`, `TOTP\\\_ENC\\\_KEY`, `INTERNAL\\\_JOB\\\_KEY`, `TURNSTILE\\\_SECRET`, etc., **nuevos y distintos de los locales**).
* \[ ] **F13.4 \[TUTORIAL] Turnstile real y MapTiler:** crear el widget de Turnstile para el dominio final, restringir la clave de MapTiler al dominio final.
* \[ ] **F13.5 \[TUTORIAL] Crear el admin en producción** (`admin:create` apuntando a la base de producción, desde la terminal del usuario) y enrolar MFA.
* \[ ] **F13.6 \[TUTORIAL] Tareas programadas:** purga diaria (job programado que llame a `/api/internal/purge`) y *keepalive* si la base se pausa por inactividad.
* \[ ] **F13.7 \[TUTORIAL] Analítica sin cookies, monitoreo de disponibilidad gratuito y respaldo periódico** (exportación CSV desde el panel o volcado de la base).
* \[ ] **F13.8 \[AGENTE] Runbook** en `docs/`: pausar reportes, restaurar un reporte, rotar claves y pepper, responder una baja, qué hacer ante abuso.
* \[ ] **F13.9 \[AGENTE→TUTORIAL] Prueba de humo en producción** y simulacro de abuso (pausar, ocultar en lote, ajustar umbrales).

\---

## F14 · Siembra y lanzamiento

* \[ ] **F14.1 \[TUTORIAL] Sembrar el mapa:** el usuario recopila 30–60 noticias locales recientes y las carga desde el panel (con enlace de fuente; sin copiar textos ni nombres). El agente puede preparar una plantilla de planilla para ordenarlas.
* \[ ] **F14.2 \[TUTORIAL] Beta cerrada** con 10–20 personas y un formulario corto de feedback.
* \[ ] **F14.3 \[AGENTE] Ajustes** según feedback.
* \[ ] **F14.4 \[TUTORIAL] Lanzamiento** en grupos concretos de la ciudad, con un mensaje claro de qué es y qué no es.
* \[ ] **F14.5 \[TUTORIAL] Medición semanal** de las métricas (`docs/01` §11) y moderación rutinaria (revisar la cola 2–3 veces por semana).
* \[ ] **F14.6 Retrospectiva** a las 4–8 semanas: continuar, pivotar o cerrar; registrar en `docs/04`.

\---

## F15 · Portfolio

* \[ ] **F15.1 \[AGENTE] README:** demo, capturas, problema, arquitectura (diagrama), decisiones clave, seguridad y privacidad, cómo correrlo localmente, límites conocidos, roadmap.
* \[ ] **F15.2 \[AGENTE] ADRs** en `docs/adr/`: stack, campos cerrados, snapping, antiabuso, modelo de admin, hosting elegido, siembra de datos.
* \[ ] **F15.3 \[AGENTE] `SECURITY.md`**, licencia y orden del repositorio (issues de roadmap, historial limpio).
* \[ ] **F15.4 \[TUTORIAL] Caso de estudio y video corto** (60–90 s); revisar que las capturas no muestren emails de admin ni claves.

