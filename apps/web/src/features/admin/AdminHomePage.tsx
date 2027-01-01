import { CRIME_TYPE_LABELS, REPORT_SOURCE_LABELS } from '@mapa/shared'
import { useAdminStats } from './useAdminStats.ts'

const numberFormat = new Intl.NumberFormat('es-AR')

type StatCardProps = {
  label: string
  value: number
  hint?: string
}

function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{numberFormat.format(value)}</p>
      {hint ? (
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>
      ) : null}
    </div>
  )
}

type BreakdownRow = {
  key: string
  label: string
  count: number
}

function Breakdown({ title, rows }: { title: string; rows: BreakdownRow[] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  const max = rows.reduce((highest, row) => Math.max(highest, row.count), 0)

  return (
    <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h2 className="text-sm font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2">
        {rows.map((row) => {
          const percent = total > 0 ? Math.round((row.count / total) * 100) : 0
          const width = max > 0 ? Math.round((row.count / max) * 100) : 0
          return (
            <li key={row.key} className="text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-700 dark:text-slate-200">{row.label}</span>
                <span className="tabular-nums text-slate-600 dark:text-slate-300">
                  {numberFormat.format(row.count)}
                  <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                    ({percent}%)
                  </span>
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <div
                  className="h-full rounded-full bg-sky-700 dark:bg-sky-500"
                  style={{ width: `${width}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function AdminHomePage() {
  const { data, isPending, isError, refetch, isFetching } = useAdminStats()

  if (isPending) {
    return (
      <p role="status" className="text-sm text-slate-600 dark:text-slate-300">
        Cargando métricas…
      </p>
    )
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="rounded-xl bg-white p-4 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-800"
      >
        <p>No se pudieron cargar las métricas del panel.</p>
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Resumen</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Estado actual del mapa, la moderación y las solicitudes de baja.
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

      <section aria-label="Métricas principales" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Reportes totales" value={data.total_reports} />
        <StatCard label="Últimas 24 h" value={data.reports_last_24h} hint="Reportes creados" />
        <StatCard label="Pendientes" value={data.pending_reports} hint="Para moderar" />
        <StatCard label="Marcados" value={data.flagged_reports} hint="Con al menos una marca" />
        <StatCard label="Bajas abiertas" value={data.open_takedowns} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Breakdown
          title="Reportes por tipo"
          rows={data.by_type.map((row) => ({
            key: row.crime_type,
            label: CRIME_TYPE_LABELS[row.crime_type],
            count: row.count,
          }))}
        />
        <Breakdown
          title="Reportes por fuente"
          rows={data.by_source.map((row) => ({
            key: row.source,
            label: REPORT_SOURCE_LABELS[row.source],
            count: row.count,
          }))}
        />
      </div>
    </div>
  )
}
