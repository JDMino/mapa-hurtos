import {
  CRIME_TYPE_LABELS,
  TIME_BAND_LABELS,
  VIOLENCE_LEVEL_LABELS,
  type CrimeType,
  type TimeBand,
  type ViolenceLevel,
  type VoteKind,
} from '@mapa/shared'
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

export type PopupVoteState = {
  votingEnabled: boolean
  localVote?: VoteKind | null
}

export function formatVoteSectionHtml(state: PopupVoteState): string {
  if (!state.votingEnabled) return ''
  if (state.localVote) {
    return '<p style="margin:6px 0 0;color:#555;font-size:11px">Ya registraste tu voto en este dispositivo.</p>'
  }

  return `
    <div data-vote-actions style="margin-top:8px;border-top:1px solid #ddd;padding-top:6px">
      <p data-vote-question style="margin:0 0 6px;font-size:11px;font-weight:600">¿Confirmás este reporte o lo marcás como falso?</p>
      <div style="display:flex;gap:6px">
        <button type="button" data-vote-kind="confirm" style="flex:1;padding:4px 8px;font:11px system-ui,sans-serif;cursor:pointer;border:1px solid #94a3b8;border-radius:4px;background:#f8fafc;color:#0f172a">Confirmar</button>
        <button type="button" data-vote-kind="flag" style="flex:1;padding:4px 8px;font:11px system-ui,sans-serif;cursor:pointer;border:1px solid #94a3b8;border-radius:4px;background:#f8fafc;color:#0f172a">Marcar</button>
      </div>
      <div data-vote-captcha hidden style="margin-top:6px"></div>
      <p data-vote-feedback role="status" aria-live="polite" hidden style="margin:6px 0 0;font-size:11px"></p>
    </div>
  `.trim()
}

export function formatReportPopupHtml(report: PopupFields, voteState?: PopupVoteState): string {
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
      ${voteState ? formatVoteSectionHtml(voteState) : ''}
      <div style="margin-top:6px;border-top:1px solid #ddd;padding-top:6px">
        <button type="button" data-takedown-action style="padding:0;border:0;background:none;color:#475569;font:11px system-ui,sans-serif;text-decoration:underline;cursor:pointer">Solicitar baja</button>
      </div>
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
