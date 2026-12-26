import { CRIME_TYPE_LABELS, TIME_BAND_LABELS, VIOLENCE_LEVEL_LABELS, type CrimeType, type TimeBand, type ViolenceLevel } from '@mapa/shared'
import type { PublicReport } from '../reports/reportsApi.ts'

type PopupFields = Pick<
  PublicReport,
  | 'crime_type'
  | 'occurred_on'
  | 'time_band'
  | 'violence'
  | 'confirmations'
  | 'source'
  | 'source_url'
>

function labelCrimeType(value: string): string {
  return (CRIME_TYPE_LABELS as Record<string, string>)[value] ?? value
}

function labelTimeBand(value: string): string {
  return (TIME_BAND_LABELS as Record<string, string>)[value] ?? value
}

function labelViolence(value: string): string {
  return (VIOLENCE_LEVEL_LABELS as Record<string, string>)[value] ?? value
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function safeHttpUrl(value: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString()
    return null
  } catch {
    return null
  }
}

export function formatReportPopupHtml(report: PopupFields): string {
  const sourceUrl = safeHttpUrl(report.source_url)
  const sourceLine =
    report.source === 'press' && sourceUrl
      ? `<p style="margin:4px 0 0"><a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Ver fuente (prensa)</a></p>`
      : ''

  return `
    <div style="max-width:260px;font:13px/1.35 system-ui,sans-serif">
      <p style="margin:0 0 4px;font-weight:600">${escapeHtml(labelCrimeType(report.crime_type))}</p>
      <p style="margin:0">Fecha: ${escapeHtml(report.occurred_on)}</p>
      <p style="margin:0">Franja: ${escapeHtml(labelTimeBand(report.time_band))}</p>
      <p style="margin:0">Modalidad: ${escapeHtml(labelViolence(report.violence))}</p>
      <p style="margin:0">Confirmaciones: ${report.confirmations}</p>
      <p style="margin:4px 0 0;color:#555">Reporte ciudadano no verificado</p>
      ${sourceLine}
    </div>
  `.trim()
}

export function popupFieldsFromProperties(
  properties: Record<string, unknown>,
): PopupFields {
  return {
    crime_type: String(properties.crime_type ?? '') as CrimeType,
    occurred_on: String(properties.occurred_on ?? ''),
    time_band: String(properties.time_band ?? '') as TimeBand,
    violence: String(properties.violence ?? '') as ViolenceLevel,
    confirmations: Number(properties.confirmations ?? 0),
    source: String(properties.source ?? 'citizen') as PublicReport['source'],
    source_url: typeof properties.source_url === 'string' ? properties.source_url : null,
  }
}
