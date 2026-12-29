import { useEffect, useRef, useState } from 'react'
import {
  Map as MapLibreMap,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type MapMouseEvent,
} from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { FeatureCollection, Polygon } from 'geojson'
import { GRAN_RESISTENCIA_BBOX, GRAN_RESISTENCIA_CENTER, isWithinGeofence, type LngLat } from '@mapa/shared'
import type { PublicReport } from '../reports/reportsApi.ts'
import { readLocalVote } from '../votes/voteApi.ts'
import { attachVoteActions, type VoteActionsHandle } from '../votes/popupVoteActions.ts'
import { REPORTS_POINTS_LAYER_ID } from './pointLayer.ts'
import { formatReportPopupHtml, popupFieldsFromProperties } from './popupContent.ts'
import { applyReportsLayerVisibility, ensureReportsLayers } from './reportsLayers.ts'
import { DEFAULT_MAP_VIEW_MODE, type MapViewMode } from './mapViewMode.ts'
import 'maplibre-gl/dist/maplibre-gl.css'

type MapViewProps = {
  className?: string
  reports?: PublicReport[]
  mode?: MapViewMode
  picking?: boolean
  votingEnabled?: boolean
  onPickLocation?: (point: LngLat) => void
  onCancelPick?: () => void
  onVoted?: () => void
  onTakedownRequest?: (reportId: string) => void
  onLoad?: (map: MapLibreMap) => void
}

// Vite preempaqueta maplibre-gl en dev y la URL relativa del worker deja de existir.
setWorkerUrl(maplibreWorkerUrl)

// Margen adicional sobre la geocerca para permitir pan sin salir del area de cobertura (~1 km).
const BOUNDS_MARGIN = 0.01

const { minLng, minLat, maxLng, maxLat } = GRAN_RESISTENCIA_BBOX

const geofenceData: FeatureCollection<Polygon> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [minLng, minLat],
            [maxLng, minLat],
            [maxLng, maxLat],
            [minLng, maxLat],
            [minLng, minLat],
          ],
        ],
      },
    },
  ],
}

export default function MapView({
  className,
  reports = [],
  mode = DEFAULT_MAP_VIEW_MODE,
  picking = false,
  votingEnabled = false,
  onPickLocation,
  onCancelPick,
  onVoted,
  onTakedownRequest,
  onLoad,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const popupRef = useRef<Popup | null>(null)
  const voteActionsRef = useRef<VoteActionsHandle | null>(null)
  const onLoadRef = useRef(onLoad)
  const onPickRef = useRef(onPickLocation)
  const onVotedRef = useRef(onVoted)
  const onTakedownRef = useRef(onTakedownRequest)
  const pickingRef = useRef(picking)
  const votingEnabledRef = useRef(votingEnabled)
  const reportsRef = useRef(reports)
  const modeRef = useRef(mode)
  const [locateError, setLocateError] = useState<string | null>(null)
  const [isLocating, setIsLocating] = useState(false)
  const [pickError, setPickError] = useState<string | null>(null)

  useEffect(() => {
    onLoadRef.current = onLoad
  }, [onLoad])

  useEffect(() => {
    onPickRef.current = onPickLocation
  }, [onPickLocation])

  useEffect(() => {
    onVotedRef.current = onVoted
  }, [onVoted])

  useEffect(() => {
    onTakedownRef.current = onTakedownRequest
  }, [onTakedownRequest])

  useEffect(() => {
    votingEnabledRef.current = votingEnabled
  }, [votingEnabled])

  useEffect(() => {
    pickingRef.current = picking
    const map = mapRef.current
    if (!map) return
    if (!picking) {
      map.getCanvas().style.cursor = ''
      return
    }

    voteActionsRef.current?.dispose()
    voteActionsRef.current = null
    popupRef.current?.remove()
    popupRef.current = null
    map.getCanvas().style.cursor = 'crosshair'
    const handleClick = (event: MapMouseEvent) => {
      const point = { lng: event.lngLat.lng, lat: event.lngLat.lat }
      if (!isWithinGeofence(point)) {
        setPickError('Elegí un punto dentro de Gran Resistencia.')
        return
      }
      setPickError(null)
      onPickRef.current?.(point)
    }
    map.on('click', handleClick)
    return () => {
      map.off('click', handleClick)
      map.getCanvas().style.cursor = ''
    }
  }, [picking])

  useEffect(() => {
    reportsRef.current = reports
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    ensureReportsLayers(map, reports)
    applyReportsLayerVisibility(map, modeRef.current)
  }, [reports])

  useEffect(() => {
    modeRef.current = mode
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    applyReportsLayerVisibility(map, mode)
  }, [mode])

  useEffect(() => {
    const container = containerRef.current
    const key = import.meta.env.VITE_MAPTILER_KEY
    if (!container || !key) return

    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const styleId = prefersDark ? 'dataviz-v4-dark' : 'dataviz-v4'

    const map = new MapLibreMap({
      container,
      style: `https://api.maptiler.com/maps/${styleId}/style.json?key=${encodeURIComponent(key)}`,
      center: [GRAN_RESISTENCIA_CENTER.lng, GRAN_RESISTENCIA_CENTER.lat],
      zoom: 12,
      minZoom: 10,
      maxPitch: 0,
      dragRotate: false,
      fadeDuration: reducedMotion ? 0 : 300,
      attributionControl: { compact: false },
      maxBounds: [
        [minLng - BOUNDS_MARGIN, minLat - BOUNDS_MARGIN],
        [maxLng + BOUNDS_MARGIN, maxLat + BOUNDS_MARGIN],
      ],
    })

    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left')

    map.on('load', () => {
      mapRef.current = map
      map.addSource('geofence', { type: 'geojson', data: geofenceData })
      map.addLayer({
        id: 'geofence-outline',
        type: 'line',
        source: 'geofence',
        paint: {
          'line-color': prefersDark ? '#fca5a5' : '#b91c1c',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      })
      ensureReportsLayers(map, reportsRef.current)
      applyReportsLayerVisibility(map, modeRef.current)

      map.on('mouseenter', REPORTS_POINTS_LAYER_ID, () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', REPORTS_POINTS_LAYER_ID, () => {
        map.getCanvas().style.cursor = ''
      })
      map.on('click', REPORTS_POINTS_LAYER_ID, (event) => {
        if (pickingRef.current) return
        const feature = event.features?.[0]
        if (!feature || feature.geometry.type !== 'Point') return

        const properties = (feature.properties ?? {}) as Record<string, unknown>
        const reportId = String(properties.id ?? '')
        const coordinates = feature.geometry.coordinates.slice() as [number, number]
        const html = formatReportPopupHtml(popupFieldsFromProperties(properties), {
          votingEnabled: votingEnabledRef.current,
          localVote: reportId ? readLocalVote(reportId) : null,
        })

        voteActionsRef.current?.dispose()
        voteActionsRef.current = null
        popupRef.current?.remove()
        const popup = new Popup({ closeButton: true, maxWidth: '320px' })
          .setLngLat(coordinates)
          .setHTML(html)
          .addTo(map)
        popupRef.current = popup
        const takedownButton = popup
          .getElement()
          .querySelector<HTMLButtonElement>('[data-takedown-action]')
        const handleTakedown = () => {
          if (reportId) onTakedownRef.current?.(reportId)
          popup.remove()
        }
        if (takedownButton) takedownButton.addEventListener('click', handleTakedown)
        popup.on('close', () => {
          takedownButton?.removeEventListener('click', handleTakedown)
          voteActionsRef.current?.dispose()
          voteActionsRef.current = null
        })
        if (reportId && votingEnabledRef.current) {
          voteActionsRef.current = attachVoteActions({
            root: popup.getElement(),
            reportId,
            sitekey: import.meta.env.VITE_TURNSTILE_SITEKEY,
            onVoted: () => onVotedRef.current?.(),
          })
        }
      })

      onLoadRef.current?.(map)
    })

    return () => {
      voteActionsRef.current?.dispose()
      voteActionsRef.current = null
      popupRef.current?.remove()
      popupRef.current = null
      mapRef.current = null
      map.remove()
    }
  }, [])

  const handleLocate = () => {
    setLocateError(null)
    const map = mapRef.current
    if (!map) return

    if (!('geolocation' in navigator)) {
      setLocateError('Tu navegador no permite usar la ubicación.')
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false)
        map.easeTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: Math.max(map.getZoom(), 15),
          duration: 700,
        })
      },
      () => {
        setIsLocating(false)
        setLocateError('No se pudo obtener tu ubicación.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  if (!import.meta.env.VITE_MAPTILER_KEY) {
    return (
      <div className={`grid place-items-center p-6 ${className ?? ''}`} role="alert">
        <p className="text-center text-sm">
          El mapa no esta disponible: falta configurar la clave de MapTiler.
        </p>
      </div>
    )
  }

  return (
    <div className={`relative ${className ?? 'h-full w-full'}`}>
      <div
        ref={containerRef}
        className="h-full w-full"
        role="region"
        aria-label="Mapa de reportes de Gran Resistencia"
      />
      {picking ? (
        <div className="absolute bottom-4 left-1/2 z-20 w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg bg-white p-3 shadow-lg ring-1 ring-black/10 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/15">
          <p className="text-xs font-semibold">Elegí la ubicación del hecho</p>
          <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            Tocá el mapa. La ubicación se ajustará a la cuadra (~50 m) antes de guardarse.
          </p>
          {pickError ? (
            <p className="mt-1 text-[11px] text-red-700 dark:text-red-300" role="alert">
              {pickError}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setPickError(null)
              onCancelPick?.()
            }}
            className="mt-2 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-800 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
        </div>
      ) : null}
      <div className="pointer-events-none absolute right-3 top-24 z-10 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={handleLocate}
          disabled={isLocating}
          aria-label="Ir a mi ubicación"
          title="Mi ubicación"
          className="pointer-events-auto grid h-[29px] w-[29px] place-items-center rounded bg-white text-slate-800 shadow ring-1 ring-black/10 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-70 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/20 dark:hover:bg-slate-800"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
        </button>
        {locateError ? (
          <p
            role="status"
            className="pointer-events-auto max-w-48 rounded bg-white/95 px-2 py-1 text-[11px] text-red-700 shadow ring-1 ring-black/10 dark:bg-slate-900/95 dark:text-red-300 dark:ring-white/10"
          >
            {locateError}
          </p>
        ) : null}
      </div>
    </div>
  )
}
