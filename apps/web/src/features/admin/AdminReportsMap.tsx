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

const SOURCE_ID = 'admin-reports-map-source'
const LAYER_ID = 'admin-reports-map-points'
const BOUNDS_MARGIN = 0.01
const { minLng, minLat, maxLng, maxLat } = GRAN_RESISTENCIA_BBOX

type MapPointProperties = {
  id: string
  crime_type: string
  selected: boolean
}

type MapPoints = FeatureCollection<Point, MapPointProperties>

function toGeoJson(reports: AdminReport[], selectedIds: string[]): MapPoints {
  const selected = new Set(selectedIds)
  return {
    type: 'FeatureCollection',
    features: reports.map((report) => ({
      type: 'Feature',
      properties: {
        id: report.id,
        crime_type: report.crime_type,
        selected: selected.has(report.id),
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

function centerOnReport(
  map: MapLibreMap,
  reports: AdminReport[],
  focusId: string | null,
): void {
  if (!focusId) return
  const report = reports.find((item) => item.id === focusId)
  if (!report) return
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  map.easeTo({
    center: [report.lng, report.lat],
    zoom: Math.max(map.getZoom(), 15),
    duration: reducedMotion ? 0 : 500,
  })
}

type AdminReportsMapProps = {
  reports: AdminReport[]
  selectedIds: string[]
  focusId?: string | null
  onSelect: (id: string) => void
  className?: string
}

export default function AdminReportsMap({
  reports,
  selectedIds,
  focusId = null,
  onSelect,
  className,
}: AdminReportsMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const reportsRef = useRef(reports)
  const selectedIdsRef = useRef(selectedIds)
  const focusIdRef = useRef(focusId)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    reportsRef.current = reports
  }, [reports])

  useEffect(() => {
    selectedIdsRef.current = selectedIds
  }, [selectedIds])

  useEffect(() => {
    focusIdRef.current = focusId
  }, [focusId])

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
        data: toGeoJson(reportsRef.current, selectedIdsRef.current),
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
      centerOnReport(map, reportsRef.current, focusIdRef.current)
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
    source?.setData(toGeoJson(reports, selectedIds))
  }, [reports, selectedIds])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    centerOnReport(map, reports, focusId)
  }, [focusId, reports])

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
      aria-label="Mapa de reportes"
    />
  )
}
