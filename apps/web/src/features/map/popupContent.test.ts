import { describe, expect, it } from 'vitest'
import { formatReportPopupHtml } from './popupContent.ts'

describe('formatReportPopupHtml', () => {
  it('muestra detalle legible y aviso de no verificado', () => {
    const html = formatReportPopupHtml({
      crime_type: 'robo_persona',
      occurred_on: '2026-12-20',
      time_band: 'noche',
      violence: 'sin_violencia',
      confirmations: 2,
      source: 'citizen',
      source_url: null,
    })

    expect(html).toContain('Robo a persona')
    expect(html).toContain('2026-12-20')
    expect(html).toContain('Noche (20–6)')
    expect(html).toContain('Sin violencia')
    expect(html).toContain('Confirmaciones: 2')
    expect(html).toContain('Reporte ciudadano no verificado')
    expect(html).not.toContain('Ver fuente')
  })

  it('muestra enlace solo para reportes de prensa con URL http(s)', () => {
    const html = formatReportPopupHtml({
      crime_type: 'comercio',
      occurred_on: '2026-12-21',
      time_band: 'tarde',
      violence: 'con_arma',
      confirmations: 0,
      source: 'press',
      source_url: 'https://example.com/nota',
    })

    expect(html).toContain('Ver fuente (prensa)')
    expect(html).toContain('href="https://example.com/nota"')
    expect(html).toContain('rel="noopener noreferrer"')
  })

  it('no renderiza enlaces inseguros', () => {
    const html = formatReportPopupHtml({
      crime_type: 'otro',
      occurred_on: '2026-12-21',
      time_band: 'manana',
      violence: 'sin_violencia',
      confirmations: 0,
      source: 'press',
      source_url: 'javascript:alert(1)',
    })

    expect(html).not.toContain('Ver fuente')
    expect(html).not.toContain('javascript:')
  })
})
