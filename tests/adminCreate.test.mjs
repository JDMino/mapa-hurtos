import 'dotenv/config'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { compare } from 'bcryptjs'
import postgres from 'postgres'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { validateAdminEmail, validateAdminPassword } from '../scripts/admin-create.mjs'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ownerUrl = process.env.DATABASE_URL_OWNER_TEST
const hasDb = Boolean(ownerUrl)
const describeDb = hasDb ? describe : describe.skip
const owner = postgres(ownerUrl, { max: 1, onnotice: () => {} })

const email = 'Test.Admin@Ejemplo.com'
const normalizedEmail = 'test.admin@ejemplo.com'
const password = 'Clave!Segura2026'

function runScript(input) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      process.execPath,
      ['scripts/admin-create.mjs', '--url-env=DATABASE_URL_OWNER_TEST'],
      { cwd: repoRoot, env: process.env, stdio: ['pipe', 'pipe', 'pipe'] },
    )
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    child.on('error', reject)
    child.on('close', (code) => resolvePromise({ code, stdout, stderr }))
    child.stdin.end(input)
  })
}

async function clean() {
  const rows = await owner`
    select id from admin_users where email = ${normalizedEmail}
  `
  for (const row of rows) {
    await owner`delete from admin_audit_log where actor = ${row.id}::uuid`
  }
  await owner`delete from admin_users where email = ${normalizedEmail}`
}

describe('validación del script admin:create', () => {
  it('normaliza el email y rechaza valores inválidos', () => {
    expect(validateAdminEmail(`  ${email}  `)).toBe(normalizedEmail)
    expect(() => validateAdminEmail('no-es-email')).toThrow(/email no es válido/)
    expect(() => validateAdminEmail('')).toThrow(/email no es válido/)
  })

  it('exige fortaleza y rechaza contraseñas que contengan el email', () => {
    expect(validateAdminPassword(password, normalizedEmail)).toBe(password)
    expect(() => validateAdminPassword('Corta1!')).toThrow(/al menos 12 caracteres/)
    expect(() => validateAdminPassword('clave_segura_2026', normalizedEmail)).toThrow(/mayúscula/)
    expect(() => validateAdminPassword('CLAVE_SEGURA_2026', normalizedEmail)).toThrow(/minúscula/)
    expect(() => validateAdminPassword('ClaveSeguraLarga', normalizedEmail)).toThrow(/número/)
    expect(() => validateAdminPassword('ClaveSegura2026', normalizedEmail)).toThrow(/símbolo/)
    expect(() => validateAdminPassword('Clave!Test2026', 'test@example.com')).toThrow(/parte del email/)
    expect(() => validateAdminPassword(`Clave!2026${'x'.repeat(80)}`)).toThrow(/72 bytes/)
  })
})

describeDb('scripts/admin-create.mjs contra DB real (F8.3)', () => {
  beforeAll(async () => {
    await clean()
    const [{ count }] = await owner`select count(*)::int as count from admin_users`
    if (count > 0) throw new Error('La base de test ya tiene administradores; no se puede probar el alta única.')
  })

  afterAll(async () => {
    await clean()
    await owner.end({ timeout: 5 })
  })

  it('pide email y contraseña, guarda solo el hash bcrypt y audita la creación', async () => {
    const res = await runScript(`${email}\n${password}\n${password}\n`)
    expect(res.code).toBe(0)
    expect(res.stdout).toContain(normalizedEmail)
    expect(res.stdout + res.stderr).not.toContain(password)

    const rows = await owner`
      select id, email, password_hash, totp_enabled, totp_secret_enc
      from admin_users where email = ${normalizedEmail}
    `
    expect(rows).toHaveLength(1)
    expect(rows[0].password_hash).not.toBe(password)
    expect(await compare(password, rows[0].password_hash)).toBe(true)
    expect(rows[0].totp_enabled).toBe(false)
    expect(rows[0].totp_secret_enc).toBeNull()

    const logs = await owner`
      select action, table_name, record_id from admin_audit_log
      where actor = ${rows[0].id}::uuid
    `
    expect(logs).toEqual([
      { action: 'admin_create', table_name: 'admin_users', record_id: rows[0].id },
    ])
  })

  it('rechaza crear un segundo administrador', async () => {
    const res = await runScript(`otro@ejemplo.com\n${password}\n${password}\n`)
    expect(res.code).toBe(1)
    expect(res.stderr).toContain('Ya existe un administrador')
    const rows = await owner`select id from admin_users`
    expect(rows).toHaveLength(1)
  })

  it('rechaza contraseñas débiles sin crear ningún usuario', async () => {
    await clean()
    const res = await runScript(`${email}\ndebil\nno-coincide\n`)
    expect(res.code).toBe(1)
    expect(res.stderr).toContain('Contraseña demasiado débil')
    const rows = await owner`select id from admin_users`
    expect(rows).toHaveLength(0)
  })
})
