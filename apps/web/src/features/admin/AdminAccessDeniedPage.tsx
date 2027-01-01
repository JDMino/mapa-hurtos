import { Link } from 'react-router-dom'
import { useNoIndex } from './useNoIndex.ts'

export function AdminAccessDeniedPage() {
  useNoIndex()

  return (
    <div className="flex min-h-svh items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="max-w-md rounded-xl bg-white p-6 text-slate-800 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Administración
        </p>
        <h1 className="mt-2 text-xl font-semibold">Acceso denegado</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          No tenés permiso para ver esta página. Si sos el administrador, iniciá sesión y completá
          la verificación MFA.
        </p>
        <Link
          to="/admin/login"
          className="mt-4 inline-block rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white dark:bg-slate-100 dark:text-slate-900"
        >
          Ir al acceso
        </Link>
      </div>
    </div>
  )
}
