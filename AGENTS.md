# AGENTS.md — Mapa de Hurtos Gran Resistencia

Este archivo se carga en **cada sesión**. Es corto a propósito. El detalle está en `docs/` y se lee **solo cuando el paso lo requiere**.

## Proyecto en 4 líneas
App web gratuita para ver y reportar hurtos/robos en Gran Resistencia (Chaco, Argentina): mapa de calor + puntos, filtros de tiempo y otros, reportes anónimos con **campos predefinidos (sin texto libre)**, y panel `/admin` con login solo para el administrador (moderar, editar, borrar, configurar, auditar). Es MVP y proyecto de portfolio. Se desarrolla **primero en local** (PostgreSQL de la PC, **sin Docker**) y después se despliega online con herramientas gratuitas.

## Documentos (leer bajo demanda con la herramienta de lectura)
- `docs/04-ESTADO-Y-DECISIONES.md` → **leer SIEMPRE al empezar**: estado, decisiones, entorno.
- `docs/03-PLAN-DE-EJECUCION.md` → pasos con ID (F0.1, F2.3…). Leer solo la fase actual.
- `docs/02-ARQUITECTURA-Y-DATOS.md` → stack, SQL, endpoints, estructura. Leer la sección que toque.
- `docs/01-DESCRIPCION-PROYECTO.md` → alcance, catálogos de campos, reglas de producto.
- `docs/05-GUIA-OPENCODE.md` → cómo trabajar con este agente, comandos, tutoriales.
- `docs/referencia-prototipo.html` → prototipo visual (solo referencia de diseño).
Si hay contradicción, manda `docs/04`, luego `docs/02`.

## Rutina de inicio de cada sesión
1. Leer `docs/04-ESTADO-Y-DECISIONES.md`.
2. Decir en una línea en qué paso estamos (ej.: "Vamos por F2.3: migraciones").
3. Leer solo ese paso en `docs/03` (y la sección de `docs/02` que cite).
4. Ejecutarlo siguiendo las reglas de abajo. No saltar pasos ni adelantar fases.

## Cómo trabajar (modelo gratuito: ir de a poco)
- **Una tarea pequeña por vez** (1–3 archivos). Confirmar que funciona antes de seguir.
- Después de cada tarea: correr `npm run check` (codificación de docs + lint + tipos + tests + build, cuando exista) y reportar el resultado real. Si falla, corregir antes de seguir. **Nunca decir "listo" sin haber ejecutado la verificación.**
- Editar `AGENTS.md` y `docs/*.md` siempre en UTF-8 con la herramienta de archivos: **no** usar `Set-Content`/`Out-File` ni redirecciones de PowerShell 5.1 (cambian la codificación y corrompen tildes). `npm run check:docs` detecta cualquier regresión.
- Hacer **commit** al terminar cada paso (`feat:`, `fix:`, `docs:`, `chore:`) y marcar el paso en `docs/04`.
- Si no estás seguro de una API o versión de una librería, **leer su documentación o `node_modules`** en lugar de inventar. No asumir versiones.
- Si fallás dos veces en lo mismo, **detenerte**, resumir el error y proponer opciones al usuario. No entrar en bucles.
- Código completo y funcional; sin `TODO` ocultos ni datos falsos en lugares de producción.
- Idioma: **español rioplatense** para hablar con el usuario y para textos de interfaz. Código, nombres, commits y comentarios técnicos en inglés.
- Sin sobreingeniería: lo más simple que cumpla el criterio de "Hecho cuando".

## PROTOCOLO DE TUTORIAL (obligatorio)
Hay cosas que el agente **no puede o no debe hacer solo**: instalar software con permisos de administrador, crear cuentas, configurar contraseñas, usar interfaces gráficas, editar PATH, abrir puertos/firewall, usar la app del celular, pagar o registrar tarjetas, ejecutar programas interactivos (que piden contraseñas).

En esos casos, **parar y escribir en el chat un TUTORIAL** con este formato:

```
### TUTORIAL: <título>
Por qué hace falta: <1 línea>
Pasos:
1. <acción exacta: qué abrir, qué clickear, qué comando copiar y en qué terminal>
2. ...
Resultado esperado: <qué debería ver>
Cómo comprobarlo: <comando o pantalla>
Si algo sale distinto: <causas comunes y qué hacer>
Respondé "listo" (o pegá el mensaje de error, **sin contraseñas ni claves**) y sigo.
```
Reglas del tutorial: adaptado al sistema operativo detectado; un paso = una acción; comandos listos para copiar; esperar la respuesta del usuario; **no continuar asumiendo que se hizo**.

## Reglas NO negociables
**Privacidad**
- Reportes **sin texto libre**: solo catálogos (ver `docs/01`). Sin datos personales (nombres, patentes, teléfonos, fotos, descripciones físicas).
- Ubicación **ajustada en el servidor** a grilla de 0,0005° (~50 m). Hora solo como franja. Nunca guardar la IP: solo un hash con pepper y rotación diaria (se purga a los 7 días).
- Único dato personal tolerado: email opcional en solicitud de baja (solo lo ve el admin; se borra a los 90 días de resuelta).

**Seguridad**
- Secretos (`.env`, claves, contraseñas, pepper) **nunca** en el chat, en commits ni en el frontend. `.env` está en `.gitignore`; verificar con `git status` antes de cada commit.
- El navegador **no escribe en la base**: solo habla con `/api`. La API valida todo en el servidor (zod) y usa consultas parametrizadas.
- La API se conecta con el rol de base `mapa_app` (permisos mínimos). Nunca con `postgres`.
- Admin: único usuario, sin registro público, contraseña con hash, **MFA TOTP**, sesión en cookie `httpOnly`, bloqueo por intentos, auditoría de cada acción. `/admin` con `noindex` y sin enlaces públicos.
- Endpoints públicos no devuelven hashes, `admin_note` ni emails.

**Producto**
- Aviso visible: "reportes ciudadanos no verificados". Lenguaje neutro (no "zona peligrosa"). Canal de baja y contacto visibles.
- Todo debe funcionar en **planes gratuitos**; verificar límites vigentes antes de proponer un servicio.

## Seguridad del entorno (terminal y archivos)
- Trabajar **solo dentro de la carpeta del proyecto**. Fuera de ella, solo comandos de lectura/versión (`node -v`, etc.).
- Detectar el SO y la shell al inicio (F0.1) y usar comandos compatibles. Preferir **scripts de npm/Node** antes que comandos específicos de una shell.
- **No** instalar nada global, **no** tocar PATH/servicios, **no** borrar carpetas ni usar `git reset --hard`/`git push --force` sin pedir confirmación explícita. Para instalaciones: usar el protocolo de tutorial.
- No ejecutar scripts descargados de internet sin mostrarlos y explicarlos antes.

## Stack y convenciones (resumen; detalle en `docs/02`)
- Monorepo npm workspaces: `apps/web` (React + TS + Vite + Tailwind + MapLibre GL + TanStack Query), `apps/api` (Hono + TS), `packages/shared` (catálogos y esquemas zod), `db/` (SQL).
- PostgreSQL + PostGIS **locales**. Migraciones SQL numeradas en `db/migrations/` (nunca editar una ya aplicada: crear otra). API **siempre bajo `/api`** y mismo origen (en dev, proxy de Vite).
- TypeScript estricto, sin `any` injustificado. Componentes funcionales. Carpetas por funcionalidad. Mobile first y accesible (contraste, foco, etiquetas, `prefers-reduced-motion`).
- Panel admin en `apps/web/src/features/admin/` con carga diferida.

## Cierre de sesión
Antes de terminar: commit, actualizar `docs/04` (pasos hechos, decisiones, pendientes, próximo paso) y dar al usuario un resumen de 5 líneas máximo.

## Qué NO hacer
- No cambiar decisiones registradas en `docs/04` sin avisar y obtener confirmación.
- No agregar funciones de "fuera de alcance" (`docs/01`) ni dependencias pesadas sin justificar.
- No habilitar registro de usuarios ni crear más admins.
- No inventar resultados de comandos: si no se ejecutó, decirlo.
