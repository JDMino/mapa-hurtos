import { useEffect, useRef, useState } from 'react'
import { CRIME_TYPE_LABELS, CRIME_TYPES } from '@mapa/shared'
import { FilterPanel } from '../filters/FilterPanel.tsx'
import { buildViewStateSearch, type ViewState } from '../filters/urlFilters.ts'
import { CRIME_TYPE_COLORS } from './pointLayer.ts'

type MapOverlayProps = {
  viewState: ViewState
  onViewStateChange: (patch: Partial<ViewState>) => void
  onReportButtonClick: () => void
  onTakedownClick: () => void
  reportingEnabled?: boolean
  settingsLoading?: boolean
  isPicking?: boolean
  reportCount?: number
  isLoading?: boolean
  isError?: boolean
  bannerText?: string | null
}

const DESKTOP_QUERY = '(min-width: 1024px)'

function getDefaultPanelOpen(): boolean {
  if (typeof window === 'undefined') return true
  return window.matchMedia(DESKTOP_QUERY).matches
}

export function MapOverlay({
  viewState,
  onViewStateChange,
  onReportButtonClick,
  onTakedownClick,
  reportingEnabled = false,
  settingsLoading = false,
  isPicking = false,
  reportCount,
  isLoading = false,
  isError = false,
  bannerText,
}: MapOverlayProps) {
  const [panelOpen, setPanelOpen] = useState(getDefaultPanelOpen)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const userToggledRef = useRef(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mediaQuery = window.matchMedia(DESKTOP_QUERY)
    const handleChange = (event: MediaQueryListEvent) => {
      if (!userToggledRef.current) setPanelOpen(event.matches)
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const handleToggle = () => {
    userToggledRef.current = true
    setPanelOpen((open) => !open)
  }

  const handleCopyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}${buildViewStateSearch(viewState)}${window.location.hash}`
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard no disponible')
      await navigator.clipboard.writeText(url)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current)
    copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 3000)
  }

  const paused = !settingsLoading && !reportingEnabled

  const statusMessage = isLoading
    ? 'Cargando reportes...'
    : isError
      ? 'No se pudieron cargar los reportes. Probá de nuevo en un momento.'
      : reportCount === 0
        ? 'No hay reportes para mostrar.'
        : typeof reportCount === 'number'
          ? `${reportCount} reporte${reportCount === 1 ? '' : 's'}`
          : null

  return (
    <div className="pointer-events-none absolute left-0 right-14 top-0 z-10 flex flex-col gap-2 p-3 sm:right-0 sm:items-start">
      <div className="pointer-events-auto max-h-[calc(100svh-1.5rem)] w-full max-w-sm overflow-y-auto rounded-lg bg-white/95 p-2.5 shadow-md ring-1 ring-black/10 backdrop-blur dark:bg-slate-900/95 dark:text-slate-100 dark:ring-white/10 sm:p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p
              className="text-[11px] font-medium text-amber-800 dark:text-amber-300 sm:text-xs"
              role="status"
            >
              Reportes ciudadanos no verificados. Las ubicaciones son aproximadas.
            </p>
            {bannerText ? (
              <p className="mt-1 text-[11px] text-sky-800 dark:text-sky-300 sm:text-xs">
                {bannerText}
              </p>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-1">
            <button
              type="button"
              onClick={onReportButtonClick}
              disabled={(!reportingEnabled || settingsLoading) && !isPicking}
              title={
                paused
                  ? 'Los reportes están pausados'
                  : settingsLoading
                    ? 'Cargando configuración...'
                    : undefined
              }
              className="rounded-md bg-slate-900 px-2 py-1 text-[11px] font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {isPicking ? 'Cancelar' : 'Reportar'}
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              title="Copiar enlace de esta vista"
              className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Copiar enlace
            </button>
            <button
              type="button"
              onClick={onTakedownClick}
              className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              Solicitar baja
            </button>
            <button
              type="button"
              aria-expanded={panelOpen}
              aria-controls="map-overlay-controls"
              onClick={handleToggle}
              className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-800 transition-colors hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              {panelOpen ? 'Ocultar' : 'Filtros'}
            </button>
          </div>
        </div>

        {copyStatus !== 'idle' ? (
          <p
            className={
              'mt-2 text-[11px] ' +
              (copyStatus === 'error'
                ? 'text-red-700 dark:text-red-300'
                : 'text-slate-600 dark:text-slate-300')
            }
            role="status"
            aria-live="polite"
          >
            {copyStatus === 'copied'
              ? 'Enlace copiado. Podés compartir esta vista.'
              : 'No se pudo copiar. Copiá la URL de la barra del navegador.'}
          </p>
        ) : null}

        {paused ? (
          <p className="mt-2 text-xs text-red-700 dark:text-red-300" role="status">
            Los reportes están pausados en este momento.
          </p>
        ) : null}

        {statusMessage ? (
          <p
            className={
              'mt-2 text-xs ' +
              (isError
                ? 'text-red-700 dark:text-red-300'
                : 'text-slate-600 dark:text-slate-300')
            }
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
          >
            {statusMessage}
          </p>
        ) : null}

        {panelOpen && (
          <div id="map-overlay-controls">
            <FilterPanel viewState={viewState} onChange={onViewStateChange} />

            <div className="mt-3 border-t border-slate-200 pt-2 dark:border-slate-700">
              <p className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Leyenda
              </p>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-200">
                {CRIME_TYPES.map((type) => (
                  <li key={type} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: CRIME_TYPE_COLORS[type] }}
                    />
                    <span>{CRIME_TYPE_LABELS[type]}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
                Borde oscuro: reporte de prensa. Borde claro: reporte ciudadano.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
