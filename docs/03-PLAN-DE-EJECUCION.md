# 03 Â· Plan de ejecuciÃ³n (local primero, para trabajar con OpenCode)

> Cada paso tiene ID (F2.3), una \\\*\\\*etiqueta de quiÃ©n lo hace\\\*\\\* y un \\\*\\\*"Hecho cuando"\\\*\\\* verificable.
> - \\\*\\\*\\\[AGENTE]\\\*\\\* lo hace el agente solo (cÃ³digo, archivos, comandos dentro del proyecto).
> - \\\*\\\*\\\[TUTORIAL]\\\*\\\* el agente \\\*\\\*no debe hacerlo solo\\\*\\\*: escribe un tutorial en el chat (formato en `AGENTS.md`), espera a que el usuario lo haga y confirme.
> - \\\*\\\*\\\[AMBOS]\\\*\\\* el agente prepara y el usuario ejecuta o completa una parte.
>
> Los comandos son orientativos: verificar contra la documentaciÃ³n oficial vigente. Marcar los pasos en `docs/04` al terminar cada uno.
>
> \\\*\\\*Modelo gratuito:\\\*\\\* los pasos son chicos a propÃ³sito. Un paso por vez; verificar; commit.

## Mapa de fases

|Fase|Tema|Etapa|
|-|-|-|
|F0|VerificaciÃ³n del entorno|Local|
|F1|Repositorio y esqueleto|Local|
|F2|Base de datos local|Local|
|F3|API base|Local|
|F4|Mapa|Local|
|F5|Filtros|Local|
|F6|Reporte ciudadano|Local|
|F7|Votos y bajas|Local|
|F8|Panel de administraciÃ³n|Local|
|F9|Contenido, legal y marca|Local|
|F10|PWA, accesibilidad, rendimiento|Local|
|F11|Pruebas y seguridad|Local|
|**Hito**|**MVP funcionando en la PC**||
|F12|Preparar el despliegue|Online|
|F13|Despliegue gratuito|Online|
|F14|Siembra y lanzamiento|Online|
|F15|Portfolio|Online|

**Ruta mÃ­nima si hay que acortar:** F0 â†’ F1 â†’ F2 â†’ F3 â†’ F4 â†’ F6 â†’ F8 (moderar, editar, borrar) â†’ F9 â†’ F12 â†’ F13 â†’ F14.

\---

## F0 Â· VerificaciÃ³n del entorno

**Objetivo:** confirmar quÃ© hay instalado y dejarlo funcionando. El usuario ya tiene Git, Node, PostgreSQL y VS Code (a comprobar). **Sin Docker.**

* \[x] **F0.1 \[AGENTE] InspecciÃ³n.** Ejecutar y reportar en una tabla âœ“/âœ— con la versiÃ³n de cada uno:

  * SO y arquitectura: `node -p "process.platform + ' ' + process.arch"` y detectar la shell.
  * `git --version`, `node -v`, `npm -v`, `psql --version`, `code --version` (este Ãºltimo es opcional).
  * `git config --global user.name` y `user.email`.
  * Anotar todo en `docs/04` secciÃ³n 1.
* \[x] **F0.2 \[AGENTE] Evaluar contra los mÃ­nimos:** Git cualquiera reciente; **Node: versiÃ³n LTS vigente** (mÃ­nimo 20); **PostgreSQL â‰¥ 14** (recomendado 15 o superior); **PostGIS** compatible con esa versiÃ³n. Si algo no cumple: tutorial de actualizaciÃ³n (F0.3â€“F0.6).
* \[x] **F0.3 \[TUTORIAL] (No aplicaba) Si `psql` no se reconoce** (tÃ­pico en Windows): agregar la carpeta `bin` de PostgreSQL (por ejemplo `C:\\\\Program Files\\\\PostgreSQL\\\\<versiÃ³n>\\\\bin`) al PATH, **cerrar y abrir** la terminal y reintentar `psql --version`.
* \[x] **F0.4 \[TUTORIAL] Comprobar que el servidor PostgreSQL estÃ¡ en marcha.** El usuario ejecuta `psql -U postgres -c "select version();"` (pide su contraseÃ±a de `postgres`, que **no se comparte en el chat**). Si no conecta: iniciar el servicio (Windows: `services.msc` â†’ servicio `postgresql-x64-<versiÃ³n>` â†’ Iniciar; macOS/Linux: segÃºn instalaciÃ³n).
* \[x] **F0.5 \[TUTORIAL] Comprobar PostGIS.** El usuario ejecuta `psql -U postgres -c "select name, default\\\_version from pg\\\_available\\\_extensions where name = 'postgis';"`. Si no devuelve filas, instalar PostGIS:

  * Windows: abrir **Application Stack Builder** (viene con PostgreSQL) â†’ elegir el servidor â†’ *Spatial Extensions* â†’ **PostGIS** â†’ instalar con las opciones por defecto.
  * Linux (Debian/Ubuntu): `sudo apt install postgresql-<versiÃ³n>-postgis-3`.
  * macOS (Homebrew): `brew install postgis`.
  * Repetir la consulta: debe devolver una fila.
* \[x] **F0.6 \[TUTORIAL] (No aplicaba) Si Node es anterior al mÃ­nimo:** instalar la versiÃ³n LTS vigente desde nodejs.org (o `nvm-windows`/`nvm`), reabrir la terminal y comprobar `node -v`.
* \[x] **F0.7 \[TUTORIAL] (No aplicaba) Si falta la identidad de Git:** `git config --global user.name "Tu Nombre"`, `git config --global user.email "tu@email"`, `git config --global init.defaultBranch main`.
* \[x] **F0.8 \[TUTORIAL] (Recomendado) Cuentas y herramientas que se usarÃ¡n mÃ¡s adelante:**

  * Gestor de contraseÃ±as (ej. Bitwarden) para guardar claves.
  * Una app autenticadora en el celular (Google Authenticator, Aegis, Authy u otra) para el MFA del admin (F8).
  * Cuenta de **MapTiler** (se necesita en F4).
  * Cuenta de **GitHub** (recomendado desde el principio como respaldo remoto del cÃ³digo).
  * Cuenta de **Cloudflare** (mÃ¡s adelante: despliegue y Turnstile real).
* \[x] **F0.9 \[TUTORIAL] (Opcional) Extensiones de VS Code:** ESLint, Prettier, Tailwind CSS IntelliSense.
* \[x] **F0.10 \[AGENTE] Recomendaciones para una PC modesta** (decirlas al usuario): cerrar programas pesados, correr solo lo necesario (web + API), dejar Playwright para el final, evitar abrir muchas pestaÃ±as del navegador de desarrollo.

**Hecho cuando:** la tabla de F0.1 estÃ¡ completa en `docs/04`, `psql` conecta, PostGIS figura disponible y el usuario confirmÃ³ las cuentas recomendadas (o las posterga a propÃ³sito).

\---

## F1 Â· Repositorio y esqueleto

* \[x] **F1.1 \[AGENTE] Repositorio local:** si no existe, `git init`; crear `.gitignore` (`node\\\_modules`, `dist`, `.env`, `.env.\\\*` salvo `.env.example`, logs, `.DS\\\_Store`); primer commit con `AGENTS.md`, `opencode.json` y `docs/`.
* \[x] **F1.2 \[AGENTE] Monorepo con npm workspaces:** `package.json` raÃ­z con `workspaces: \\\["apps/\\\*", "packages/\\\*"]`. Crear `apps/web` (Vite + React + TS), `apps/api` (TypeScript + Hono), `packages/shared`. Usar `npm create vite@latest` con las opciones no interactivas disponibles.
* \[x] **F1.3 \[AGENTE] Dependencias** (verificar versiones vigentes al instalar):

  * web: `maplibre-gl`, `@tanstack/react-query`, `react-router-dom`, `zod`, Tailwind CSS (guÃ­a oficial para Vite).
  * api: `hono`, `@hono/node-server`, `zod`, `postgres` (o `pg`), `bcryptjs`, `otplib`, `qrcode`, `tsx`.
  * raÃ­z (dev): `typescript`, `vitest`, `eslint`, `prettier`, `concurrently`, `dotenv`.
* \[x] **F1.4 \[AGENTE] Calidad:** TypeScript `strict`, ESLint, Prettier, `.editorconfig`; scripts de la secciÃ³n 4 de `docs/02` (los que apliquen ahora); `npm run check` ejecuta lint + typecheck + test + build.
* \[x] **F1.5 \[AGENTE] `.env.example`** con todas las variables de `docs/02` Â§5 y valores de ejemplo **no reales**; crear `.env` copiÃ¡ndolo y **verificar con `git status` que `.env` no aparece**.
* \[x] **F1.6 \[AGENTE] Comandos de OpenCode:** crear `.opencode/commands/siguiente.md`, `cerrar.md` y `verificar.md` con el contenido de `docs/05` Â§5.
* \[x] **F1.7 \[AGENTE] "Hola mundo" de punta a punta:** `GET /api/health` en la API; proxy `/api` â†’ `8787` en Vite; la pÃ¡gina web muestra "API OK". `npm run dev` levanta ambos.
* \[x] **F1.8 \[AGENTE] Test de humo** de la API (`app.request('/api/health')`) con Vitest.
* \[x] **F1.9 \[AGENTE] Commit** y marcar el paso en `docs/04`.
* \[x] **F1.10 \[TUTORIAL] (Recomendado) Repositorio remoto en GitHub:** crear repo vacÃ­o (pÃºblico, sin README), agregar el remoto y hacer el primer `git push`. Explicar autenticaciÃ³n (GitHub CLI `gh auth login` o administrador de credenciales).

**Hecho cuando:** `npm run dev` muestra "API OK" en el navegador y `npm run check` pasa.

\---

## F2 Â· Base de datos local

* \[x] **F2.1 \[AGENTE] Escribir `db/bootstrap.sql`** (doc 02 Â§6.1) y `db/README.md` explicando cÃ³mo usarlo.
* \[x] **F2.2 \[TUTORIAL] Ejecutar el bootstrap como superusuario.** El usuario elige dos contraseÃ±as (una para `mapa\\\_owner` y otra para `mapa\\\_app`), las guarda en su gestor, corre `psql -U postgres -v owner\\\_pw="'...'" -v app\\\_pw="'...'" -f db/bootstrap.sql` y luego, en cada base (`mapa\\\_hurtos\\\_dev` y `mapa\\\_hurtos\\\_test`), `create extension if not exists postgis; create extension if not exists pgcrypto;`. DespuÃ©s completa **Ã©l mismo** las variables `DATABASE\\\_URL\\\*` en su `.env` (el agente le indica el formato, sin ver las claves).
* \[x] **F2.3 \[AGENTE] Runner de migraciones** `scripts/migrate.mjs`: aplica en orden `db/migrations/\\\*.sql`, registra en `schema\\\_migrations`, usa `DATABASE\\\_URL\\\_OWNER`, cada migraciÃ³n en transacciÃ³n, es idempotente por nombre. Scripts `db:migrate` y `db:reset:test`.
* \[x] **F2.4 \[AGENTE] Migraciones** `0001`â€“`0005` segÃºn `docs/02` Â§6.2â€“6.5 (una por tema). Aplicar en `mapa\\\_hurtos\\\_dev`.
* \[x] **F2.5 \[AGENTE] Semillas de desarrollo:** `scripts/seed.mjs` con \~150 reportes ficticios dentro de la geocerca (focos, fechas del Ãºltimo aÃ±o, varios estados incluyendo `pending`). Marcados como datos de prueba; **nunca** correr contra producciÃ³n.
* \[x] **F2.6 \[AGENTE] Pruebas de base de datos** contra `mapa\\\_hurtos\\\_test`: el rol `mapa\\\_app` no puede modificar ni borrar `admin\\\_audit\\\_log`; el trigger de votos cuenta y pasa a `pending`; `reports\\\_in\\\_range` filtra bien; `public\\\_reports` no expone columnas sensibles.
* \[x] **F2.7 \[AGENTE] Script de purga** `scripts/purge.mjs` (doc 02 Â§6.6) con prueba.

**Hecho cuando:** `npm run db:migrate` y `npm run db:seed` funcionan, y los tests de base pasan.

\---

## F3 Â· API base

* [x] **F3.1 [AGENTE] `lib/env.ts`** (validaciÃ³n con zod, error claro si falta algo) y `lib/db.ts` (conexiÃ³n con `DATABASE_URL`).
* [x] **F3.2 [AGENTE] Middlewares:** cabeceras de seguridad, lÃ­mite de tamaÃ±o de cuerpo, manejo de errores genÃ©rico, verificaciÃ³n de `Origin` en mÃ©todos que modifican, sin logs de IP/cuerpos.
* [x] **F3.3 [AGENTE] `packages/shared`:** catÃ¡logos (doc 01 Â§6), tipos, esquemas zod, geocerca y funciÃ³n `snap`.
* [x] **F3.4 [AGENTE] `GET /api/settings` y `GET /api/reports`** con validaciÃ³n de filtros y respuesta con lista blanca de campos.
* [x] **F3.5 [AGENTE] Tests de API:** filtros, lÃ­mites, y que el JSON pÃºblico **no** incluya `reporter_hash`, `admin_note` ni emails.

**Hecho cuando:** `curl`/navegador a `/api/reports?dias=30` devuelve datos de la semilla y los tests pasan.

\---

## F4 Â· Mapa

* [x] **F4.1 [TUTORIAL] MapTiler:** clave restringida por dominio (`localhost` y `127.0.0.1`), estilos `dataviz-v4` (claro) y `dataviz-v4-dark` (oscuro), guardada en `.env` como `VITE_MAPTILER_KEY`.
* \[x] **F4.2 \[AGENTE] Componente `MapView`** (MapLibre): centro, zoom, `maxBounds`, controles, atribuciÃ³n visible. **Validar la geocerca** a ojo sobre el mapa (Resistencia, Barranqueras, Fontana, Vilelas) y ajustar `packages/shared` si hace falta; registrar valores finales en `docs/04`.
* [x] **F4.3 [AGENTE] Hook `useReports(filters)`** con TanStack Query contra `/api/reports`.
* \[ ] **F4.4 \[AGENTE] Capa de calor** con `weight`, intensidad y radio por zoom, rampa de color accesible (no solo rojo).
* \[ ] **F4.5 \[AGENTE] Capa de puntos** a zoom alto (color + forma por tipo) y popup con detalle y enlace de fuente si es de prensa.
* \[ ] **F4.6 \[AGENTE] Selector calor/puntos, leyenda y aviso** "reportes ciudadanos no verificados".
* \[ ] **F4.7 \[AGENTE] Estados:** cargando, vacÃ­o, error, contador de resultados; banner desde `/api/settings`.
* \[ ] **F4.8 \[AGENTE] BotÃ³n "mi ubicaciÃ³n"** (permiso opcional del navegador).

**Hecho cuando:** el mapa muestra calor y puntos con la semilla, de forma fluida.

\---

## F5 Â· Filtros

* \[ ] **F5.1 \[AGENTE] Estado de filtros en la URL** (`dias`, `tipos`, `franja`, `violencia`, `vista`) con valores por defecto (30 dÃ­as).
* \[ ] **F5.2 \[AGENTE] UI mobile first:** perÃ­odo (24 h / semana / mes / aÃ±o), tipos (chips), franja, modalidad, vista; panel colapsable y botÃ³n "restablecer".
* \[ ] **F5.3 \[AGENTE] Tests** del mapeo filtros â†” URL â†” parÃ¡metros de API.
* \[ ] **F5.4 \[AGENTE] BotÃ³n "copiar enlace"** de la vista actual.

**Hecho cuando:** abrir una URL con filtros reproduce exactamente la misma vista.

\---

## F6 Â· Reporte ciudadano

* \[ ] **F6.1 \[AGENTE] Turnstile en modo prueba:** usar las claves de prueba que publica Cloudflare en su documentaciÃ³n (verificar los valores vigentes); cargarlas en `.env`. La verificaciÃ³n real se configura en F13.
* \[ ] **F6.2 \[AGENTE] `POST /api/reports`** con el flujo de `docs/02` Â§7: zod, `reporting\\\_enabled`, Turnstile, hash y lÃ­mite diario, geocerca, `occurred\\\_on`, snap, insert.
* \[ ] **F6.3 \[AGENTE] UI del reporte:** botÃ³n "Reportar" â†’ elegir ubicaciÃ³n en el mapa (indicar que se ajustarÃ¡ a la cuadra) â†’ formulario en hoja inferior con todos los campos cerrados â†’ Turnstile â†’ envÃ­o â†’ confirmaciÃ³n.
* \[ ] **F6.4 \[AGENTE] Errores claros** en la UI: 429 (lÃ­mite), 503 (pausado), 422 (fuera de zona), red.
* \[ ] **F6.5 \[AGENTE] Aviso de duplicados:** si hay reportes parecidos cerca (â‰ˆ100 m, Ãºltimas 24 h) sugerir confirmar en lugar de crear.
* \[ ] **F6.6 \[AGENTE] Tests de API:** enums invÃ¡lidos, fuera de zona, lÃ­mite diario, pausa, que la ubicaciÃ³n guardada estÃ© ajustada a la grilla.

**Hecho cuando:** se crea un reporte desde la interfaz y aparece en el mapa con ubicaciÃ³n ajustada.

\---

## F7 Â· Votos y bajas

* \[ ] **F7.1 \[AGENTE] `POST /api/reports/:id/vote`** (un voto por huella y reporte, lÃ­mite diario, `voting\\\_enabled`) y botones Confirmar/Marcar en el detalle; recordar localmente lo ya votado (solo UX).
* \[ ] **F7.2 \[AGENTE] Verificar** conteos, pesos del heatmap y paso a `pending` al alcanzar el umbral (tests).
* \[ ] **F7.3 \[AGENTE] `POST /api/takedowns`** y UI "Solicitar baja" (motivo de lista, email opcional con aviso de uso y retenciÃ³n).
* \[ ] **F7.4 \[AGENTE] Tests** de lÃ­mites y de que el email no se exponga en rutas pÃºblicas.

**Hecho cuando:** un reporte marcado por varias huellas distintas deja de verse en el mapa.

\---

## F8 Â· Panel de administraciÃ³n

> En `apps/web/src/features/admin/` con carga diferida; API en `routes/admin/\\\*`. Sin enlaces desde la interfaz pÃºblica; `noindex`.

* \[ ] **F8.1 \[AGENTE] AutenticaciÃ³n en la API:** `login` (bcrypt, bloqueo por intentos, mensajes genÃ©ricos), sesiones (token aleatorio, `sha256` en base, cookie `httpOnly`), `me`, `logout`, middleware `requireAdmin` que exige sesiÃ³n **y** MFA cumplido.
* \[ ] **F8.2 \[AGENTE] MFA TOTP:** `enroll` (secreto cifrado con `TOTP\\\_ENC\\\_KEY` + QR), `confirm`, `verify` en login.
* \[ ] **F8.3 \[AGENTE] Script `scripts/admin-create.mjs`** (pide email y contraseÃ±a por prompt de terminal; valida fortaleza; guarda el hash).
* \[ ] **F8.4 \[TUTORIAL] Crear el administrador y activar el MFA.** El usuario corre `npm run admin:create` **en su propia terminal** (el agente no puede teclear contraseÃ±as), entra a `/admin/login`, escanea el QR con su app autenticadora y confirma un cÃ³digo. Guardar un **cÃ³digo de respaldo** / la clave en el gestor de contraseÃ±as.
* \[ ] **F8.5 \[AGENTE] Rutas protegidas del front:** guardas, redirecciÃ³n al login, pantalla de acceso denegado, `noindex`.
* \[ ] **F8.6 \[AGENTE] Dashboard** (`GET /api/admin/stats`): totales, Ãºltimas 24 h, pendientes, marcados, bajas abiertas, desglose por tipo y fuente.
* \[ ] **F8.7 \[AGENTE] Cola de moderaciÃ³n:** lista de `pending` con vista en mapa; aprobar / ocultar / eliminar; acciones en lote.
* \[ ] **F8.8 \[AGENTE] Listado de reportes:** filtros (estado, tipo, fecha, fuente), bÃºsqueda por ID, paginaciÃ³n, selecciÃ³n mÃºltiple.
* \[ ] **F8.9 \[AGENTE] EdiciÃ³n de reporte:** campos de catÃ¡logo, estado, nota interna y **mover la ubicaciÃ³n** en el mapa (con snap).
* \[ ] **F8.10 \[AGENTE] EliminaciÃ³n:** lÃ³gica (`deleted`, con "restaurar") y definitiva con doble confirmaciÃ³n.
* \[ ] **F8.11 \[AGENTE] Alta manual de prensa:** URL https obligatoria, fecha y campos de catÃ¡logo; `source = 'press'`. GuÃ­a en pantalla: no copiar texto de noticias ni cargar nombres.
* \[ ] **F8.12 \[AGENTE] Bandeja de bajas:** ver solicitud, reporte en mapa, aceptar (ocultar/eliminar) o rechazar con nota.
* \[ ] **F8.13 \[AGENTE] ConfiguraciÃ³n:** interruptores de reportes y votos, banner, umbral de marcas, lÃ­mites diarios, dÃ­as mÃ¡ximos.
* \[ ] **F8.14 \[AGENTE] AuditorÃ­a:** cada acciÃ³n escribe en `admin\\\_audit\\\_log` en la misma transacciÃ³n; visor paginado con diferencias antes/despuÃ©s.
* \[ ] **F8.15 \[AGENTE] ExportaciÃ³n CSV** sin hashes ni nota interna sensible.
* \[ ] **F8.16 \[AGENTE] Seguridad de cuenta:** cambio de contraseÃ±a, cerrar sesiÃ³n, ver estado del MFA.
* \[ ] **F8.17 \[AGENTE] Tests:** sin sesiÃ³n â†’ 401; sesiÃ³n sin MFA â†’ 403; admin OK; el rol no puede alterar auditorÃ­a; la auditorÃ­a registra cada cambio; bloqueo por intentos.

**Hecho cuando:** moderÃ¡s la cola, editÃ¡s un reporte, pausÃ¡s los reportes con un interruptor y todo queda en auditorÃ­a.

\---

## F9 Â· Contenido, legal y marca

* \[ ] **F9.1 \[AGENTE] Pantalla "Acerca de":** cÃ³mo funciona, de dÃ³nde salen los datos, que son reportes no verificados, el sesgo de reporte, que no reemplaza la denuncia.
* \[ ] **F9.2 \[AGENTE] Borradores de TÃ©rminos y PolÃ­tica de privacidad** en espaÃ±ol claro (quÃ© se recopila y quÃ© no, hashes, retenciÃ³n, bajas, contacto, referencia a la Ley 25.326). Marcar como **borrador pendiente de revisiÃ³n profesional**.
* \[ ] **F9.3 \[TUTORIAL] Definir con el usuario:** nombre final, email de contacto del proyecto y revisiÃ³n legal (profesional o asesorÃ­a disponible).
* \[ ] **F9.4 \[AGENTE] Tarjeta de contexto oficial** con cifras SNIC del departamento (datos.gob.ar), con fuente y aÃ±o; **buscar en la web los datos vigentes** antes de cargarlos.
* \[ ] **F9.5 \[AGENTE] RevisiÃ³n de textos de interfaz:** neutros, sin alarmismo, mensajes de error amigables.

\---

## F10 Â· PWA, accesibilidad y rendimiento

* \[ ] **F10.1 \[AGENTE] PWA:** manifiesto, Ã­conos, service worker (plugin PWA de Vite), cobertura offline bÃ¡sica del shell.
* \[ ] **F10.2 \[AGENTE] Accesibilidad:** contraste, foco, etiquetas, teclado, modo oscuro, `prefers-reduced-motion`.
* \[ ] **F10.3 \[AGENTE] Rendimiento:** revisar tamaÃ±o del bundle (el admin debe quedar en chunk separado), memorizar GeoJSON, lÃ­mite de 5000 puntos.
* \[ ] **F10.4 \[TUTORIAL] AuditorÃ­a con Lighthouse y axe** en Chrome DevTools (objetivo: â‰¥ 90 en mÃ³vil y sin problemas graves de accesibilidad); el usuario pega los resultados (sin datos sensibles) y el agente corrige.

\---

## F11 Â· Pruebas y seguridad

* \[ ] **F11.1 \[AGENTE] Completar cobertura:** unit, base de datos y API; `npm run check` verde.
* \[ ] **F11.2 \[AGENTE] Checklist de seguridad automatizable:** la API rechaza entradas invÃ¡lidas; ninguna ruta pÃºblica devuelve campos sensibles; `/api/admin/\\\*` exige sesiÃ³n y MFA; los lÃ­mites funcionan; bÃºsqueda de secretos en el repo (`git log -p`, patrones de claves) sin hallazgos.
* \[ ] **F11.3 \[TUTORIAL] Probar desde el celular en la red local:** iniciar Vite con acceso en red (`--host`), averiguar la IP de la PC, permitir el puerto en el firewall si hace falta y abrir la app desde el celular conectado al mismo Wi-Fi. Probar un reporte real y el admin.
* \[ ] **F11.4 \[AGENTE] Prueba de rendimiento** del mapa con 5000 puntos.
* \[ ] **F11.5 \[AGENTE] (Opcional) E2E con Playwright** de los flujos principales, solo si la PC lo tolera.
* \[ ] **F11.6 \[AGENTE] Lista de pendientes conocidos** para el README.

**Hito: MVP local completo.** Criterios: reporte en < 30 s sin escribir texto; filtros reflejados en la URL; ninguna ruta pÃºblica expone hashes/notas/emails; el admin modera, edita, borra, pausa y audita con MFA; `npm run check` verde.

\---

## F12 Â· Preparar el despliegue

* \[ ] **F12.1 \[AGENTE] Investigar en la web las condiciones vigentes** de las opciones de `docs/02` Â§10 (lÃ­mites gratuitos, PostGIS disponible, pausas por inactividad, compatibilidad con Hono y con el driver SQL, respaldos). Presentar una **tabla comparativa corta** al usuario.
* \[ ] **F12.2 \[TUTORIAL] DecisiÃ³n:** el usuario elige opciÃ³n; el agente la registra como decisiÃ³n en `docs/04` y crea un ADR en `docs/adr/`.
* \[ ] **F12.3 \[AGENTE] Adaptaciones:** entrada de despliegue de la API (sin tocar `app.ts`), driver y `lib/db.ts` segÃºn plataforma, `\\\_headers`/CSP (Supabase no, solo MapTiler, Turnstile y analÃ­tica), `\\\_redirects` SPA, `robots.txt` con `Disallow: /admin`, cookies `Secure`, variables de producciÃ³n documentadas.
* \[ ] **F12.4 \[AGENTE] Build de producciÃ³n local** y prueba de humo.
* \[ ] **F12.5 \[AGENTE] Documentar el procedimiento de migraciÃ³n a producciÃ³n** (quÃ© se corre, en quÃ© orden, cÃ³mo hacer rollback).

\---

## F13 Â· Despliegue gratuito

* \[ ] **F13.1 \[TUTORIAL] Base de datos online** con PostGIS: crear cuenta y proyecto, habilitar PostGIS, obtener la cadena de conexiÃ³n, crear rol limitado equivalente a `mapa\\\_app` y rol de migraciones; guardar todo en el gestor de contraseÃ±as.
* \[ ] **F13.2 \[AGENTEâ†’TUTORIAL] Migrar el esquema** a producciÃ³n con el runner (`DATABASE\\\_URL\\\_OWNER` apuntando a producciÃ³n, **solo para esa corrida**). **Nunca** ejecutar la semilla de pruebas en producciÃ³n.
* \[ ] **F13.3 \[TUTORIAL] Alojar la app** (segÃºn la decisiÃ³n de F12): conectar el repositorio, configurar variables y secretos de producciÃ³n (`HASH\\\_PEPPER`, `SESSION\\\_SECRET`, `TOTP\\\_ENC\\\_KEY`, `INTERNAL\\\_JOB\\\_KEY`, `TURNSTILE\\\_SECRET`, etc., **nuevos y distintos de los locales**).
* \[ ] **F13.4 \[TUTORIAL] Turnstile real y MapTiler:** crear el widget de Turnstile para el dominio final, restringir la clave de MapTiler al dominio final.
* \[ ] **F13.5 \[TUTORIAL] Crear el admin en producciÃ³n** (`admin:create` apuntando a la base de producciÃ³n, desde la terminal del usuario) y enrolar MFA.
* \[ ] **F13.6 \[TUTORIAL] Tareas programadas:** purga diaria (job programado que llame a `/api/internal/purge`) y *keepalive* si la base se pausa por inactividad.
* \[ ] **F13.7 \[TUTORIAL] AnalÃ­tica sin cookies, monitoreo de disponibilidad gratuito y respaldo periÃ³dico** (exportaciÃ³n CSV desde el panel o volcado de la base).
* \[ ] **F13.8 \[AGENTE] Runbook** en `docs/`: pausar reportes, restaurar un reporte, rotar claves y pepper, responder una baja, quÃ© hacer ante abuso.
* \[ ] **F13.9 \[AGENTEâ†’TUTORIAL] Prueba de humo en producciÃ³n** y simulacro de abuso (pausar, ocultar en lote, ajustar umbrales).

\---

## F14 Â· Siembra y lanzamiento

* \[ ] **F14.1 \[TUTORIAL] Sembrar el mapa:** el usuario recopila 30â€“60 noticias locales recientes y las carga desde el panel (con enlace de fuente; sin copiar textos ni nombres). El agente puede preparar una plantilla de planilla para ordenarlas.
* \[ ] **F14.2 \[TUTORIAL] Beta cerrada** con 10â€“20 personas y un formulario corto de feedback.
* \[ ] **F14.3 \[AGENTE] Ajustes** segÃºn feedback.
* \[ ] **F14.4 \[TUTORIAL] Lanzamiento** en grupos concretos de la ciudad, con un mensaje claro de quÃ© es y quÃ© no es.
* \[ ] **F14.5 \[TUTORIAL] MediciÃ³n semanal** de las mÃ©tricas (`docs/01` Â§11) y moderaciÃ³n rutinaria (revisar la cola 2â€“3 veces por semana).
* \[ ] **F14.6 Retrospectiva** a las 4â€“8 semanas: continuar, pivotar o cerrar; registrar en `docs/04`.

\---

## F15 Â· Portfolio

* \[ ] **F15.1 \[AGENTE] README:** demo, capturas, problema, arquitectura (diagrama), decisiones clave, seguridad y privacidad, cÃ³mo correrlo localmente, lÃ­mites conocidos, roadmap.
* \[ ] **F15.2 \[AGENTE] ADRs** en `docs/adr/`: stack, campos cerrados, snapping, antiabuso, modelo de admin, hosting elegido, siembra de datos.
* \[ ] **F15.3 \[AGENTE] `SECURITY.md`**, licencia y orden del repositorio (issues de roadmap, historial limpio).
* \[ ] **F15.4 \[TUTORIAL] Caso de estudio y video corto** (60â€“90 s); revisar que las capturas no muestren emails de admin ni claves.


