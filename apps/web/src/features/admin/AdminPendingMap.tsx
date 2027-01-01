import { useEffect, useRef } from 'react'
import {
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type CircleLayerSpecification,
  type GeoJSONSource,
  type ExpressionSpecification,
} from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { FeatureCollection, Point } from 'geojson'
import { CRIME_TYPE_COLORS } from '../map/pointLayer.ts'
import type { AdminReport } from './adminApi.ts'
import { GRAN_RESISTENCIA_BBOX, GRAN_RESISTENCIA_CENTER } from '@mapa/shared'
import 'maplibre-gl/dist/maplibre-gl.css'

setWorkerUrl(maplibreWorkerUrl)

const SOURCE_ID = 'admin-pending-reports'
const LAYER_ID = 'admin-pending-points'
const BOUNDS_MARGIN = 0.01
const { minLng, minLat, maxLng, maxLat } = GRAN_RESISTENCIA_BBOX

type PendingPointProperties = {
  id: string
  crime_type: string
  selected: boolean
}

type PendingPoints = FeatureCollection<Point, PendingPointProperties>

function toGeoJson(reports: AdminReport[], selectedId: string | null): PendingPoints {
  return {
    type: 'FeatureCollection',
    features: reports.map((report) => ({
      type: 'Feature',
      properties: {
        id: report.id,
        crime_type: report.crime_type,
        selected: report.id === selectedId,
      },
      geometry: {
        type: 'Point',
        coordinates: [report.lng, report.lat],
      },
    })),
  }
}

const colorExpression = (() => {
  const expression: unknown[] = ['match', ['get', 'crime_type']]
  for (const [type, color] of Object.entries(CRIME_TYPE_COLORS)) {
    expression.push(type, color)
  }
  expression.push('#4b5563')
  return expression as ExpressionSpecification
})()

const pointPaint: CircleLayerSpecification['paint'] = {
  'circle-color': colorExpression,
  'circle-radius': ['case', ['get', 'selected'], 9, 6],
  'circle-stroke-color': ['case', ['get', 'selected'], '#0f172a', '#ffffff'],
  'circle-stroke-width': ['case', ['get', 'selected'], 3, 2],
  'circle-opacity': 0.95,
}

type AdminPendingMapProps = {
  reports: AdminReport[]
  selectedId: string | null
  onSelect: (id: string) => void
  className?: string
}

export default function AdminPendingMap({
  reports,
  selectedId,
  onSelect,
  className,
}: AdminPendingMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const reportsRef = useRef(reports)
  const selectedIdRef = useRef(selectedId)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    reportsRef.current = reports
  }, [reports])

  useEffect(() => {
    selectedIdRef.current = selectedId
  }, [selectedId])

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  const mapTilerKey = import.meta.env.VITE_MAPTILER_KEY

  useEffect(() => {
    const container = containerRef.current
    if (!container || !mapTilerKey) return

    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const styleId = prefersDark ? 'dataviz-v4-dark' : 'dataviz-v4'

    const map = new MapLibreMap({
      container,
      style: `https://api.maptiler.com/maps/${styleId}/style.json?key=${encodeURIComponent(mapTilerKey)}`,
      center: [GRAN_RESISTENCIA_CENTER.lng, GRAN_RESISTENCIA_CENTER.lat],
      zoom: 12,
      minZoom: 10,
      maxPitch: 0,
      dragRotate: false,
      fadeDuration: reducedMotion ? 0 : 300,
      maxBounds: [
        [minLng - BOUNDS_MARGIN, minLat - BOUNDS_MARGIN],
        [maxLng + BOUNDS_MARGIN, maxLat + BOUNDS_MARGIN],
      ],
    })

    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    map.on('load', () => {
      mapRef.current = map
      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: toGeoJson(reportsRef.current, selectedIdRef.current),
      })
      map.addLayer({
        id: LAYER_ID,
        type: 'circle',
        source: SOURCE_ID,
        paint: pointPaint,
      })
      map.on('click', LAYER_ID, (event) => {
        const feature = event.features?.[0]
        const id = feature?.properties?.id
        if (typeof id === 'string') {
          onSelectRef.current(id)
        }
      })
      map.on('mouseenter', LAYER_ID, () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', LAYER_ID, () => {
        map.getCanvas().style.cursor = ''
      })
    })

    return () => {
      mapRef.current = null
      map.remove()
    }
  }, [mapTilerKey])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !map.isStyleLoaded()) return
    const source = map.getSource(SOURCE_ID) as GeoJSONSource | undefined
    source?.setData(toGeoJson(reports, selectedId))
  }, [reports, selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedId) return
    const report = reports.find((item) => item.id === selectedId)
    if (!report) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.easeTo({
      center: [report.lng, report.lat],
      zoom: Math.max(map.getZoom(), 15),
      duration: reducedMotion ? 0 : 500,
    })
  }, [selectedId, reports])

  if (!mapTilerKey) {
    return (
      <div className={`grid place-items-center p-6 ${className ?? ''}`} role="alert">
        <p className="text-center text-sm">
          El mapa no está disponible: falta configurar la clave de MapTiler.
        </p>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={className ?? 'h-80 w-full'}
      role="region"
      aria-label="Mapa de reportes pendientes"
    />
  )
}
