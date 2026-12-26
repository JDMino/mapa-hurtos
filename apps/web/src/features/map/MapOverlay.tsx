import { CRIME_TYPE_LABELS, CRIME_TYPES } from '@mapa/shared'
import { CRIME_TYPE_COLORS } from './pointLayer.ts'
import { MAP_VIEW_MODE_LABELS, type MapViewMode } from './mapViewMode.ts'

type MapOverlayProps = {
  mode: MapViewMode
  onModeChange: (mode: MapViewMode) => void
}

const MODES: MapViewMode[] = ['calor', 'puntos', 'ambos']

export function MapOverlay({ mode, onModeChange }: MapOverlayProps) {
  return (
    <div className="pointer-events-none absolute left-0 right-14 top-0 z-10 flex flex-col gap-2 p-3 sm:right-0 sm:items-start">
      <div className="pointer-events-auto w-full max-w-md rounded-lg bg-white/95 p-3 shadow-md ring-1 ring-black/10 backdrop-blur dark:bg-slate-900/95 dark:text-slate-100 dark:ring-white/10">
        <p className="text-xs font-medium text-amber-800 dark:text-amber-300" role="status">
          Reportes ciudadanos no verificados. Las ubicaciones son aproximadas.
        </p>

        <div className="mt-3">
          <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">Vista</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Selector de vista del mapa">
            {MODES.map((option) => {
              const selected = mode === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onModeChange(option)}
                  className={
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ' +
                    (selected
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700')
                  }
                >
                  {MAP_VIEW_MODE_LABELS[option]}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-3">
          <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">Leyenda</p>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-200">
            {CRIME_TYPES.map((type) => (
              <li key={type} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: CRIME_TYPE_COLORS[type] }}
                />
                <span>{CRIME_TYPE_LABELS[type]}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
            Borde oscuro: reporte de prensa. Borde claro: reporte ciudadano.
          </p>
        </div>
      </div>
    </div>
  )
}
