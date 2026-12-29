import { useState, type FormEvent } from 'react'
import {
  TAKEDOWN_REASONS,
  TAKEDOWN_REASON_LABELS,
  takedownSchema,
  type TakedownReason,
} from '@mapa/shared'
import { TurnstileWidget } from '../reports/TurnstileWidget.tsx'
import {
  TakedownError,
  submitTakedown,
  takedownErrorMessage,
  type TakedownErrorCode,
} from './takedownApi.ts'

type TakedownSheetProps = {
  reportId?: string
  onClose: () => void
}

export function TakedownSheet({ reportId, onClose }: TakedownSheetProps) {
  const sitekey = import.meta.env.VITE_TURNSTILE_SITEKEY
  const [reason, setReason] = useState<TakedownReason | ''>('')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    const parsed = takedownSchema.safeParse({
      report_id: reportId,
      reason,
      contact_email: email.trim() ? email.trim() : undefined,
      turnstileToken: token,
    })
    if (!parsed.success) {
      setErrorMessage(takedownErrorMessage('invalid_body'))
      return
    }

    setSubmitting(true)
    try {
      await submitTakedown(parsed.data)
      setSent(true)
    } catch (err) {
      const code = err instanceof TakedownError ? err.code : 'internal_error'
      setErrorMessage(takedownErrorMessage(code as TakedownErrorCode))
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
        aria-labelledby="takedown-sheet-title"
        className="fixed inset-x-0 bottom-0 z-30 mx-auto max-h-[85svh] max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl ring-1 ring-black/10 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/10"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="takedown-sheet-title" className="text-base font-semibold">
              {sent ? 'Solicitud enviada' : 'Solicitar baja'}
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              {reportId
                ? 'Pedí que revisen este reporte.'
                : 'Pedí que revisen un reporte o contactá al responsable.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cerrar
          </button>
        </div>

        {sent ? (
          <div className="mt-4">
            <p className="text-sm text-slate-700 dark:text-slate-200">
              Gracias. Recibimos tu solicitud y el equipo la va a revisar.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              Volver al mapa
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-3">
            <div>
              <label
                htmlFor="takedown-reason"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Motivo
              </label>
              <select
                id="takedown-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value as TakedownReason | '')}
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">Elegí un motivo</option>
                {TAKEDOWN_REASONS.map((option) => (
                  <option key={option} value={option}>
                    {TAKEDOWN_REASON_LABELS[option]}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3">
              <label
                htmlFor="takedown-email"
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Email de contacto (opcional)
              </label>
              <input
                id="takedown-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="para responderte si hace falta"
                className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                Solo lo ve el administrador y se borra a los 90 días de resuelta la solicitud. No
                lo mostramos en el mapa ni lo compartimos.
              </p>
            </div>

            <div className="mt-4">
              <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Verificación antiabuso
              </p>
              {sitekey ? (
                <TurnstileWidget sitekey={sitekey} onToken={setToken} />
              ) : (
                <p className="text-xs text-red-700 dark:text-red-300">
                  Falta configurar la clave de Turnstile para poder enviar solicitudes.
                </p>
              )}
            </div>

            {errorMessage ? (
              <div
                className="mt-3 rounded-md bg-red-50 p-2.5 text-xs text-red-800 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-200 dark:ring-red-900"
                role="alert"
                aria-live="assertive"
              >
                {errorMessage}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !sitekey || !token}
              className="mt-4 w-full rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {submitting ? 'Enviando...' : 'Enviar solicitud'}
            </button>
          </form>
        )}
      </section>
    </>
  )
}
