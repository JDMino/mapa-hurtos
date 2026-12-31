import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { generateSecret, generateURI, verify } from 'otplib'
import QRCode from 'qrcode'
import { getEnv } from './env.ts'

const ISSUER = 'Mapa de Hurtos'
const EPOCH_TOLERANCE_SECONDS = 30

/** Deriva una clave AES-256 de 32 bytes a partir de TOTP_ENC_KEY. */
function encryptionKey(encKey?: string): Buffer {
  return createHash('sha256').update(encKey ?? getEnv().TOTP_ENC_KEY, 'utf8').digest()
}

/** AES-256-GCM: guarda iv:tag:ciphertext en base64; nunca el secreto en claro. */
export function sealTotpSecret(secret: string, encKey?: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(encKey), iv)
  const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv, tag, encrypted].map((part) => part.toString('base64')).join(':')
}

export function openTotpSecret(stored: string, encKey?: string): string | null {
  const parts = stored.split(':')
  if (parts.length !== 3) return null
  try {
    const [ivB64, tagB64, dataB64] = parts as [string, string, string]
    const decipher = createDecipheriv(
      'aes-256-gcm',
      encryptionKey(encKey),
      Buffer.from(ivB64, 'base64'),
    )
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
    return Buffer.concat([
      decipher.update(Buffer.from(dataB64, 'base64')),
      decipher.final(),
    ]).toString('utf8')
  } catch {
    return null
  }
}

export async function createTotpEnrollment(email: string, encKey?: string) {
  const secret = generateSecret()
  const otpauthUrl = generateURI({ issuer: ISSUER, label: email, secret })
  const qrDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 220 })
  return { secret, otpauthUrl, qrDataUrl, secretEnc: sealTotpSecret(secret, encKey) }
}

/** Acepta ±1 paso de 30 s para tolerar desfase de reloj del teléfono. */
export async function isValidTotpCode(secret: string, code: string): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false
  const result = await verify({ secret, token: code, epochTolerance: EPOCH_TOLERANCE_SECONDS })
  return result.valid
}
