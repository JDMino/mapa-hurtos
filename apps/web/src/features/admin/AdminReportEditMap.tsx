import { useEffect, useRef } from 'react'
import {
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { FeatureCollection, Point } from 'geojson'
import { GRAN_RESISTENCIA_BBOX } from '@mapa/shared'
import 'maplibre-gl/dist/maplibre-gl.css'

setWorkerUrl(maplibreWorkerUrl)

const SOURCE_ID = 'admin-report-edit-map-source'
const LAYER_ID = 'admin-report-edit-map-point'
const BOUNDS_MARGIN = 0.01
const { minLng, minLat, maxLng, maxLat } = GRAN_RESISTENCIA_BBOX

type MapPoints = FeatureCollection<Point, { id: string }>

function toGeoJson(point: { lat: number; lng: number }): MapPoints {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { id: 'location' },
        geometry: {
          type: 'Point',
          coordinates: [point.lng, point.lat],
        },
      },
    ],
  }
}

type AdminReportEditMapProps = {
  point: { lat: number; lng: number }
  onPick: (point: { lat: number; lng: number }) => void
  className?: string
}

export default function AdminReportEditMap({
  point,
  onPick,
  className,
}: AdminReportEditMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const pointRef = useRef(point)
  const onPickRef = useRef(onPick)

  useEffect(() => {
    pointRef.current = point
  }, [point])

  useEffect(() => {
    onPickRef.current = onPick
  }, [onPick])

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
      center: [pointRef.current.lng, pointRef.current.lat],
      zoom: 15,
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
        data: toGeoJson(pointRef.current),
      })
      map.addLayer({
        id: LAYER_ID,
        type: 'circle',
        source: SOURCE_ID,
        paint: {
          'circle-color': '#0284c7',
          'circle-radius': 9,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 3,
          'circle-opacity': 0.95,
        },
      })
      map.on('click', (event) => {
        onPickRef.current({ lat: event.lngLat.lat, lng: event.lngLat.lng })
      })
      map.on('mousemove', () => {
        map.getCanvas().style.cursor = 'crosshair'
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
    source?.setData(toGeoJson(point))
  }, [point])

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
      aria-label="Mapa para mover la ubicación del reporte"
    />
  )
}
