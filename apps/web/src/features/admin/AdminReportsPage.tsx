import { lazy, Suspense, useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CRIME_TYPES,
  CRIME_TYPE_LABELS,
  PLACE_TYPE_LABELS,
  REPORT_SOURCES,
  REPORT_SOURCE_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  STOLEN_ITEM_LABELS,
  TIME_BAND_LABELS,
  type CrimeType,
  type ReportSource,
  type ReportStatus,
} from '@mapa/shared'
import {
  AdminApiError,
  updateAdminReportsStatus,
  type AdminReport,
  type AdminReportsQuery,
  type ModerationStatus,
} from './adminApi.ts'
import { useAdminReports } from './useAdminReports.ts'

const AdminReportsMap = lazy(() => import('./AdminReportsMap.tsx'))

const PAGE_SIZE = 20

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(`${isoDate}T00:00:00Z`))
}

type FiltersState = {
  status: ReportStatus | ''
  tipo: CrimeType | ''
  source: ReportSource | ''
  from: string
  to: string
  q: string
}

const EMPTY_FILTERS: FiltersState = {
  status: '',
  tipo: '',
  source: '',
  from: '',
  to: '',
  q: '',
}

function actionErrorMessage(error: unknown): string {
  if (error instanceof AdminApiError) {
    if (error.status === 401) return 'Tu sesión venció. Volvé a iniciar sesión.'
    if (error.status === 403) {
      return 'Necesitás completar la verificación en dos pasos para moderar reportes.'
    }
    if (error.status === 404) return 'Los reportes ya no existen. Actualizá la lista.'
    if (error.status === 400) {
      return 'La solicitud no es válida. Recargá la página e intentá de nuevo.'
    }
  }
  return 'No se pudieron actualizar los reportes. Revisá la conexión e intentá de nuevo.'
}

function successMessage(status: ModerationStatus, count: number): string {
  if (status === 'visible') {
    return count === 1
      ? 'Reporte aprobado: vuelve a mostrarse en el mapa.'
      : `Se aprobaron ${count} reportes: vuelven a mostrarse en el mapa.`
  }
  if (status === 'hidden') {
    return count === 1
      ? 'Reporte oculto: ya no se muestra en el mapa.'
      : `Se ocultaron ${count} reportes: ya no se muestran en el mapa.`
  }
  return count === 1
    ? 'Reporte eliminado (borrado lógico).'
    : `Se eliminaron ${count} reportes (borrado lógico).`
}

const STATUS_BADGE_CLASS: Record<ReportStatus, string> = {
  visible: 'bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-900',
  pending: 'bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950 dark:text-amber-100 dark:ring-amber-900',
  hidden: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700',
  deleted: 'bg-red-50 text-red-800 ring-red-200 dark:bg-red-950 dark:text-red-100 dark:ring-red-900',
}

function ReportRow({
  report,
  checked,
  onToggle,
}: {
  report: AdminReport
  checked: boolean
  onToggle: () => void
}) {
  return (
    <li className="rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Seleccionar reporte ${report.id}`}
          className="mt-1 h-4 w-4 shrink-0 accent-sky-700"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="font-mono text-xs text-slate-500 dark:text-slate-400"
              title={report.id}
            >
              {report.id.slice(0, 8)}…
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${STATUS_BADGE_CLASS[report.status]}`}
            >
              {REPORT_STATUS_LABELS[report.status]}
            </span>
            <span className="text-xs text-slate-600 dark:text-slate-300">
              {REPORT_SOURCE_LABELS[report.source]}
            </span>
          </div>
          <p className="mt-1 text-sm font-medium">
            {CRIME_TYPE_LABELS[report.crime_type]} ·{' '}
            {STOLEN_ITEM_LABELS[report.stolen_item]}
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            {formatDate(report.occurred_on)} · {TIME_BAND_LABELS[report.time_band]} ·{' '}
            {PLACE_TYPE_LABELS[report.place_type]}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
            {report.flags} {report.flags === 1 ? 'marca' : 'marcas'} · {report.confirmations}{' '}
            {report.confirmations === 1 ? 'confirmación' : 'confirmaciones'}
          </p>
          <Link
            to={`/admin/reportes/${report.id}`}
            className="mt-1.5 inline-block text-xs font-medium text-sky-700 underline hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
          >
            Editar reporte
          </Link>
        </div>
      </div>
    </li>
  )
}

export function AdminReportsPage() {
  const [draft, setDraft] = useState<FiltersState>(EMPTY_FILTERS)
  const [applied, setApplied] = useState<FiltersState>(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [filterError, setFilterError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [showMap, setShowMap] = useState(false)
  const [focusId, setFocusId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const query: AdminReportsQuery = {
    status: applied.status || undefined,
    tipo: applied.tipo || undefined,
    source: applied.source || undefined,
    from: applied.from || undefined,
    to: applied.to || undefined,
    q: applied.q.trim() || undefined,
    page,
    pageSize: PAGE_SIZE,
  }

  const { data, isPending, isError, refetch, isFetching } = useAdminReports(query)

  const mutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: ModerationStatus }) =>
      updateAdminReportsStatus(ids, status),
    onSuccess: async (result, variables) => {
      setMessage(successMessage(variables.status, result.updated))
      setActionError(null)
      setSelected(new Set())
      setFocusId(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      ])
    },
    onError: (error) => {
      setMessage(null)
      setActionError(actionErrorMessage(error))
    },
  })

  const reports = useMemo(() => data?.items ?? [], [data])
  const selectedIds = useMemo(
    () => reports.filter((report) => selected.has(report.id)).map((report) => report.id),
    [reports, selected],
  )
  const allSelected =
    reports.length > 0 && reports.every((report) => selected.has(report.id))
  const busy = mutation.isPending

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) {
      setFilterError('La fecha "desde" no puede ser posterior a la fecha "hasta".')
      return
    }
    setFilterError(null)
    setApplied(draft)
    setPage(1)
    setSelected(new Set())
    setShowMap(false)
    setFocusId(null)
    setMessage(null)
    setActionError(null)
  }

  function handleClear() {
    setDraft(EMPTY_FILTERS)
    setApplied(EMPTY_FILTERS)
    setPage(1)
    setFilterError(null)
    setSelected(new Set())
    setShowMap(false)
    setFocusId(null)
    setMessage(null)
    setActionError(null)
  }

  function goToPage(nextPage: number) {
    setPage(nextPage)
    setSelected(new Set())
    setShowMap(false)
    setFocusId(null)
  }

  function toggle(id: string) {
    const willSelect = !selected.has(id)
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
    if (showMap && willSelect) setFocusId(id)
  }

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set())
      setFocusId(null)
      return
    }
    const ids = reports.map((report) => report.id)
    setSelected(new Set(ids))
    if (showMap) setFocusId(ids[0] ?? null)
  }

  function openMap() {
    if (reports.length === 0) return
    setFocusId(selectedIds[0] ?? reports[0]?.id ?? null)
    setShowMap(true)
  }

  function selectFromMap(id: string) {
    setSelected((previous) => {
      if (previous.has(id)) return previous
      const next = new Set(previous)
      next.add(id)
      return next
    })
    setFocusId(id)
  }

  function runAction(ids: string[], status: ModerationStatus) {
    if (ids.length === 0 || busy) return
    if (status === 'deleted') {
      const label = ids.length === 1 ? 'este reporte' : `estos ${ids.length} reportes`
      if (!window.confirm(`¿Eliminar ${label}? Quedarán con borrado lógico.`)) return
    }
    setMessage(null)
    setActionError(null)
    mutation.mutate({ ids, status })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Reportes</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Listado completo con filtros por estado, tipo, fecha y fuente, búsqueda por ID y
            acciones en lote.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          {isFetching ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800"
        aria-label="Filtros de reportes"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            Estado
            <select
              value={draft.status}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  status: event.target.value as ReportStatus | '',
                }))
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Todos</option>
              {REPORT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {REPORT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            Tipo
            <select
              value={draft.tipo}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  tipo: event.target.value as CrimeType | '',
                }))
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Todos</option>
              {CRIME_TYPES.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {CRIME_TYPE_LABELS[tipo]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            Fuente
            <select
              value={draft.source}
              onChange={(event) =>
                setDraft((prev) => ({
                  ...prev,
                  source: event.target.value as ReportSource | '',
                }))
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Todas</option>
              {REPORT_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {REPORT_SOURCE_LABELS[source]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            ID del reporte
            <input
              type="search"
              value={draft.q}
              maxLength={36}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, q: event.target.value }))
              }
              placeholder="Completo o parcial"
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            Fecha del hecho desde
            <input
              type="date"
              value={draft.from}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, from: event.target.value }))
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
            Fecha del hecho hasta
            <input
              type="date"
              value={draft.to}
              onChange={(event) =>
                setDraft((prev) => ({ ...prev, to: event.target.value }))
              }
              className="rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </label>
        </div>

        {filterError ? (
          <p role="alert" className="mt-3 text-xs text-red-700 dark:text-red-300">
            {filterError}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            Filtrar
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-md bg-slate-100 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Limpiar filtros
          </button>
        </div>
      </form>

      {message ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-900"
        >
          {message}
        </p>
      ) : null}
      {actionError ? (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-100 dark:ring-red-900"
        >
          {actionError}
        </p>
      ) : null}

      {isPending ? (
        <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
          Cargando reportes…
        </p>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
        >
          <p>No se pudieron cargar los reportes.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="mt-3 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
          >
            {isFetching ? 'Reintentando…' : 'Reintentar'}
          </button>
        </div>
      ) : data && data.total === 0 ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
          No hay reportes con estos filtros.
        </p>
      ) : data && reports.length === 0 ? (
        <div className="rounded-xl bg-white p-6 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
          <p>Esta página quedó vacía.</p>
          <button
            type="button"
            onClick={() => goToPage(1)}
            className="mt-3 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            Ir a la página 1
          </button>
        </div>
      ) : data ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-4 w-4 accent-sky-700"
              />
              Seleccionar página ({reports.length})
            </label>
            {selected.size > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  {selected.size} {selected.size === 1 ? 'seleccionado' : 'seleccionados'}
                </span>
                <button
                  type="button"
                  onClick={openMap}
                  className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Ver en mapa
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction([...selected], 'visible')}
                  className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                >
                  Aprobar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction([...selected], 'hidden')}
                  className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Ocultar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runAction([...selected], 'deleted')}
                  className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900"
                >
                  Eliminar
                </button>
              </div>
            ) : null}
          </div>

          {showMap && reports.length > 0 ? (
            <section className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Mapa de los reportes de esta página
                  {selectedIds.length > 0
                    ? ` · ${selectedIds.length} ${selectedIds.length === 1 ? 'seleccionado' : 'seleccionados'}`
                    : ''}
                  . Tocá un punto para tildar el reporte.
                </p>
                <button
                  type="button"
                  onClick={() => setShowMap(false)}
                  className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  Ocultar mapa
                </button>
              </div>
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
                <AdminReportsMap
                  reports={reports}
                  selectedIds={selectedIds}
                  focusId={focusId}
                  onSelect={selectFromMap}
                  className="h-80 w-full"
                />
              </Suspense>
            </section>
          ) : null}

          <ul className="space-y-2">
            {reports.map((report) => (
              <ReportRow
                key={report.id}
                report={report}
                checked={selected.has(report.id)}
                onToggle={() => toggle(report.id)}
              />
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Página {data.page} de {Math.max(1, data.totalPages)} · {data.total}{' '}
              {data.total === 1 ? 'reporte' : 'reportes'}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={data.page <= 1 || isFetching}
                onClick={() => goToPage(data.page - 1)}
                className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={data.page >= data.totalPages || isFetching}
                onClick={() => goToPage(data.page + 1)}
                className="rounded-md bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
