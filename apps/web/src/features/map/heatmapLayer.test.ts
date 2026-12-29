import { describe, expect, it } from 'vitest'
import { getHeatmapPaint, REPORTS_HEATMAP_LAYER_ID, REPORTS_SOURCE_ID } from './heatmapLayer.ts'

describe('heatmapLayer', () => {
  it('expone ids estables para source/layer', () => {
    expect(REPORTS_SOURCE_ID).toBe('reports')
    expect(REPORTS_HEATMAP_LAYER_ID).toBe('reports-heat')
  })

  it('usa weight, intensidad/radio por zoom y rampa no solo roja', () => {
    const paint = getHeatmapPaint() as Record<string, unknown>

    expect(paint['heatmap-weight']).toEqual([
      'interpolate',
      ['linear'],
      ['coalesce', ['get', 'weight'], 0.5],
      0,
      0,
      1.25,
      1.25,
    ])

    expect(paint['heatmap-intensity']).toEqual([
      'interpolate',
      ['linear'],
      ['zoom'],
      10,
      0.7,
      13,
      1.2,
      16,
      1.8,
    ])

    expect(paint['heatmap-radius']).toEqual([
      'interpolate',
      ['linear'],
      ['zoom'],
      10,
      14,
      13,
      24,
      16,
      38,
    ])

    const color = paint['heatmap-color'] as unknown[]
    expect(color[0]).toBe('interpolate')
    expect(color).toContain('rgba(37, 99, 235, 0.35)')
    expect(color).toContain('rgba(250, 204, 21, 0.72)')
    expect(color).toContain('rgba(220, 38, 38, 0.92)')
  })
})
