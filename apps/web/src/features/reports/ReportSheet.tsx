import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  CRIME_TYPES,
  CRIME_TYPE_LABELS,
  DENOUNCED_STATUSES,
  DENOUNCED_STATUS_LABELS,
  MODUS,
  MODUS_LABELS,
  OCCURRED_WHEN_OPTIONS,
  OCCURRED_WHEN_LABELS,
  OFFENDERS_COUNTS,
  OFFENDERS_COUNT_LABELS,
  PLACE_TYPES,
  PLACE_TYPE_LABELS,
  STOLEN_ITEMS,
  STOLEN_ITEM_LABELS,
  TIME_BANDS,
  TIME_BAND_LABELS,
  VIOLENCE_LEVELS,
  VIOLENCE_LEVEL_LABELS,
  createReportSchema,
  snapPoint,
  type CreateReportInput,
  type LngLat,
} from '@mapa/shared'
import {
  CreateReportError,
  createReport,
  reportErrorMessage,
  type CreateReportErrorCode,
} from './createReportApi.ts'
import { findNearDuplicates } from './duplicates.ts'
import { fetchReports } from './reportsApi.ts'
import { TurnstileWidget } from './TurnstileWidget.tsx'

function labelFor<T extends string>(labels: Record<T, string>, value: string): string {
  return Object.prototype.hasOwnProperty.call(labels, value) ? labels[value as T] : value
}

type FieldKey = keyof Omit<CreateReportInput, 'turnstileToken' | 'lat' | 'lng'>

type FieldDescriptor = {
  key: FieldKey
  label: string
  options: readonly string[]
  labels: Record<string, string>
}

const FIELDS: FieldDescriptor[] = [
  { key: 'crime_type', label: 'Tipo de delito', options: CRIME_TYPES, labels: CRIME_TYPE_LABELS },
  { key: 'stolen_item', label: 'Qué llevaron', options: STOLEN_ITEMS, labels: STOLEN_ITEM_LABELS },
  { key: 'modus', label: 'Modalidad', options: MODUS, labels: MODUS_LABELS },
  { key: 'place_type', label: 'Lugar', options: PLACE_TYPES, labels: PLACE_TYPE_LABELS },
  {
    key: 'offenders',
    label: 'Cantidad de personas',
    options: OFFENDERS_COUNTS,
    labels: OFFENDERS_COUNT_LABELS,
  },
  { key: 'violence', label: 'Violencia', options: VIOLENCE_LEVELS, labels: VIOLENCE_LEVEL_LABELS },
  {
    key: 'occurred_when',
    label: 'Cuándo ocurrió',
    options: OCCURRED_WHEN_OPTIONS,
    labels: OCCURRED_WHEN_LABELS,
  },
  { key: 'time_band', label: 'Franja horaria', options: TIME_BANDS, labels: TIME_BAND_LABELS },
  {
    key: 'denounced',
    label: '¿Se denunció?',
    options: DENOUNCED_STATUSES,
    labels: DENOUNCED_STATUS_LABELS,
  },
]

function ChoiceField({
  id,
  label,
  options,
  labels,
  value,
  onChange,
}: {
  id: string
  label: string
  options: readonly string[]
  labels: Record<string, string>
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      >
        <option value="">Elegí una opción</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option] ?? option}
          </option>
        ))}
      </select>
    </div>
  )
}

type ReportSheetProps = {
  point: LngLat
  onClose: () => void
  onCreated: () => void
}

export function ReportSheet({ point, onClose, onCreated }: ReportSheetProps) {
  const sitekey = import.meta.env.VITE_TURNSTILE_SITEKEY
  const [form, setForm] = useState<Partial<Record<FieldKey, string>>>({})
  const [token, setToken] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorState, setErrorState] = useState<{
    code: CreateReportErrorCode
    message: string
  } | null>(null)
  const [created, setCreated] = useState(false)

  const recentQuery = useQuery({
    queryKey: ['reports', { dias: 1, tipos: [] }],
    queryFn: ({ signal }) => fetchReports({ dias: 1, tipos: [] }, signal),
    staleTime: 60_000,
  })
  const duplicates = findNearDuplicates(recentQuery.data?.items ?? [], point, form.crime_type ?? '')
  const snapped = snapPoint(point)
  const complete = FIELDS.every((field) => Boolean(form[field.key])) && Boolean(token) && Boolean(sitekey)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorState(null)
    const parsed = createReportSchema.safeParse({ ...form, lat: point.lat, lng: point.lng, turnstileToken: token })
    if (!parsed.success) {
      setErrorState({ code: 'invalid_body', message: reportErrorMessage('invalid_body') })
      return
    }

    setSubmitting(true)
    try {
      await createReport(parsed.data)
      setCreated(true)
    } catch (err) {
      const code = err instanceof CreateReportError ? err.code : 'internal_error'
      setErrorState({ code, message: reportErrorMessage(code) })
      if (code === 'captcha_failed' || code === 'rate_limited') {
        window.turnstile?.reset()
        setToken(null)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-20 bg-slate-950/40" aria-hidden="true" />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-sheet-title"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-h-[85svh] max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl ring-1 ring-black/10 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/10"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="report-sheet-title" className="text-base font-semibold">
              {created ? 'Reporte enviado' : 'Nuevo reporte'}
            </h2>
            <p className="mt-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              Reporte ciudadano no verificado · sin datos personales
            </p>
          </div>
          <button
            type="button"
            onClick={created ? onCreated : onClose}
            aria-label="Cerrar"
            className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cerrar
          </button>
        </div>

        {created ? (
          <div className="mt-4">
            <p className="text-sm text-slate-700 dark:text-slate-200">
              Gracias. Tu reporte se ajustó a la cuadra y aparecerá en el mapa en breve.
            </p>
            <button
              type="button"
              onClick={onCreated}
              className="mt-4 w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Volver al mapa
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3">
            <p className="rounded-md bg-slate-100 px-2.5 py-2 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Ubicación elegida: {snapped.lat.toFixed(4)}, {snapped.lng.toFixed(4)}. Se ajusta a la
              cuadra (~50 m) para proteger domicilios. Solo opciones predefinidas, sin texto libre.
            </p>

            {duplicates.length > 0 ? (
              <div
                className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                role="status"
              >
                <p className="font-semibold">Ya hay reportes parecidos muy cerca</p>
                <p className="mt-0.5">
                  En las últimas 24 h se registraron reportes del mismo tipo a menos de ~100 m. En
                  vez de crear uno nuevo, conviene confirmar uno de los existentes en el mapa.
                </p>
                <ul className="mt-1.5 list-disc pl-4">
                  {duplicates.slice(0, 3).map(({ report, distanceMeters: meters }) => (
                    <li key={report.id}>
                      {labelFor(CRIME_TYPE_LABELS, report.crime_type)} · {report.occurred_on} ·{' '}
                      {labelFor(TIME_BAND_LABELS, report.time_band)} · a {Math.round(meters)} m
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Volver al mapa para confirmar
                </button>
              </div>
            ) : null}

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FIELDS.map((field) => (
                <ChoiceField
                  key={field.key}
                  id={`report-${field.key}`}
                  label={field.label}
                  options={field.options}
                  labels={field.labels}
                  value={form[field.key] ?? ''}
                  onChange={(value) =>
                    setForm((prev) => ({ ...prev, [field.key]: value || undefined }))
                  }
                />
              ))}
            </div>

            <div className="mt-4">
              <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Verificación antiabuso
              </p>
              {sitekey ? (
                <TurnstileWidget sitekey={sitekey} onToken={setToken} />
              ) : (
                <p className="text-xs text-red-700 dark:text-red-300">
                  Falta configurar la clave de Turnstile para poder enviar reportes.
                </p>
              )}
            </div>

            {errorState ? (
              <div
                className="mt-3 rounded-md bg-red-50 p-2.5 text-xs text-red-800 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900"
                role="alert"
                aria-live="assertive"
              >
                <p>{errorState.message}</p>
                {errorState.code === 'outside_geofence' ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-1.5 font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Elegir otra ubicación
                  </button>
                ) : null}
              </div>
            ) : null}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!complete || submitting}
                className="flex-1 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
              >
                {submitting ? 'Enviando...' : 'Enviar reporte'}
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  )
}
