import { CRIME_TYPES, TIME_BANDS, VIOLENCE_LEVELS, type ReportFilters } from '@mapa/shared'
import { DEFAULT_MAP_VIEW_MODE, type MapViewMode } from '../map/mapViewMode.ts'

export type ViewState = ReportFilters & { vista: MapViewMode }

export const DEFAULT_VIEW_STATE: ViewState = {
  dias: 30,
  tipos: [],
  vista: DEFAULT_MAP_VIEW_MODE,
}

const MAP_VIEW_MODES: readonly MapViewMode[] = ['calor', 'puntos', 'ambos']

function findOption<T extends string>(options: readonly T[], raw: string | null): T | undefined {
  return options.find((option) => option === raw)
}

function parseDias(raw: string | null): number {
  if (raw === null || !/^\d+$/.test(raw)) return DEFAULT_VIEW_STATE.dias
  const dias = Number(raw)
  return dias >= 1 && dias <= 365 ? dias : DEFAULT_VIEW_STATE.dias
}

/** Parsea la query string de la app a un estado de filtros + vista válido. */
export function parseViewState(search: string): ViewState {
  const params = new URLSearchParams(search)
  const rawTipos = (params.get('tipos') ?? '').split(',')
  const tipos = [
    ...new Set(
      rawTipos
        .map((raw) => findOption(CRIME_TYPES, raw))
        .filter((tipo): tipo is (typeof CRIME_TYPES)[number] => tipo !== undefined),
    ),
  ]
  const franja = findOption(TIME_BANDS, params.get('franja'))
  const violencia = findOption(VIOLENCE_LEVELS, params.get('violencia'))
  const vista = findOption(MAP_VIEW_MODES, params.get('vista')) ?? DEFAULT_VIEW_STATE.vista

  return {
    dias: parseDias(params.get('dias')),
    tipos,
    ...(franja ? { franja } : {}),
    ...(violencia ? { violencia } : {}),
    vista,
  }
}

/** Serializa el estado a params de URL en orden canónico. */
export function buildViewStateParams(state: ViewState): URLSearchParams {
  const params = new URLSearchParams()
  params.set('dias', String(state.dias))

  if (state.tipos.length > 0) {
    const tipos = [...new Set(state.tipos)]
      .filter((tipo): tipo is (typeof CRIME_TYPES)[number] => CRIME_TYPES.includes(tipo))
      .sort((a, b) => CRIME_TYPES.indexOf(a) - CRIME_TYPES.indexOf(b))
    if (tipos.length > 0) params.set('tipos', tipos.join(','))
  }
  if (state.franja) params.set('franja', state.franja)
  if (state.violencia) params.set('violencia', state.violencia)
  params.set('vista', state.vista)

  return params
}

export function buildViewStateSearch(state: ViewState): string {
  return `?${buildViewStateParams(state).toString().replaceAll('%2C', ',')}`
}

/** Extrae solo los filtros que consume `GET /api/reports`. */
export function toReportFilters(state: ViewState): ReportFilters {
  return {
    dias: state.dias,
    tipos: state.tipos,
    ...(state.franja ? { franja: state.franja } : {}),
    ...(state.violencia ? { violencia: state.violencia } : {}),
  }
}
