import { useEffect, useRef } from 'react'

export type TurnstileInstance = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
      theme: 'light' | 'dark' | 'auto'
    },
  ) => string
  remove: (widgetId: string) => void
  reset: () => void
}

declare global {
  interface Window {
    turnstile?: TurnstileInstance
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise: Promise<void> | null = null

export function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Sin navegador'))
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_URL}"]`)
      const script = existing ?? document.createElement('script')
      script.src = SCRIPT_URL
      script.async = true
      script.defer = true
      script.addEventListener('load', () => resolve(), { once: true })
      script.addEventListener(
        'error',
        () => {
          scriptPromise = null
          reject(new Error('No se pudo cargar Turnstile'))
        },
        { once: true },
      )
      if (!existing) document.head.appendChild(script)
    })
  }
  return scriptPromise
}

type TurnstileWidgetProps = {
  sitekey: string
  onToken: (token: string | null) => void
}

export function TurnstileWidget({ sitekey, onToken }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onTokenRef = useRef(onToken)

  useEffect(() => {
    onTokenRef.current = onToken
  }, [onToken])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let cancelled = false
    let widgetId: string | undefined

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !window.turnstile) return
        widgetId = window.turnstile.render(container, {
          sitekey,
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
          theme: 'auto',
        })
      })
      .catch(() => {
        if (!cancelled) onTokenRef.current(null)
      })

    return () => {
      cancelled = true
      if (widgetId) window.turnstile?.remove(widgetId)
    }
  }, [sitekey])

  return <div ref={containerRef} className="min-h-[65px]" />
}
