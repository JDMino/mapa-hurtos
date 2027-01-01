import 'dotenv/config'
import { spawn } from 'node:child_process'
import { rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { hashSync } from 'bcryptjs'
import { generate } from 'otplib'
import postgres from 'postgres'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { openTotpSecret, sealTotpSecret } from '../apps/api/src/lib/totp.ts'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const qrPath = resolve(repoRoot, 'admin-mfa-recover-qr.png')
const ownerUrl = process.env.DATABASE_URL_OWNER_TEST
const encKey = process.env.TOTP_ENC_KEY
const hasDb = Boolean(ownerUrl && encKey)
const describeDb = hasDb ? describe : describe.skip
const owner = postgres(ownerUrl, { max: 1, onnotice: () => {} })

const email = 'test-recuperacion@ejemplo.com'
const password = 'Clave!Recuperacion2026'
const passwordHash = hashSync(password, 4)
const initialSecret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'
let adminId

function runScript(input, flags = [], onStdout, initialInput) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      process.execPath,
      ['scripts/admin-mfa-recover.mjs', '--url-env=DATABASE_URL_OWNER_TEST', ...flags],
      { cwd: repoRoot, env: process.env, stdio: ['pipe', 'pipe', 'pipe'] },
    )
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString()
      if (onStdout) onStdout(stdout, child)
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    child.on('error', reject)
    child.on('close', (code) => resolvePromise({ code, stdout, stderr }))
    if (initialInput !== undefined) child.stdin.write(initialInput)
    else child.stdin.end(input)
  })
}

async function clean() {
  await rm(qrPath, { force: true })
  if (adminId) {
    await owner`delete from admin_audit_log where actor = ${adminId}::uuid`
    await owner`delete from admin_sessions where admin_id = ${adminId}::uuid`
    await owner`delete from admin_users where id = ${adminId}::uuid`
    adminId = undefined
  }
  await owner`delete from admin_users where email = ${email}`
}

describeDb('scripts/admin-mfa-recover.mjs contra DB real (F8.4)', () => {
  beforeAll(async () => {
    await clean()
    const rows = await owner`
      insert into admin_users (email, password_hash, totp_secret_enc, totp_enabled)
      values (${email}, ${passwordHash}, ${sealTotpSecret(initialSecret, encKey)}, true)
      returning id
    `
    adminId = rows[0].id
    const [{ count }] = await owner`select count(*)::int as count from admin_users`
    if (count !== 1) throw new Error('La base de test debe tener un único administrador.')
  })

  afterAll(async () => {
    await clean()
    await owner.end({ timeout: 5 })
  })

  it('verifica la contraseña, devuelve el secreto descifrado y audita la lectura', async () => {
    await owner`
      insert into admin_sessions (admin_id, token_hash, mfa_passed, expires_at)
      values (${adminId}::uuid, 'hash-de-prueba-recuperacion-1', true, now() + interval '1 hour')
    `
    const res = await runScript(`${password}\n`)
    expect(res.code).toBe(0)
    expect(res.stdout).toContain(initialSecret)
    expect(res.stdout).toContain('otpauth://totp/')
    expect(res.stdout).toContain(qrPath)
    expect(res.stdout + res.stderr).not.toContain(password)

    const logs = await owner`
      select action from admin_audit_log where actor = ${adminId}::uuid order by id
    `
    expect(logs.map((l) => l.action)).toEqual(['mfa_recovery_read'])
    const sessions = await owner`
      select id from admin_sessions where admin_id = ${adminId}::uuid
    `
    expect(sessions).toHaveLength(1)
  })

  it('rechaza contraseña incorrecta sin revelar el secreto ni auditar', async () => {
    const before = await owner`
      select count(*)::int as count from admin_audit_log where actor = ${adminId}::uuid
    `
    const res = await runScript('ClaveIncorrecta2026!\n')
    expect(res.code).toBe(1)
    expect(res.stderr).toContain('Contraseña incorrecta.')
    expect(res.stdout).not.toContain(initialSecret)
    const after = await owner`
      select count(*)::int as count from admin_audit_log where actor = ${adminId}::uuid
    `
    expect(after[0].count).toBe(before[0].count)
  })

  it('indica --reset cuando la TOTP_ENC_KEY actual no puede descifrar el secreto', async () => {
    await owner`
      update admin_users
      set totp_secret_enc = ${sealTotpSecret(initialSecret, 'otra-clave-de-prueba-completamente-distinta')}
      where id = ${adminId}::uuid
    `
    const res = await runScript(`${password}\n`)
    expect(res.code).toBe(1)
    expect(res.stderr).toContain('--reset')
    expect(res.stdout).not.toContain(initialSecret)
    await owner`
      update admin_users
      set totp_secret_enc = ${sealTotpSecret(initialSecret, encKey)}
      where id = ${adminId}::uuid
    `
  })

  it('--reset re-enrola, cierra sesiones y deja el MFA activo con el código nuevo', async () => {
    let generatedCode
    let sent = false
    const res = await runScript(null, ['--reset'], async (stdout, child) => {
      const match = /Secreto TOTP de respaldo.*: ([A-Z2-7]+)/.exec(stdout)
      if (match && !sent) {
        sent = true
        generatedCode = await generate({ secret: match[1] })
        child.stdin.end(`${generatedCode}\n`)
      }
    }, `${password}\nRESET\n`)
    expect(generatedCode).toMatch(/^\d{6}$/)
    expect(res.code).toBe(0)
    expect(res.stdout + res.stderr).toContain('MFA re-activado')
    expect(res.stdout + res.stderr).not.toContain(password)

    const users = await owner`
      select totp_enabled, totp_secret_enc from admin_users where id = ${adminId}::uuid
    `
    expect(users[0].totp_enabled).toBe(true)
    const newSecret = openTotpSecret(users[0].totp_secret_enc, encKey)
    expect(newSecret).toBeTruthy()
    expect(newSecret).not.toBe(initialSecret)

    const sessions = await owner`
      select id from admin_sessions where admin_id = ${adminId}::uuid
    `
    expect(sessions).toHaveLength(0)

    const logs = await owner`
      select action from admin_audit_log where actor = ${adminId}::uuid order by id
    `
    expect(logs.map((l) => l.action)).toEqual([
      'mfa_recovery_read',
      'mfa_recovery_reset',
      'mfa_recovery_confirm',
    ])
  })
})
