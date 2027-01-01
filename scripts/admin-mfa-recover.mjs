import 'dotenv/config'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { compare } from 'bcryptjs'
import postgres from 'postgres'
import { generateURI } from 'otplib'
import QRCode from 'qrcode'
import {
  createTotpEnrollment,
  isValidTotpCode,
  openTotpSecret,
} from '../apps/api/src/lib/totp.ts'
import { createPrompter } from './lib/prompt.mjs'

const ISSUER = 'Mapa de Hurtos'
const QR_FILENAME = 'admin-mfa-recover-qr.png'

function getArg(name) {
  const prefix = `--${name}=`
  const arg = process.argv.find((a) => a.startsWith(prefix))
  return arg ? arg.slice(prefix.length) : undefined
}

function usage() {
  console.error('Uso: npm run admin:mfa-recover [-- --url-env=DATABASE_URL_OWNER] [--reset]')
  console.error('  --reset  Re-enrola el MFA (necesario si perdiste TOTP_ENC_KEY o el secreto).')
}

async function saveQr(qrDataUrl) {
  const qrPath = resolve(QR_FILENAME)
  await writeFile(qrPath, Buffer.from(qrDataUrl.split(',')[1] ?? '', 'base64'))
  return qrPath
}

function printSecret(secret, email, qrPath) {
  console.log(`Secreto TOTP de respaldo (guardalo en tu gestor; NO lo pegues en el chat): ${secret}`)
  console.log(`URI del autenticador: ${generateURI({ issuer: ISSUER, label: email, secret })}`)
  console.log(`QR guardado en: ${qrPath} (borralo después de escanear)`)
}

export async function main() {
  if (process.argv.includes('--help')) {
    usage()
    return
  }
  const urlEnv = getArg('url-env') ?? 'DATABASE_URL_OWNER'
  const connectionString = process.env[urlEnv]
  const encKey = process.env.TOTP_ENC_KEY
  if (!connectionString || !encKey) {
    console.error(
      `Faltan variables de entorno: ${!connectionString ? urlEnv : ''}${!connectionString && !encKey ? ' y ' : ''}${!encKey ? 'TOTP_ENC_KEY' : ''}. Completá tu .env local (ver .env.example).`,
    )
    usage()
    process.exitCode = 1
    return
  }

  const reset = process.argv.includes('--reset')
  const prompter = createPrompter()
  let password
  try {
    console.error('Recuperación local del MFA del único administrador.')
    password = await prompter.password('Contraseña del admin: ')
  } catch (error) {
    prompter.close()
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
    return
  }

  const sql = postgres(connectionString, { max: 1, onnotice: () => {} })
  try {
    const [{ db, usr }] = await sql`select current_database() as db, current_user as usr`
    console.log(`Base: ${db} | Usuario: ${usr}`)

    const admins = await sql`
      select id, email, password_hash, totp_enabled, totp_secret_enc from admin_users
    `
    if (admins.length !== 1) {
      throw new Error('Se esperaba un único administrador; no se realizó ningún cambio.')
    }
    const admin = admins[0]
    if (!(await compare(password, admin.password_hash))) {
      throw new Error('Contraseña incorrecta.')
    }

    if (!reset) {
      if (!admin.totp_secret_enc) {
        throw new Error('No hay secreto TOTP guardado. Corré con --reset para enrolar uno nuevo.')
      }
      const secret = openTotpSecret(admin.totp_secret_enc, encKey)
      if (!secret) {
        throw new Error(
          'No se pudo descifrar el secreto con la TOTP_ENC_KEY actual. Si cambiaste esa clave, corré con --reset para re-enrolar.',
        )
      }
      const qrDataUrl = await QRCode.toDataURL(
        generateURI({ issuer: ISSUER, label: admin.email, secret }),
        { margin: 1, width: 220 },
      )
      const qrPath = await saveQr(qrDataUrl)
      await sql`
        insert into admin_audit_log (actor, action, table_name, record_id)
        values (${admin.id}::uuid, 'mfa_recovery_read', 'admin_users', ${admin.id})
      `
      printSecret(secret, admin.email, qrPath)
      return
    }

    const confirmation = await prompter.question('Escribí RESET para re-enrolar el MFA: ')
    if (confirmation.trim() !== 'RESET') {
      throw new Error('Confirmación no coincidente; no se realizó ningún cambio.')
    }

    const enrollment = await createTotpEnrollment(admin.email, encKey)
    const qrPath = await saveQr(enrollment.qrDataUrl)
    await sql.begin(async (tx) => {
      await tx`
        update admin_users
        set totp_enabled = false, totp_secret_enc = ${enrollment.secretEnc}
        where id = ${admin.id}::uuid
      `
      await tx`delete from admin_sessions where admin_id = ${admin.id}::uuid`
      await tx`
        insert into admin_audit_log (actor, action, table_name, record_id, old_data, new_data)
        values (
          ${admin.id}::uuid, 'mfa_recovery_reset', 'admin_users', ${admin.id},
          ${JSON.stringify({ totp_enabled: admin.totp_enabled, had_secret: Boolean(admin.totp_secret_enc) })}::jsonb,
          ${JSON.stringify({ totp_enabled: false, reenrolling: true })}::jsonb
        )
      `
    })
    printSecret(enrollment.secret, admin.email, qrPath)

    const code = await prompter.question('Código de 6 dígitos de tu app autenticadora: ')
    if (!(await isValidTotpCode(enrollment.secret, code.trim()))) {
      console.error(
        'Código inválido: el MFA quedó desactivado y las sesiones fueron cerradas. Volvé a correr npm run admin:mfa-recover -- --reset.',
      )
      process.exitCode = 1
      return
    }
    await sql.begin(async (tx) => {
      await tx`update admin_users set totp_enabled = true where id = ${admin.id}::uuid`
      await tx`
        insert into admin_audit_log (actor, action, table_name, record_id)
        values (${admin.id}::uuid, 'mfa_recovery_confirm', 'admin_users', ${admin.id})
      `
    })
    console.log('MFA re-activado con el nuevo secreto.')
  } finally {
    prompter.close()
    await sql.end({ timeout: 5 })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('Error en la recuperación del MFA:')
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  })
}
