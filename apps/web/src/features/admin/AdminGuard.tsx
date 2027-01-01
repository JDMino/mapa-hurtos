import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AdminApiError } from './adminApi.ts'
import { useAdminMe } from './useAdminMe.ts'
import { useNoIndex } from './useNoIndex.ts'

export function AdminGuard() {
  useNoIndex()
  const { data, error, isLoading } = useAdminMe()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-slate-50 text-slate-700 dark:bg-slate-950 dark:text-slate-200">
        <p role="status" aria-live="polite">
          Verificando acceso…
        </p>
      </div>
    )
  }

  if (error instanceof AdminApiError && error.status === 401) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (error) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <div className="max-w-md rounded-lg bg-white p-6 text-slate-800 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800">
          <h1 className="text-lg font-semibold">No se pudo verificar la sesión</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Revisá tu conexión e intentá de nuevo.
          </p>
          <a
            href="/admin/login"
            className="mt-4 inline-block rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white dark:bg-slate-100 dark:text-slate-900"
          >
            Ir al acceso
          </a>
        </div>
      </div>
    )
  }

  if (!data) return null

  if (!data.mfa_passed) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname, mfa: true }} />
  }

  return <Outlet />
}
