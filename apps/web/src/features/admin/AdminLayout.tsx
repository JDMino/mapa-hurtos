import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { adminLogout } from './adminApi.ts'
import { useAdminMe } from './useAdminMe.ts'

function linkClass(active: boolean): string {
  const base = 'rounded-md px-3 py-2 text-sm font-medium transition-colors'
  return active
    ? `${base} bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900`
    : `${base} text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800`
}

export function AdminLayout() {
  const { data: me } = useAdminMe()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function handleLogout() {
    try {
      await adminLogout()
    } finally {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'me'] })
      void navigate('/admin/login', { replace: true })
    }
  }

  return (
    <div className="min-h-svh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Administración
            </p>
            <p className="text-sm font-medium">Mapa de Hurtos</p>
          </div>
          <nav aria-label="Administración" className="flex flex-wrap items-center gap-2">
            <NavLink to="/admin" end className={({ isActive }) => linkClass(isActive)}>
              Inicio
            </NavLink>
            <NavLink to="/admin/moderacion" className={({ isActive }) => linkClass(isActive)}>
              Moderación
            </NavLink>
            <NavLink to="/admin/reportes" className={({ isActive }) => linkClass(isActive)}>
              Reportes
            </NavLink>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cerrar sesión
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {me ? (
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Sesión: {me.email}</p>
        ) : null}
        <Outlet />
      </main>
    </div>
  )
}
