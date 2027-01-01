import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AdminApiError, adminLogin, adminMfaVerify } from './adminApi.ts'
import { useAdminMe } from './useAdminMe.ts'
import { useNoIndex } from './useNoIndex.ts'

type LocationState = { from?: string; mfa?: boolean } | null

function loginErrorMessage(error: unknown): string {
  if (!(error instanceof AdminApiError)) return 'No se pudo iniciar sesión. Probá de nuevo.'
  if (error.code === 'invalid_credentials') return 'Email o contraseña incorrectos.'
  if (error.code === 'too_many_attempts') {
    return 'Demasiados intentos. Esperá unos minutos y volvé a intentar.'
  }
  if (error.code === 'invalid_body' || error.code === 'invalid_json') {
    return 'Completá el email y la contraseña.'
  }
  return 'No se pudo iniciar sesión. Probá de nuevo.'
}

function mfaErrorMessage(error: unknown): string {
  if (!(error instanceof AdminApiError)) return 'No se pudo verificar el código. Probá de nuevo.'
  if (error.code === 'invalid_totp') return 'El código no es válido. Revisá la app autenticadora.'
  if (error.code === 'too_many_attempts') {
    return 'Demasiados intentos. Esperá unos minutos y volvé a intentar.'
  }
  if (error.code === 'mfa_not_enrolled') {
    return 'El MFA todavía no está activado. Activá el MFA antes de ingresar el código.'
  }
  if (error.code === 'mfa_unavailable') {
    return 'No se pudo validar el MFA con la clave actual. Re-enrolá el MFA con "npm run admin:mfa-recover -- --reset" y escaneá el QR nuevo.'
  }
  return 'No se pudo verificar el código. Probá de nuevo.'
}

export function AdminLoginPage() {
  useNoIndex()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const { data: me, isLoading } = useAdminMe()

  const state = (location.state as LocationState) ?? null
  const from = state?.from && state.from.startsWith('/admin') ? state.from : '/admin'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials')
  const [mfaEnabled, setMfaEnabled] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  if (!isLoading && me?.mfa_passed) {
    return <Navigate to={from} replace />
  }

  // Sesión parcial válida (login hecho, falta MFA): mostrar paso de código.
  const needsMfa = step === 'mfa' || (me && !me.mfa_passed)

  async function handleLogin(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      const result = await adminLogin({ email, password })
      setMfaEnabled(result.mfa_enabled)
      setStep('mfa')
      setPassword('')
      await queryClient.invalidateQueries({ queryKey: ['admin', 'me'] })
      if (!result.mfa_enabled) {
        setMessage(
          'Tu cuenta todavía no tiene MFA activado. Completá la activación desde la terminal (F8.4) y después ingresá el código acá.',
        )
      }
    } catch (error) {
      setMessage(loginErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleVerify(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      await adminMfaVerify(code)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'me'] })
      void navigate(from, { replace: true })
    } catch (error) {
      setMessage(mfaErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:ring-slate-800">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
          Acceso restringido
        </p>
        <h1 className="mt-2 text-2xl font-semibold">Panel de administración</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Solo para el administrador del proyecto. Esta página no es pública.
        </p>

        {!needsMfa ? (
          <form className="mt-6 space-y-4" onSubmit={(e) => void handleLogin(e)}>
            <label className="block text-sm font-medium">
              Email
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-slate-800"
              />
            </label>
            <label className="block text-sm font-medium">
              Contraseña
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-slate-800"
              />
            </label>
            {message ? (
              <p className="text-sm text-red-700 dark:text-red-300" role="alert">
                {message}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {busy ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={(e) => void handleVerify(e)}>
            <p className="text-sm text-slate-700 dark:text-slate-200">
              {mfaEnabled === false
                ? 'Ingresá un código de tu app autenticadora para confirmar la activación del MFA.'
                : 'Ingresá el código de 6 dígitos de tu app autenticadora.'}
            </p>
            <label className="block text-sm font-medium">
              Código MFA
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm tracking-[0.3em] text-slate-900 shadow-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:ring-slate-800"
                placeholder="000000"
              />
            </label>
            {message ? (
              <p className="text-sm text-red-700 dark:text-red-300" role="alert">
                {message}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {busy ? 'Verificando…' : 'Verificar código'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('credentials')
                setCode('')
                setMessage(null)
              }}
              className="w-full rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Volver
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
