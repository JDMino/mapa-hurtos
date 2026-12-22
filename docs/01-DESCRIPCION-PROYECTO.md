# 01 · Descripción del proyecto

## 1. Resumen

Aplicación web (PWA) gratuita para **visualizar y reportar hurtos y robos en Gran Resistencia, Chaco**, con mapa de calor, vista de puntos y filtros. Cualquier persona puede cargar un reporte en menos de 30 segundos, de forma anónima, eligiendo opciones predefinidas. Un **administrador** (una sola persona, con login protegido) modera, edita y elimina reportes y gestiona la configuración del sitio.

Se desarrolla y prueba primero **en local** (PostgreSQL en la propia PC, sin Docker) y luego se despliega online con herramientas gratuitas.

Objetivos del MVP:

1. **Validar recepción:** ver si la gente de la zona usa la herramienta y carga reportes.
2. **Portfolio:** demostrar producto, geodatos, backend seguro, antiabuso, privacidad, administración y despliegue gratuito.

## 2. Problema que resuelve

- La información sobre dónde y cuándo ocurren hurtos circula dispersa (grupos de WhatsApp, redes, noticias) y no se puede consultar de forma ordenada.
- Las estadísticas oficiales disponibles (SNIC, datos.gob.ar) son **agregadas por departamento**, sin detalle de barrio o cuadra.
- No hay una herramienta simple, local y actualizada para ver qué pasa en una zona.

## 3. Alcance

### Geográfico
- **Gran Resistencia:** Resistencia, Barranqueras, Fontana y Puerto Vilelas.
- Caja geográfica aproximada, **a validar en F4.2**: latitud −27.56 a −27.38, longitud −59.08 a −58.88. Fuera de ella, los reportes se rechazan.

### Funcional público (MVP)
- Mapa interactivo con vista de **calor** y de **puntos**.
- **Filtros:** período (24 h, semana, mes, año), tipo de delito, franja del día, modalidad (violencia).
- **Reporte anónimo** con campos predefinidos (ver catálogos).
- **Confirmar** y **marcar como falso/inapropiado**.
- **Solicitar baja** de un reporte (por ejemplo, titulares de comercios o vecinos afectados).
- Reportes **sembrados** desde noticias locales (con enlace a la fuente), diferenciados visualmente.
- Pantalla "Acerca de": cómo funciona, límites de los datos, privacidad, términos, contacto.
- Tarjeta de contexto con cifras oficiales SNIC del departamento (referencia, separada del mapa).
- PWA instalable, responsive, modo claro/oscuro.
- Banner opcional de aviso (controlado por el admin).

### Funcional de administración (MVP)
Acceso exclusivo en `/admin`, con email + contraseña + MFA (TOTP). Funciones:

| Función | Detalle |
|---|---|
| **Dashboard** | Totales, últimas 24 h, pendientes de moderación, marcados, bajas abiertas, desglose por tipo y por fuente |
| **Cola de moderación** | Reportes `pending` (ocultados automáticamente por marcas): aprobar, ocultar o eliminar |
| **Listado de reportes** | Filtros (estado, tipo, fecha, fuente), búsqueda por ID, paginación, acciones masivas |
| **Edición** | Modificar campos de catálogo, estado, nota interna y **ubicación** (mover el punto en el mapa, con ajuste a grilla) |
| **Eliminación** | Borrado lógico (`deleted`, reversible) y borrado definitivo con doble confirmación |
| **Alta manual** | Cargar reportes de prensa con fuente (URL obligatoria) para sembrar el mapa |
| **Solicitudes de baja** | Bandeja con aceptar/rechazar y nota de resolución; al aceptar, oculta o elimina el reporte |
| **Configuración** | Interruptores: reportes y votos habilitados; banner; umbral de marcas; límites diarios; máximo de días hacia atrás |
| **Auditoría** | Registro inmutable de cada cambio (quién, qué, antes y después) |
| **Exportación** | CSV de reportes (sin hashes) para análisis o respaldo |
| **Seguridad de cuenta** | Cambio de contraseña, enrolar/verificar MFA, cerrar sesión |

### Fuera de alcance del MVP
- Cuentas de usuarios públicos, perfiles, login para ciudadanos.
- Múltiples roles de administración (hay un único admin; ampliar es etapa 2).
- Fotos, videos, comentarios, mensajes o funciones sociales.
- Texto libre en reportes ciudadanos.
- Notificaciones push, rutas "más seguras", scoring de barrios.
- Otras ciudades. App nativa.

> Etapa 2 (solo si hay tracción): alertas por zona, estadísticas por barrio, más ciudades de Chaco, moderadores adicionales con roles, API pública de datos agregados.

## 4. Usuarios

- **Vecinos y comerciantes** del Gran Resistencia.
- **Estudiantes y trabajadores** que se mueven por la ciudad.
- **Administrador** (el autor del proyecto).
- **Evaluadores de portfolio** que revisan repositorio y demo.

## 5. Principios de producto

1. **Rápido:** reportar en ≤ 30 segundos, sin registro.
2. **Privado por diseño:** sin datos personales; ubicación y hora generalizadas.
3. **Honesto:** reportes no verificados; se comunica el sesgo de reporte.
4. **Resistente al abuso:** captcha, límites, votos, ocultamiento automático y moderación humana.
5. **Neutro:** lenguaje sin estigmatización; números siempre con contexto (fecha, cantidad).
6. **Administrable:** todo lo que pueda salir mal se puede apagar, corregir o auditar sin tocar código.

## 6. Catálogos de campos (valores permitidos)

Fuente de verdad de los enums de base de datos y de la interfaz. Clave técnica → etiqueta.

| Campo | Valores |
|---|---|
| `crime_type` (tipo) | `robo_persona` Robo a persona · `arrebato_motochorro` Arrebato / motochorro · `vehiculo` Moto / vehículo · `domicilio` Domicilio · `comercio` Comercio · `otro` Otro |
| `stolen_item` (qué se llevaron) | `celular` Celular · `dinero_billetera` Dinero / billetera · `moto` Moto · `bicicleta` Bicicleta · `mochila_bolso` Mochila / bolso · `autopartes` Autopartes · `otro` Otro |
| `modus` (cómo ocurrió) | `arrebato_moto` Arrebato desde moto · `a_pie` A pie · `forzaron_acceso` Forzaron puerta o ventana · `descuido` Descuido · `entro_comercio` Entró al comercio · `otro` Otro |
| `place_type` (lugar) | `via_publica` Vía pública · `vehiculo_estacionado` Vehículo estacionado · `domicilio` Domicilio · `comercio` Comercio · `transporte_publico` Transporte público · `plaza_parque` Plaza o parque |
| `offenders_count` (autores) | `1` 1 persona · `2` 2 personas · `3_o_mas` 3 o más · `no_sabe` No sé |
| `violence_level` (modalidad) | `sin_violencia` Sin violencia · `con_violencia` Con violencia · `con_arma` Con arma |
| `time_band` (franja) | `manana` Mañana (6–12) · `tarde` Tarde (12–20) · `noche` Noche (20–6) |
| `denounced_status` (denuncia) | `si` Sí · `no` No · `en_tramite` En trámite |
| `occurred_when` (solo formulario) | `hoy` · `ayer` · `hace_3_dias` · `hace_una_semana` · `hace_un_mes` → el servidor lo convierte a `occurred_on` |
| `report_status` (interno) | `visible` · `pending` (oculto por marcas, en revisión) · `hidden` (oculto por admin) · `deleted` (borrado lógico) |
| `report_source` | `citizen` Ciudadano · `press` Prensa (con URL de la fuente) |
| `takedown_reason` | `datos_incorrectos` Datos incorrectos · `ubicacion_afecta_vivienda` La ubicación afecta una vivienda · `soy_titular_comercio` Soy titular del comercio · `otro` Otro |

Reglas:
- Reportes ciudadanos: solo hechos de los **últimos 30 días** (configurable por admin).
- Cambios de catálogo requieren nueva migración y actualización de este documento.

## 7. Privacidad (resumen)

- Sin texto libre ni datos personales en reportes.
- Ubicación ajustada a grilla de ~50 m en el servidor; franja horaria en lugar de hora exacta.
- IP no almacenada: solo hash con pepper y rotación diaria; purga a los 7 días.
- Email opcional en solicitudes de baja: visible solo al admin, borrado a los 90 días de resuelta.
- La nota interna del admin (`admin_note`) nunca se expone públicamente.
- Sin cookies de seguimiento. Analítica sin cookies.
- Canal de **baja** y contacto del responsable.
- Marco de referencia: **Ley 25.326 de Protección de Datos Personales** (Argentina). Revisar con un profesional antes de un lanzamiento amplio.

## 8. Antiabuso y confianza (resumen)

- Cloudflare **Turnstile** en reportes, votos y bajas.
- Límites por huella anónima: **5 reportes/día** y **30 votos/día** (editables por el admin).
- Validación de geocerca, fechas y enums en el servidor.
- **Confirmar** aumenta el peso del reporte; **marcar** lo reduce y, al llegar al umbral (3 por defecto, y más marcas que confirmaciones), lo pasa a `pending`.
- **Moderación humana** posterior desde el panel admin.
- **Interruptor de emergencia:** el admin puede pausar reportes y/o votos al instante.

## 9. Seguridad del administrador (resumen)

- No existe registro público: el único admin se crea con un script local (`npm run admin:create`).
- Contraseña fuerte (hash bcrypt) + **MFA TOTP** obligatorio; bloqueo temporal tras intentos fallidos.
- Sesión en cookie `httpOnly` (`SameSite=Strict`), con vencimiento; la API valida sesión y MFA en cada ruta `/api/admin/*`.
- La API se conecta a la base con un **rol de permisos mínimos** (sin permiso de modificar ni borrar la auditoría).
- Auditoría de acciones escrita por la API en la misma transacción que el cambio.
- `/admin` con `noindex`, sin enlaces públicos, cargado de forma diferida.

## 10. Riesgos principales

| Riesgo | Mitigación |
|---|---|
| Mapa vacío al inicio | Datos de prensa cargados por el admin, lanzamiento en grupos concretos, "X reportes cerca" |
| Reportes falsos dirigidos | Turnstile, límites, votos, ocultamiento automático, moderación, sin texto libre |
| Sesgo de reporte | Aviso visible, cantidades y fechas a la vista, lenguaje neutro |
| Riesgo legal (datos personales, difamación) | Campos cerrados, ubicación generalizada, términos, baja, auditoría |
| Compromiso de la cuenta admin | MFA TOTP, sin registro público, bloqueo por intentos, sesiones httpOnly, auditoría, secretos fuera del repo |
| Límites de planes gratuitos (tiles, base de datos, pausa por inactividad) | Monitoreo, keepalive, alternativas documentadas (Protomaps) |
| Carga operativa de moderación | Cola priorizada, acciones masivas, umbrales ajustables |
| Poca recepción | Se acepta: el MVP existe para medirla |

## 11. Métricas de éxito del MVP

Medir 4–8 semanas desde el lanzamiento controlado:

- Visitantes únicos por semana.
- Reportes por semana (ciudadanos vs. sembrados).
- % que abre el formulario y % que lo completa.
- Confirmaciones por reporte y % marcado como falso.
- Retorno semanal.
- Operación: reportes moderados por semana, tiempo medio de resolución de bajas.

Umbral orientativo de "hay recepción": ~50 reportes ciudadanos y ~20 % de retorno semanal (ajustar a la realidad local).

## 12. Valor como portfolio

El repositorio debe mostrar: modelado geoespacial (PostGIS, GiST, consultas por fecha/bbox), seguridad (API propia, sesiones, MFA, permisos mínimos en la base, auditoría), privacidad por diseño, panel de administración real, UX móvil y accesibilidad, CI/CD gratuito, README con capturas, ADRs y un caso de estudio.

## 13. Referencias de datos

- SNIC (Dirección Nacional de Estadística Criminal) en datos.gob.ar: cifras por provincia y departamento; útiles como **contexto**, no como puntos geolocalizados.
- Pendiente: consultar al Ministerio de Seguridad de Chaco o a la Municipalidad de Resistencia si existen datos georreferenciados abiertos.

## 14. Glosario

- **Heatmap:** representación de la densidad de reportes.
- **Sembrar:** cargar reportes iniciales (prensa) para que el mapa no arranque vacío.
- **Snapping / grilla:** redondeo de coordenadas para no exponer el punto exacto.
- **API:** servicio backend propio (Hono) que valida y escribe en la base.
- **Rol de mínimos permisos:** usuario de base de datos con el que corre la API, sin permisos de más.
- **Turnstile:** captcha gratuito de Cloudflare.
- **MFA / TOTP / AAL2:** segundo factor con app autenticadora; nivel de aseguramiento 2 en la sesión.
- **ADR:** registro de decisión de arquitectura.
