import 'dotenv/config'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { hash } from 'bcryptjs'
import postgres from 'postgres'
import { z } from 'zod'
import { createPrompter } from './lib/prompt.mjs'

const BCRYPT_ROUNDS = 12
const MIN_PASSWORD_LENGTH = 12
const MAX_PASSWORD_BYTES = 72 // bcrypt trunca en 72 bytes

const emailSchema = z.email().max(120)

function getArg(name) {
  const prefix = `--${name}=`
  const arg = process.argv.find((a) => a.startsWith(prefix))
  return arg ? arg.slice(prefix.length) : undefined
}

function usage() {
  console.error('Uso: npm run admin:create [-- --url-env=DATABASE_URL_OWNER]')
}

export function validateAdminEmail(raw) {
  const email = String(raw ?? '').trim().toLowerCase()
  const parsed = emailSchema.safeParse(email)
  if (!parsed.success) {
    throw new Error('El email no es válido (máximo 120 caracteres).')
  }
  return parsed.data
}

export function validateAdminPassword(password, email = '') {
  const value = String(password ?? '')
  const errors = []
  if (value.length < MIN_PASSWORD_LENGTH) {
    errors.push(`al menos ${MIN_PASSWORD_LENGTH} caracteres`)
  }
  if (Buffer.byteLength(value, 'utf8') > MAX_PASSWORD_BYTES) {
    errors.push(`máximo ${MAX_PASSWORD_BYTES} bytes (bcrypt)`)
  }
  if (!/[a-z]/.test(value)) errors.push('una minúscula')
  if (!/[A-Z]/.test(value)) errors.push('una mayúscula')
  if (!/\d/.test(value)) errors.push('un número')
  if (!/[^A-Za-z0-9]/.test(value)) errors.push('un símbolo')
  const localPart = email.split('@')[0] ?? ''
  if (localPart.length >= 3 && value.toLowerCase().includes(localPart.toLowerCase())) {
    errors.push('no puede contener la parte del email')
  }
  if (errors.length > 0) {
    throw new Error(`Contraseña demasiado débil: necesita ${errors.join(', ')}.`)
  }
  return value
}

export async function main() {
  if (process.argv.includes('--help')) {
    usage()
    return
  }
  const urlEnv = getArg('url-env') ?? 'DATABASE_URL_OWNER'
  const connectionString = process.env[urlEnv]
  if (!connectionString) {
    console.error(`Falta la variable de entorno ${urlEnv}. Completá tu .env local (ver .env.example).`)
    usage()
    process.exitCode = 1
    return
  }

  process.stderr.write('Creación del único administrador del panel.\n')
  const prompter = createPrompter()

  let email
  let password
  try {
    email = validateAdminEmail(await prompter.question('Email del admin: '))
    prompter.closeTextInput()
    password = validateAdminPassword(await prompter.password('Contraseña: '), email)
    const repeat = await prompter.password('Repetí la contraseña: ')
    if (password !== repeat) {
      throw new Error('Las contraseñas no coinciden.')
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
    return
  } finally {
    prompter.close()
  }

  const sql = postgres(connectionString, { max: 1, onnotice: () => {} })
  try {
    const [{ db, usr }] = await sql`select current_database() as db, current_user as usr`
    console.log(`Base: ${db} | Usuario: ${usr}`)

    const [{ count }] = await sql`select count(*)::int as count from admin_users`
    if (count > 0) {
      throw new Error('Ya existe un administrador. Este proyecto permite uno solo; no se creó ningún usuario.')
    }

    const passwordHash = await hash(password, BCRYPT_ROUNDS)
    const created = await sql.begin(async (tx) => {
      const rows = await tx`
        insert into admin_users (email, password_hash)
        values (${email}, ${passwordHash})
        returning id
      `
      const id = rows[0].id
      await tx`
        insert into admin_audit_log (actor, action, table_name, record_id)
        values (${id}::uuid, 'admin_create', 'admin_users', ${id})
      `
      return id
    })

    console.log(`Administrador creado: ${email} (id: ${created})`)
    console.log('No se imprimió ni guardó la contraseña en claro.')
    console.log('Próximo paso: entrá a /admin/login, activá el MFA TOTP y guardá el código de respaldo en tu gestor de contraseñas.')
  } finally {
    await sql.end({ timeout: 5 })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('Error al crear el administrador:')
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  })
}
