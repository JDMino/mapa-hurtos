import {
  CRIME_TYPES,
  CRIME_TYPE_LABELS,
  TIME_BANDS,
  TIME_BAND_LABELS,
  VIOLENCE_LEVELS,
  VIOLENCE_LEVEL_LABELS,
  type TimeBand,
  type ViolenceLevel,
} from '@mapa/shared'
import { MAP_VIEW_MODE_LABELS, type MapViewMode } from '../map/mapViewMode.ts'
import { DEFAULT_VIEW_STATE, type ViewState } from './urlFilters.ts'

type FilterPanelProps = {
  viewState: ViewState
  onChange: (patch: Partial<ViewState>) => void
}

const PERIODS = [
  { dias: 1, label: '24 h' },
  { dias: 7, label: 'Semana' },
  { dias: 30, label: 'Mes' },
  { dias: 365, label: 'Año' },
] as const

const VIEW_MODES: readonly MapViewMode[] = ['calor', 'puntos', 'ambos']

const BUTTON_BASE =
  'rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
const BUTTON_ON =
  'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
const BUTTON_OFF =
  'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'

function buttonClass(selected: boolean): string {
  return `${BUTTON_BASE} ${selected ? BUTTON_ON : BUTTON_OFF}`
}

export function FilterPanel({ viewState, onChange }: FilterPanelProps) {
  const { dias, tipos, franja, violencia, vista } = viewState
  const hasCustomPeriod = !PERIODS.some((period) => period.dias === dias)

  const toggleTipo = (tipo: (typeof CRIME_TYPES)[number]) => {
    const next = tipos.includes(tipo)
      ? tipos.filter((item) => item !== tipo)
      : [...tipos, tipo]
    onChange({ tipos: next })
  }

  const setFranja = (value: TimeBand | undefined) => {
    onChange({ franja: franja === value && value !== undefined ? undefined : value })
  }

  const setViolencia = (value: ViolenceLevel | undefined) => {
    onChange({ violencia: violencia === value && value !== undefined ? undefined : value })
  }

  return (
    <div className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Filtros</p>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_VIEW_STATE)}
          className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:text-white"
        >
          Restablecer
        </button>
      </div>

      <fieldset className="mt-2">
        <legend className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
          Período
        </legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Período de los reportes">
          {PERIODS.map((period) => (
            <button
              key={period.dias}
              type="button"
              aria-pressed={dias === period.dias}
              onClick={() => onChange({ dias: period.dias })}
              className={buttonClass(dias === period.dias)}
            >
              {period.label}
            </button>
          ))}
        </div>
        {hasCustomPeriod ? (
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
            Últimos {dias} días (desde una URL compartida)
          </p>
        ) : null}
      </fieldset>

      <fieldset className="mt-3">
        <legend className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
          Tipo de delito
        </legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo de delito">
          {CRIME_TYPES.map((tipo) => {
            const selected = tipos.includes(tipo)
            return (
              <button
                key={tipo}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleTipo(tipo)}
                className={buttonClass(selected)}
              >
                {CRIME_TYPE_LABELS[tipo]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="mt-3">
        <legend className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
          Franja horaria
        </legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Franja horaria">
          <button
            type="button"
            aria-pressed={franja === undefined}
            onClick={() => setFranja(undefined)}
            className={buttonClass(franja === undefined)}
          >
            Todas
          </button>
          {TIME_BANDS.map((band) => (
            <button
              key={band}
              type="button"
              aria-pressed={franja === band}
              onClick={() => setFranja(band)}
              className={buttonClass(franja === band)}
            >
              {TIME_BAND_LABELS[band]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-3">
        <legend className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
          Modalidad
        </legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Modalidad (violencia)">
          <button
            type="button"
            aria-pressed={violencia === undefined}
            onClick={() => setViolencia(undefined)}
            className={buttonClass(violencia === undefined)}
          >
            Todas
          </button>
          {VIOLENCE_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={violencia === level}
              onClick={() => setViolencia(level)}
              className={buttonClass(violencia === level)}
            >
              {VIOLENCE_LEVEL_LABELS[level]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-3">
        <legend className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
          Vista
        </legend>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Selector de vista del mapa">
          {VIEW_MODES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={vista === option}
              onClick={() => onChange({ vista: option })}
              className={buttonClass(vista === option)}
            >
              {MAP_VIEW_MODE_LABELS[option]}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
