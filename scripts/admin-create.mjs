import 'dotenv/config'
import { createInterface } from 'node:readline/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { hash } from 'bcryptjs'
import postgres from 'postgres'
import { z } from 'zod'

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

/** Lee líneas de stdin redirigido encolándolas para no perder las que llegan juntas. */
function createPipedReader() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stderr,
    terminal: false,
  })
  const lines = []
  const waiters = []
  rl.on('line', (line) => {
    const waiter = waiters.shift()
    if (waiter) waiter.resolve(line)
    else lines.push(line)
  })
  rl.on('close', () => {
    for (const waiter of waiters.splice(0)) {
      waiter.reject(new Error('Entrada incompleta: se cerró stdin.'))
    }
  })
  return {
    question(prompt) {
      process.stderr.write(prompt)
      if (lines.length > 0) return Promise.resolve(lines.shift())
      return new Promise((resolvePromise, reject) => {
        waiters.push({ resolve: resolvePromise, reject })
      })
    },
    close() {
      rl.close()
    },
  }
}

/** Oculta la contraseña con '*' cuando la terminal soporta raw mode. */
async function promptPassword(prompt) {
  const input = process.stdin
  process.stderr.write(prompt)
  return new Promise((resolvePromise, reject) => {
    let value = ''
    const cleanup = () => {
      input.removeListener('data', onData)
      input.setRawMode(false)
      input.pause()
    }
    const onData = (chunk) => {
      for (const ch of chunk.toString('utf8')) {
        if (ch === '\r' || ch === '\n') {
          cleanup()
          process.stderr.write('\n')
          resolvePromise(value)
          return
        }
        if (ch === '\u0003') {
          cleanup()
          process.stderr.write('\n')
          reject(new Error('Cancelado por el usuario.'))
          return
        }
        if (ch === '\u007f' || ch === '\b') {
          if (value.length > 0) {
            value = value.slice(0, -1)
            process.stderr.write('\b \b')
          }
          continue
        }
        if (ch < ' ') continue
        value += ch
        process.stderr.write('*')
      }
    }
    input.setRawMode(true)
    input.resume()
    input.on('data', onData)
  })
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
  const useRawMode = Boolean(process.stdin.isTTY && typeof process.stdin.setRawMode === 'function')
  let reader
  if (useRawMode) {
    const rl = createInterface({
      input: process.stdin,
      output: process.stderr,
      terminal: true,
    })
    reader = { question: (prompt) => rl.question(prompt), close: () => rl.close() }
  } else {
    reader = createPipedReader()
  }

  let email
  let password
  try {
    email = validateAdminEmail(await reader.question('Email del admin: '))
    if (useRawMode) reader.close()
    const readSecret = useRawMode
      ? promptPassword
      : (prompt) => reader.question(prompt)
    password = validateAdminPassword(await readSecret('Contraseña: '), email)
    const repeat = await readSecret('Repetí la contraseña: ')
    if (password !== repeat) {
      throw new Error('Las contraseñas no coinciden.')
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
    return
  } finally {
    reader.close()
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
