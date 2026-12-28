import { createHmac } from 'node:crypto'
import { z } from 'zod'

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** Fecha local de Argentina (YYYY-MM-DD), usada para la rotación diaria del hash. */
export function todayAr(now = new Date()): string {
  return dateSchema.parse(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now),
  )
}

/** HMAC-SHA256(pepper, ip|fecha): nunca se guarda la IP en claro. */
export function dailyIpHash(pepper: string, ip: string | undefined, today: string): string {
  return createHmac('sha256', pepper).update(`${ip ?? 'unknown'}|${today}`).digest('hex')
}
