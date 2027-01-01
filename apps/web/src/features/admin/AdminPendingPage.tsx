import { lazy, Suspense, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CRIME_TYPE_LABELS,
  DENOUNCED_STATUS_LABELS,
  MODUS_LABELS,
  OFFENDERS_COUNT_LABELS,
  PLACE_TYPE_LABELS,
  REPORT_SOURCE_LABELS,
  STOLEN_ITEM_LABELS,
  TIME_BAND_LABELS,
  VIOLENCE_LEVEL_LABELS,
} from '@mapa/shared'
import {
  AdminApiError,
  updateAdminReportsStatus,
  type AdminReport,
  type ModerationStatus,
} from './adminApi.ts'
import { useAdminPendingReports } from './useAdminPendingReports.ts'

const AdminReportsMap = lazy(() => import('./AdminReportsMap.tsx'))

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
})

function formatDate(isoDate: string): string {
  return dateFormatter.format(new Date(`${isoDate}T00:00:00Z`))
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

function ReportCard({
  report,
  checked,
  onToggle,
  onFocus,
  isActive,
  busy,
  onAction,
}: {
  report: AdminReport
  checked: boolean
  onToggle: () => void
  onFocus: () => void
  isActive: boolean
  busy: boolean
  onAction: (status: ModerationStatus) => void
}) {
  const title = CRIME_TYPE_LABELS[report.crime_type]
  const actionButton =
    'rounded-md px-2.5 py-1.5 text-xs font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60'

  return (
    <li
      className={`rounded-xl bg-white p-4 shadow-sm ring-1 dark:bg-slate-900 ${
        isActive ? 'ring-sky-600 dark:ring-sky-500' : 'ring-slate-200 dark:ring-slate-800'
      }`}
    >
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          aria-label={`Seleccionar reporte de ${title} del ${formatDate(report.occurred_on)}`}
          className="mt-1 h-4 w-4 shrink-0 accent-sky-700"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">{title}</h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {formatDate(report.occurred_on)} · {TIME_BAND_LABELS[report.time_band]} ·{' '}
                {REPORT_SOURCE_LABELS[report.source]}
              </p>
            </div>
            <button
              type="button"
              onClick={onFocus}
              className={`${actionButton} bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`}
            >
              Ver en mapa
            </button>
          </div>

          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-200">
            <div>
              <dt className="inline text-slate-500 dark:text-slate-400">Objeto: </dt>
              <dd className="inline">{STOLEN_ITEM_LABELS[report.stolen_item]}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500 dark:text-slate-400">Modo: </dt>
              <dd className="inline">{MODUS_LABELS[report.modus]}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500 dark:text-slate-400">Lugar: </dt>
              <dd className="inline">{PLACE_TYPE_LABELS[report.place_type]}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500 dark:text-slate-400">Violencia: </dt>
              <dd className="inline">{VIOLENCE_LEVEL_LABELS[report.violence]}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500 dark:text-slate-400">Personas: </dt>
              <dd className="inline">{OFFENDERS_COUNT_LABELS[report.offenders]}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500 dark:text-slate-400">Denuncia: </dt>
              <dd className="inline">{DENOUNCED_STATUS_LABELS[report.denounced]}</dd>
            </div>
          </dl>

          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-medium text-slate-800 dark:text-slate-100">
              {report.flags} {report.flags === 1 ? 'marca' : 'marcas'}
            </span>{' '}
            · {report.confirmations} {report.confirmations === 1 ? 'confirmación' : 'confirmaciones'}
          </p>

          {report.admin_note ? (
            <p className="mt-2 rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Nota interna: {report.admin_note}
            </p>
          ) : null}

          {report.source_url ? (
            <a
              href={report.source_url}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-block text-xs font-medium text-sky-700 underline hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
            >
              Ver fuente
            </a>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction('visible')}
              className={`${actionButton} bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500`}
            >
              Aprobar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction('hidden')}
              className={`${actionButton} bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`}
            >
              Ocultar
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction('deleted')}
              className={`${actionButton} bg-red-50 text-red-800 hover:bg-red-100 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-900`}
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}

export function AdminPendingPage() {
  const { data, isPending, isError, refetch, isFetching } = useAdminPendingReports()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [activeId, setActiveId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: ModerationStatus }) =>
      updateAdminReportsStatus(ids, status),
    onSuccess: async (result, variables) => {
      setMessage(successMessage(variables.status, result.updated))
      setActionError(null)
      setSelected(new Set())
      setActiveId(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'reports', 'pending'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] }),
      ])
    },
    onError: (error) => {
      setMessage(null)
      setActionError(actionErrorMessage(error))
    },
  })

  const reports = data?.items ?? []
  const allSelected = reports.length > 0 && reports.every((report) => selected.has(report.id))
  const busy = mutation.isPending

  function toggle(id: string) {
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(reports.map((report) => report.id)))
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

  if (isPending) {
    return (
      <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
        Cargando cola de moderación…
      </p>
    )
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
      >
        <p>No se pudo cargar la cola de moderación.</p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-3 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
        >
          {isFetching ? 'Reintentando…' : 'Reintentar'}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Cola de moderación</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Reportes ocultados automáticamente por marcas. Aprobá para que vuelvan al mapa, ocultá
            o eliminá.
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

      {reports.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-sm text-slate-600 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
          No hay reportes pendientes de moderación.
        </p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
              <Suspense
                fallback={
                  <p
                    role="status"
                    className="grid h-80 w-full place-items-center text-sm text-slate-600 dark:text-slate-300 lg:h-[30rem]"
                  >
                    Cargando mapa…
                  </p>
                }
              >
                <AdminReportsMap
                  reports={reports}
                  selectedIds={activeId ? [activeId] : []}
                  focusId={activeId}
                  onSelect={(id) => setActiveId(id)}
                  className="h-80 w-full lg:h-[30rem]"
                />
              </Suspense>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    className="h-4 w-4 accent-sky-700"
                  />
                  Seleccionar todos ({reports.length})
                </label>
                {selected.size > 0 ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      {selected.size} {selected.size === 1 ? 'seleccionado' : 'seleccionados'}
                    </span>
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

              <ul className="space-y-3">
                {reports.map((report) => (
                  <ReportCard
                    key={report.id}
                    report={report}
                    checked={selected.has(report.id)}
                    onToggle={() => toggle(report.id)}
                    onFocus={() => setActiveId(report.id)}
                    isActive={activeId === report.id}
                    busy={busy}
                    onAction={(status) => runAction([report.id], status)}
                  />
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
