export const CRIME_TYPES = [
  'robo_persona',
  'arrebato_motochorro',
  'vehiculo',
  'domicilio',
  'comercio',
  'otro',
] as const

export const STOLEN_ITEMS = [
  'celular',
  'dinero_billetera',
  'moto',
  'bicicleta',
  'mochila_bolso',
  'autopartes',
  'otro',
] as const

export const MODUS = [
  'arrebato_moto',
  'a_pie',
  'forzaron_acceso',
  'descuido',
  'entro_comercio',
  'otro',
] as const

export const PLACE_TYPES = [
  'via_publica',
  'vehiculo_estacionado',
  'domicilio',
  'comercio',
  'transporte_publico',
  'plaza_parque',
] as const

export const OFFENDERS_COUNTS = ['1', '2', '3_o_mas', 'no_sabe'] as const

export const VIOLENCE_LEVELS = ['sin_violencia', 'con_violencia', 'con_arma'] as const

export const TIME_BANDS = ['manana', 'tarde', 'noche'] as const

export const DENOUNCED_STATUSES = ['si', 'no', 'en_tramite'] as const

export const OCCURRED_WHEN_OPTIONS = [
  'hoy',
  'ayer',
  'hace_3_dias',
  'hace_una_semana',
  'hace_un_mes',
] as const

export const REPORT_STATUSES = ['visible', 'pending', 'hidden', 'deleted'] as const

export const REPORT_SOURCES = ['citizen', 'press'] as const

export const VOTE_KINDS = ['confirm', 'flag'] as const

export const TAKEDOWN_REASONS = [
  'datos_incorrectos',
  'ubicacion_afecta_vivienda',
  'soy_titular_comercio',
  'otro',
] as const

export const TAKEDOWN_STATUSES = ['open', 'accepted', 'rejected'] as const

export type CrimeType = (typeof CRIME_TYPES)[number]
export type StolenItem = (typeof STOLEN_ITEMS)[number]
export type Modus = (typeof MODUS)[number]
export type PlaceType = (typeof PLACE_TYPES)[number]
export type OffendersCount = (typeof OFFENDERS_COUNTS)[number]
export type ViolenceLevel = (typeof VIOLENCE_LEVELS)[number]
export type TimeBand = (typeof TIME_BANDS)[number]
export type DenouncedStatus = (typeof DENOUNCED_STATUSES)[number]
export type OccurredWhen = (typeof OCCURRED_WHEN_OPTIONS)[number]
export type ReportStatus = (typeof REPORT_STATUSES)[number]
export type ReportSource = (typeof REPORT_SOURCES)[number]
export type VoteKind = (typeof VOTE_KINDS)[number]
export type TakedownReason = (typeof TAKEDOWN_REASONS)[number]
export type TakedownStatus = (typeof TAKEDOWN_STATUSES)[number]

export const CRIME_TYPE_LABELS: Record<CrimeType, string> = {
  robo_persona: 'Robo a persona',
  arrebato_motochorro: 'Arrebato / motochorro',
  vehiculo: 'Moto / vehículo',
  domicilio: 'Domicilio',
  comercio: 'Comercio',
  otro: 'Otro',
}

export const STOLEN_ITEM_LABELS: Record<StolenItem, string> = {
  celular: 'Celular',
  dinero_billetera: 'Dinero / billetera',
  moto: 'Moto',
  bicicleta: 'Bicicleta',
  mochila_bolso: 'Mochila / bolso',
  autopartes: 'Autopartes',
  otro: 'Otro',
}

export const MODUS_LABELS: Record<Modus, string> = {
  arrebato_moto: 'Arrebato desde moto',
  a_pie: 'A pie',
  forzaron_acceso: 'Forzaron puerta o ventana',
  descuido: 'Descuido',
  entro_comercio: 'Entró al comercio',
  otro: 'Otro',
}

export const PLACE_TYPE_LABELS: Record<PlaceType, string> = {
  via_publica: 'Vía pública',
  vehiculo_estacionado: 'Vehículo estacionado',
  domicilio: 'Domicilio',
  comercio: 'Comercio',
  transporte_publico: 'Transporte público',
  plaza_parque: 'Plaza o parque',
}

export const OFFENDERS_COUNT_LABELS: Record<OffendersCount, string> = {
  '1': '1 persona',
  '2': '2 personas',
  '3_o_mas': '3 o más',
  no_sabe: 'No sé',
}

export const VIOLENCE_LEVEL_LABELS: Record<ViolenceLevel, string> = {
  sin_violencia: 'Sin violencia',
  con_violencia: 'Con violencia',
  con_arma: 'Con arma',
}

export const TIME_BAND_LABELS: Record<TimeBand, string> = {
  manana: 'Mañana (6–12)',
  tarde: 'Tarde (12–20)',
  noche: 'Noche (20–6)',
}

export const DENOUNCED_STATUS_LABELS: Record<DenouncedStatus, string> = {
  si: 'Sí',
  no: 'No',
  en_tramite: 'En trámite',
}

export const OCCURRED_WHEN_LABELS: Record<OccurredWhen, string> = {
  hoy: 'Hoy',
  ayer: 'Ayer',
  hace_3_dias: 'Hace 3 días',
  hace_una_semana: 'Hace una semana',
  hace_un_mes: 'Hace un mes',
}

export const REPORT_SOURCE_LABELS: Record<ReportSource, string> = {
  citizen: 'Ciudadano',
  press: 'Prensa',
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  visible: 'Visible',
  pending: 'Pendiente',
  hidden: 'Oculto',
  deleted: 'Eliminado',
}

export const TAKEDOWN_REASON_LABELS: Record<TakedownReason, string> = {
  datos_incorrectos: 'Datos incorrectos',
  ubicacion_afecta_vivienda: 'La ubicación afecta una vivienda',
  soy_titular_comercio: 'Soy titular del comercio',
  otro: 'Otro',
}
