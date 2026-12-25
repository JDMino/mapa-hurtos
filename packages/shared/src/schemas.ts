import { z } from 'zod'
import {
  CRIME_TYPES,
  DENOUNCED_STATUSES,
  MODUS,
  OCCURRED_WHEN_OPTIONS,
  OFFENDERS_COUNTS,
  PLACE_TYPES,
  REPORT_SOURCES,
  REPORT_STATUSES,
  STOLEN_ITEMS,
  TAKEDOWN_REASONS,
  TIME_BANDS,
  VIOLENCE_LEVELS,
  VOTE_KINDS,
} from './catalogs.ts'
import { GRAN_RESISTENCIA_BBOX } from './geo.ts'

export const crimeTypeSchema = z.enum(CRIME_TYPES)
export const stolenItemSchema = z.enum(STOLEN_ITEMS)
export const modusSchema = z.enum(MODUS)
export const placeTypeSchema = z.enum(PLACE_TYPES)
export const offendersCountSchema = z.enum(OFFENDERS_COUNTS)
export const violenceLevelSchema = z.enum(VIOLENCE_LEVELS)
export const timeBandSchema = z.enum(TIME_BANDS)
export const denouncedStatusSchema = z.enum(DENOUNCED_STATUSES)
export const occurredWhenSchema = z.enum(OCCURRED_WHEN_OPTIONS)
export const reportStatusSchema = z.enum(REPORT_STATUSES)
export const reportSourceSchema = z.enum(REPORT_SOURCES)
export const voteKindSchema = z.enum(VOTE_KINDS)
export const takedownReasonSchema = z.enum(TAKEDOWN_REASONS)

export const latSchema = z.coerce
  .number()
  .finite()
  .min(GRAN_RESISTENCIA_BBOX.minLat)
  .max(GRAN_RESISTENCIA_BBOX.maxLat)

export const lngSchema = z.coerce
  .number()
  .finite()
  .min(GRAN_RESISTENCIA_BBOX.minLng)
  .max(GRAN_RESISTENCIA_BBOX.maxLng)

export const createReportSchema = z.object({
  turnstileToken: z.string().min(1),
  crime_type: crimeTypeSchema,
  stolen_item: stolenItemSchema,
  modus: modusSchema,
  place_type: placeTypeSchema,
  offenders: offendersCountSchema,
  violence: violenceLevelSchema,
  occurred_when: occurredWhenSchema,
  time_band: timeBandSchema,
  denounced: denouncedStatusSchema,
  lat: latSchema,
  lng: lngSchema,
})

export type CreateReportInput = z.infer<typeof createReportSchema>

export const reportFiltersSchema = z.object({
  dias: z.coerce.number().int().positive().max(365).default(30),
  tipos: z.array(crimeTypeSchema).max(CRIME_TYPES.length).default([]),
  franja: timeBandSchema.optional(),
  violencia: violenceLevelSchema.optional(),
})

export type ReportFilters = z.infer<typeof reportFiltersSchema>

export const voteSchema = z.object({
  kind: voteKindSchema,
  turnstileToken: z.string().min(1),
})
export type VoteInput = z.infer<typeof voteSchema>

export const takedownSchema = z.object({
  report_id: z.string().uuid().optional(),
  reason: takedownReasonSchema,
  contact_email: z.string().email().max(254).optional(),
  turnstileToken: z.string().min(1),
})
export type TakedownInput = z.infer<typeof takedownSchema>
