# 05 · Guía para trabajar con OpenCode (y un modelo gratuito)

> Para el **usuario** (y para el agente, como referencia). Los comandos y la sintaxis de configuración de OpenCode pueden cambiar: ante cualquier diferencia, manda la documentación oficial (opencode.ai/docs).

## 1. Qué esperar de un modelo gratuito

- Es más propenso a **olvidar contexto, inventar APIs, dar por hecho cosas sin verificar y entrar en bucles**.
- Por eso este proyecto está armado con: reglas cortas (`AGENTS.md`), pasos chicos con "Hecho cuando", verificación obligatoria (`npm run check`), commits frecuentes y un archivo de estado (`docs/04`) que permite retomar en una sesión nueva sin perder el hilo.
- **Privacidad:** según el modelo y proveedor, los prompts pueden usarse para mejorar el servicio. El código del proyecto va a ser público, pero **nunca pegues contraseñas, claves ni datos sensibles en el chat**. El protocolo de tutoriales está diseñado para que eso no haga falta.
- Revisá siempre lo que hace: `git diff` y `git status` antes de cada commit; confirmá que `.env` no aparezca.

## 2. Preparar la carpeta del proyecto

1. Crear una carpeta (por ejemplo `mapa-hurtos`) en un lugar sin espacios ni caracteres raros en la ruta.
2. Copiar adentro: `AGENTS.md`, `opencode.json` y la carpeta `docs/` (con `01` a `05` y `referencia-prototipo.html`).
3. Abrir esa carpeta en VS Code y una terminal integrada en ella.

## 3. Instalar y configurar OpenCode (tutorial)

1. Instalar siguiendo la guía oficial de opencode.ai/docs. Opciones habituales: instalador oficial del sitio o, con Node instalado, `npm install -g opencode-ai`. En Windows, si la instalación nativa da problemas, probar con WSL (si ya lo usás) o con la opción por npm.
2. Comprobar: `opencode --version`.
3. Abrir OpenCode dentro de la carpeta del proyecto: `opencode`.
4. **Elegir modelo gratuito:** usar el selector de modelos (comando `/models` o el atajo indicado en pantalla) y elegir uno marcado como gratuito. Tomar nota del límite de uso y de las condiciones del proveedor. Si el modelo es flojo para código, probar otro de la lista gratuita.
5. **No ejecutes `/init`:** ya existe un `AGENTS.md` y `/init` podría reescribirlo.
6. Cambiar entre agentes con `Tab`: **plan** (solo analiza y propone, sin editar) y **build** (edita y ejecuta). Recomendación: usar *plan* para pedir una propuesta del paso y *build* para ejecutarlo.

## 4. `opencode.json` (incluido)

```json
{
  "$schema": "https://opencode.ai/config.json",
  "permission": {
    "edit": "ask",
    "bash": "ask"
  }
}
```

- Con `ask`, OpenCode **pide tu aprobación** antes de editar archivos o ejecutar comandos. Es lo más seguro para empezar. Cuando ganes confianza, podés relajar `edit` a `allow` y dejar `bash` en `ask`.
- Si OpenCode muestra un error de configuración, que el agente (o vos) corrija la sintaxis según la documentación vigente de permisos.
- `AGENTS.md` se carga automáticamente; **no** agregues todos los `docs/` al campo `instructions`: ocuparían contexto en cada sesión y un modelo gratuito se saturaría. El agente lee los documentos bajo demanda.

## 5. Comandos personalizados (los crea el agente en F1.6)

Archivos en `.opencode/commands/`. Cada uno es un `.md` con una descripción y el prompt.

**`.opencode/commands/siguiente.md`**
```markdown
---
description: Continuar con el próximo paso pendiente del plan
---
Seguí la rutina de inicio de AGENTS.md: leé docs/04-ESTADO-Y-DECISIONES.md, identificá el próximo paso pendiente, leé solo ese paso en docs/03-PLAN-DE-EJECUCION.md (y la sección de docs/02-ARQUITECTURA-Y-DATOS.md que cite). Anunciá el paso en una línea y ejecutalo. Si es [TUTORIAL], escribí el tutorial con el formato de AGENTS.md y esperá mi respuesta sin avanzar. Al terminar: ejecutá la verificación real, hacé commit y marcá el paso en docs/04. $ARGUMENTS
```

**`.opencode/commands/verificar.md`**
```markdown
---
description: Ejecutar la verificación completa y reportar
---
Ejecutá `npm run check` (o, si todavía no existe, los scripts disponibles: lint, typecheck, test, build). Reportá el resultado real, sin resumir errores. Si algo falla, proponé la corrección y aplicala solo si te lo confirmo. Revisá también `git status`: verificá que no haya secretos ni `.env` en los cambios.
```

**`.opencode/commands/cerrar.md`**
```markdown
---
description: Cerrar la sesión dejando el estado actualizado
---
Cerrá la sesión según AGENTS.md: ejecutá la verificación, hacé commit de lo pendiente (revisando que no haya secretos), actualizá docs/04-ESTADO-Y-DECISIONES.md (pasos hechos, decisiones nuevas, pendientes, bloqueos y próximo paso) y dame un resumen de 5 líneas como máximo.
```

Uso: escribir `/siguiente`, `/verificar` o `/cerrar` en el chat de OpenCode.

## 6. Primer mensaje para empezar

Pegar en OpenCode (agente **build**), con los permisos en `ask`:

```
Leé AGENTS.md y docs/04-ESTADO-Y-DECISIONES.md. Vamos a empezar por la Fase 0 del plan
(docs/03-PLAN-DE-EJECUCION.md): verificación del entorno. Ejecutá F0.1 y mostrame la tabla
de lo que hay instalado. Si falta o hay que arreglar algo, seguí el protocolo de tutorial.
```

Después, en cada sesión nueva: `/siguiente`.

## 7. Buenas prácticas con un modelo gratuito

1. **Un paso por vez.** Si el agente quiere adelantarse a otros pasos, pedile que vuelva al paso actual.
2. **Pedí evidencia:** "mostrame la salida de `npm run check`". Si no la ejecutó, que la ejecute.
3. **Sesiones cortas.** Cuando la conversación se haga larga o el agente empiece a repetirse o contradecirse: `/compact` o, mejor, cerrar con `/cerrar` y abrir una sesión nueva con `/siguiente`.
4. **Commits chicos** y `git diff` antes de aprobar. Si algo se rompe, `git restore`/`git revert` desde tu terminal (no se lo delegues con `--hard`).
5. **Si falla dos veces en lo mismo:** cambiar de modelo (probar otro gratuito de la lista), o reformular el paso más chico, o pedir en plan mode una explicación del error antes de tocar código.
6. **Revisá los tutoriales** antes de seguirlos si involucran instalar algo o ejecutar scripts: el agente debe explicar qué hace cada comando.
7. **Secretos:** `.env` solo lo completás vos en tu editor. Nunca pegues su contenido en el chat.
8. **Recursos de tu PC:** no abras muchas cosas a la vez. Con web + API + PostgreSQL + el agente alcanza. Playwright y análisis pesados, al final.

## 8. Cuando el agente no puede avanzar

Opciones, de menor a mayor esfuerzo:
1. Pedirle que **resuma el problema** (error exacto, qué intentó, qué archivo) en 5 líneas.
2. Cambiar de modelo y reintentar el mismo paso.
3. Traer ese resumen más el bloque de estado de `docs/04` a una conversación con un asistente más potente (por ejemplo este mismo chat) para resolver el bloqueo, y volver con la solución a OpenCode.

## 9. Resumen del flujo de cada sesión

```
opencode  →  /siguiente  →  (agente anuncia el paso)
  ├─ si es [AGENTE]: implementa → verifica → commit → marca en docs/04
  └─ si es [TUTORIAL]: te da el tutorial → lo seguís → respondés "listo"
→  /cerrar  →  resumen y estado guardado
```
