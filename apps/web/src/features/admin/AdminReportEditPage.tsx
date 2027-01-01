import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CRIME_TYPES,
  CRIME_TYPE_LABELS,
  DENOUNCED_STATUSES,
  DENOUNCED_STATUS_LABELS,
  MODUS,
  MODUS_LABELS,
  OFFENDERS_COUNTS,
  OFFENDERS_COUNT_LABELS,
  PLACE_TYPES,
  PLACE_TYPE_LABELS,
  REPORT_SOURCE_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  STOLEN_ITEMS,
  STOLEN_ITEM_LABELS,
  TIME_BANDS,
  TIME_BAND_LABELS,
  VIOLENCE_LEVELS,
  VIOLENCE_LEVEL_LABELS,
  isWithinGeofence,
  snapPoint,
  type CrimeType,
  type DenouncedStatus,
  type Modus,
  type OffendersCount,
  type PlaceType,
  type ReportStatus,
  type StolenItem,
  type TimeBand,
  type ViolenceLevel,
} from '@mapa/shared'
import { todayAr } from '../reports/duplicates.ts'
import {
  AdminApiError,
  getAdminReport,
  normalizeAdminNote,
  updateAdminReport,
  type AdminReport,
  type AdminReportUpdateInput,
} from './adminApi.ts'

const AdminReportEditMap = lazy(() => import('./AdminReportEditMap.tsx'))

const fieldClass =
  'rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
const labelClass =
  'flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200'

function editErrorMessage(error: unknown): string {
  if (error instanceof AdminApiError) {
    if (error.status === 401) return 'Tu sesión venció. Volvé a iniciar sesión.'
    if (error.status === 403) {
      return 'Necesitás completar la verificación en dos pasos para editar reportes.'
    }
    if (error.status === 404) return 'El reporte ya no existe. Volvé al listado.'
    if (error.status === 422 && error.code === 'invalid_date') {
      return 'La fecha del hecho no puede ser futura.'
    }
    if (error.status === 422 && error.code === 'outside_geofence') {
      return 'La ubicación quedaría fuera de Gran Resistencia. Elegí un punto dentro de la zona.'
    }
    if (error.status === 400) {
      return 'Los datos no son válidos. Revisá los campos e intentá de nuevo.'
    }
  }
  return 'No se pudo guardar el reporte. Revisá la conexión e intentá de nuevo.'
}

type EditFormState = {
  crime_type: CrimeType
  stolen_item: StolenItem
  modus: Modus
  place_type: PlaceType
  offenders: OffendersCount
  violence: ViolenceLevel
  occurred_on: string
  time_band: TimeBand
  denounced: DenouncedStatus
  status: ReportStatus
  admin_note: string
  lat: number
  lng: number
}

function toFormState(report: AdminReport): EditFormState {
  return {
    crime_type: report.crime_type,
    stolen_item: report.stolen_item,
    modus: report.modus,
    place_type: report.place_type,
    offenders: report.offenders,
    violence: report.violence,
    occurred_on: report.occurred_on,
    time_band: report.time_band,
    denounced: report.denounced,
    status: report.status,
    admin_note: report.admin_note ?? '',
    lat: report.lat,
    lng: report.lng,
  }
}

function toPayload(form: EditFormState): AdminReportUpdateInput {
  return {
    crime_type: form.crime_type,
    stolen_item: form.stolen_item,
    modus: form.modus,
    place_type: form.place_type,
    offenders: form.offenders,
    violence: form.violence,
    occurred_on: form.occurred_on,
    time_band: form.time_band,
    denounced: form.denounced,
    status: form.status,
    admin_note: normalizeAdminNote(form.admin_note),
    lat: form.lat,
    lng: form.lng,
  }
}

function AdminReportEditForm({ report }: { report: AdminReport }) {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<EditFormState>(() => toFormState(report))
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const today = todayAr()

  const mutation = useMutation({
    mutationFn: (input: AdminReportUpdateInput) => updateAdminReport(report.id, input),
    onSuccess: async (updated) => {
      setForm(toFormState(updated))
      setError(null)
      setMessage('Reporte actualizado. Los cambios quedaron registrados en la auditoría.')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      ])
    },
    onError: (err) => {
      setMessage(null)
      setError(editErrorMessage(err))
    },
  })

  function updateForm<K extends keyof EditFormState>(key: K, value: EditFormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  function handlePick(point: { lat: number; lng: number }) {
    setMessage(null)
    if (!isWithinGeofence(point)) {
      setError('Ese punto está fuera de Gran Resistencia. Elegí una ubicación dentro de la zona.')
      return
    }
    const snapped = snapPoint(point)
    setError(null)
    setForm((previous) => ({ ...previous, lat: snapped.lat, lng: snapped.lng }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mutation.isPending) return
    if (form.occurred_on > today) {
      setMessage(null)
      setError('La fecha del hecho no puede ser futura.')
      return
    }
    if (!isWithinGeofence({ lat: form.lat, lng: form.lng })) {
      setMessage(null)
      setError('La ubicación está fuera de Gran Resistencia. Elegí un punto dentro de la zona.')
      return
    }
    setMessage(null)
    setError(null)
    mutation.mutate(toPayload(form))
  }

  const busy = mutation.isPending

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Editar reporte</h1>
          <p className="mt-1 break-all font-mono text-xs text-slate-500 dark:text-slate-400">
            ID: {report.id}
          </p>
        </div>
        <Link
          to="/admin/reportes"
          className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          Volver al listado
        </Link>
      </div>

      <dl className="grid gap-x-4 gap-y-1 rounded-xl bg-white p-3 text-xs text-slate-700 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800">
        <div>
          <dt className="inline text-slate-500 dark:text-slate-400">Fuente: </dt>
          <dd className="inline">{REPORT_SOURCE_LABELS[report.source]}</dd>
        </div>
        <div>
          <dt className="inline text-slate-500 dark:text-slate-400">Confirmaciones: </dt>
          <dd className="inline">{report.confirmations}</dd>
        </div>
        <div>
          <dt className="inline text-slate-500 dark:text-slate-400">Marcas: </dt>
          <dd className="inline">{report.flags}</dd>
        </div>
        {report.source_url ? (
          <div className="sm:col-span-2">
            <dt className="inline text-slate-500 dark:text-slate-400">Fuente original: </dt>
            <dd className="inline break-all">
              <a
                href={report.source_url}
                target="_blank"
                rel="noreferrer noopener"
                className="text-sky-700 underline hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
              >
                {report.source_url}
              </a>
            </dd>
          </div>
        ) : null}
      </dl>

      {message ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-900"
        >
          {message}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-100 dark:ring-red-900"
        >
          {error}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" aria-label="Edición del reporte">
        <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <h2 className="text-sm font-semibold">Campos del reporte</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className={labelClass}>
              Tipo de delito
              <select
                value={form.crime_type}
                onChange={(event) =>
                  updateForm('crime_type', event.target.value as CrimeType)
                }
                className={fieldClass}
              >
                {CRIME_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {CRIME_TYPE_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Objeto robado
              <select
                value={form.stolen_item}
                onChange={(event) =>
                  updateForm('stolen_item', event.target.value as StolenItem)
                }
                className={fieldClass}
              >
                {STOLEN_ITEMS.map((value) => (
                  <option key={value} value={value}>
                    {STOLEN_ITEM_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Modo
              <select
                value={form.modus}
                onChange={(event) => updateForm('modus', event.target.value as Modus)}
                className={fieldClass}
              >
                {MODUS.map((value) => (
                  <option key={value} value={value}>
                    {MODUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Lugar
              <select
                value={form.place_type}
                onChange={(event) =>
                  updateForm('place_type', event.target.value as PlaceType)
                }
                className={fieldClass}
              >
                {PLACE_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {PLACE_TYPE_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Personas
              <select
                value={form.offenders}
                onChange={(event) =>
                  updateForm('offenders', event.target.value as OffendersCount)
                }
                className={fieldClass}
              >
                {OFFENDERS_COUNTS.map((value) => (
                  <option key={value} value={value}>
                    {OFFENDERS_COUNT_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Violencia
              <select
                value={form.violence}
                onChange={(event) =>
                  updateForm('violence', event.target.value as ViolenceLevel)
                }
                className={fieldClass}
              >
                {VIOLENCE_LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {VIOLENCE_LEVEL_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Franja horaria
              <select
                value={form.time_band}
                onChange={(event) =>
                  updateForm('time_band', event.target.value as TimeBand)
                }
                className={fieldClass}
              >
                {TIME_BANDS.map((value) => (
                  <option key={value} value={value}>
                    {TIME_BAND_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Fecha del hecho
              <input
                type="date"
                value={form.occurred_on}
                max={today}
                onChange={(event) => updateForm('occurred_on', event.target.value)}
                className={fieldClass}
              />
            </label>

            <label className={labelClass}>
              Denuncia
              <select
                value={form.denounced}
                onChange={(event) =>
                  updateForm('denounced', event.target.value as DenouncedStatus)
                }
                className={fieldClass}
              >
                {DENOUNCED_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {DENOUNCED_STATUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Estado
              <select
                value={form.status}
                onChange={(event) =>
                  updateForm('status', event.target.value as ReportStatus)
                }
                className={fieldClass}
              >
                {REPORT_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {REPORT_STATUS_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className={`${labelClass} mt-3`}>
            Nota interna
            <textarea
              value={form.admin_note}
              maxLength={500}
              rows={3}
              onChange={(event) => updateForm('admin_note', event.target.value)}
              className={fieldClass}
            />
            <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
              Solo la ve el administrador; nunca se muestra en el mapa público. Máximo 500
              caracteres.
            </span>
          </label>
        </section>

        <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <h2 className="text-sm font-semibold">Ubicación</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            Hacé clic en el mapa para mover el punto. La ubicación se ajusta automáticamente a
            una grilla de ~50 m para no exponer direcciones exactas.
          </p>
          <p className="mt-2 text-xs text-slate-700 dark:text-slate-200">
            Punto actual: {form.lat.toFixed(4)}, {form.lng.toFixed(4)}
          </p>
          <div className="mt-3 overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-slate-800">
            <Suspense
              fallback={
                <p
                  role="status"
                  className="grid h-80 w-full place-items-center text-sm text-slate-600 dark:text-slate-300"
                >
                  Cargando mapa…
                </p>
              }
            >
              <AdminReportEditMap
                point={{ lat: form.lat, lng: form.lng }}
                onPick={handlePick}
                className="h-80 w-full"
              />
            </Suspense>
          </div>
        </section>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            {busy ? 'Guardando…' : 'Guardar cambios'}
          </button>
          <Link
            to="/admin/reportes"
            className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}

export function AdminReportEditPage() {
  const { id } = useParams<{ id: string }>()
  const reportId = id ?? ''
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'reports', 'detail', reportId],
    queryFn: ({ signal }) => getAdminReport(reportId, signal),
    enabled: Boolean(reportId),
    retry: false,
  })

  if (!reportId) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
      >
        <p>El reporte no existe.</p>
        <Link
          to="/admin/reportes"
          className="mt-3 inline-block rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
        >
          Volver al listado
        </Link>
      </div>
    )
  }

  if (isPending) {
    return (
      <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
        Cargando reporte…
      </p>
    )
  }

  if (isError) {
    const notFound = error instanceof AdminApiError && error.status === 404
    return (
      <div
        role="alert"
        className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
      >
        <p>
          {notFound
            ? 'El reporte no existe o fue borrado definitivamente.'
            : 'No se pudo cargar el reporte.'}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {!notFound ? (
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {isFetching ? 'Reintentando…' : 'Reintentar'}
            </button>
          ) : null}
          <Link
            to="/admin/reportes"
            className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Volver al listado
          </Link>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <p role="alert" className="text-sm text-slate-600 dark:text-slate-300">
        No se pudo cargar el reporte.
      </p>
    )
  }

  return <AdminReportEditForm key={data.id} report={data} />
}
