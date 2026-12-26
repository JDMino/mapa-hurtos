import { useEffect, useRef } from 'react'
import { Map as MapLibreMap, NavigationControl, ScaleControl, setWorkerUrl } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { FeatureCollection, Polygon } from 'geojson'
import { GRAN_RESISTENCIA_BBOX, GRAN_RESISTENCIA_CENTER } from '@mapa/shared'
import type { PublicReport } from '../reports/reportsApi.ts'
import { ensureReportsHeatLayer } from './reportsHeatLayer.ts'
import 'maplibre-gl/dist/maplibre-gl.css'

type MapViewProps = {
  className?: string
  reports?: PublicReport[]
  onLoad?: (map: MapLibreMap) => void
}

// Vite preempaqueta maplibre-gl en dev y la URL relativa del worker deja de existir.
setWorkerUrl(maplibreWorkerUrl)

// Margen adicional sobre la geocerca para permitir pan sin salir del ǭrea de cobertura (~1 km).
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

export default function MapView({ className, reports = [], onLoad }: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const onLoadRef = useRef(onLoad)
  const reportsRef = useRef(reports)

  useEffect(() => {
    onLoadRef.current = onLoad
  }, [onLoad])

  useEffect(() => {
    reportsRef.current = reports
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    ensureReportsHeatLayer(map, reports)
  }, [reports])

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
      ensureReportsHeatLayer(map, reportsRef.current)
      onLoadRef.current?.(map)
    })

    return () => {
      mapRef.current = null
      map.remove()
    }
  }, [])

  if (!import.meta.env.VITE_MAPTILER_KEY) {
    return (
      <div className={`grid place-items-center p-6 ${className ?? ''}`} role="alert">
        <p className="text-center text-sm">
          El mapa no estǭ disponible: falta configurar la clave de MapTiler.
        </p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={className ?? 'h-full w-full'}
      role="region"
      aria-label="Mapa de reportes de Gran Resistencia"
    />
  )
}
