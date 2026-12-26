export type MapViewMode = 'calor' | 'puntos' | 'ambos'

export const DEFAULT_MAP_VIEW_MODE: MapViewMode = 'ambos'

export const MAP_VIEW_MODE_LABELS: Record<MapViewMode, string> = {
  calor: 'Calor',
  puntos: 'Puntos',
  ambos: 'Ambos',
}
