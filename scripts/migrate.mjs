import 'dotenv/config'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import postgres from 'postgres'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const migrationsDir = path.join(repoRoot, 'db', 'migrations')

function getArg(name) {
  const prefix = `--${name}=`
  const arg = process.argv.find((a) => a.startsWith(prefix))
  return arg ? arg.slice(prefix.length) : undefined
}

function hasFlag(name) {
  return process.argv.includes(`--${name}`)
}

function usage() {
  console.error(
    'Uso: node scripts/migrate.mjs [--url-env=DATABASE_URL_OWNER] [--reset]',
  )
  console.error(
    '  --url-env  Variable de entorno con la URL de conexión (rol owner).',
  )
  console.error(
    '  --reset    Limpia objetos de la base de test y reaplica migraciones.',
  )
}

async function ensureExtensions(sql) {
  const required = ['postgis', 'pgcrypto']
  const rows = await sql`
    select extname from pg_extension where extname in ${sql(required)}
  `
  const present = new Set(rows.map((r) => r.extname))
  const missing = required.filter((name) => !present.has(name))
  if (missing.length === 0) return

  try {
    for (const ext of missing) {
      await sql.unsafe(`CREATE EXTENSION IF NOT EXISTS ${ext};`)
    }
  } catch (error) {
    const afterRows = await sql`
      select extname from pg_extension where extname in ${sql(required)}
    `
    const after = new Set(afterRows.map((r) => r.extname))
    const stillMissing = required.filter((name) => !after.has(name))
    if (stillMissing.length === 0) return
    const msg = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Faltan extensiones (${stillMissing.join(', ')}). ` +
        `Crealas como superusuario y volvé a intentar. Detalle: ${msg}`,
      { cause: error },
    )
  }

  const afterRows = await sql`
    select extname from pg_extension where extname in ${sql(required)}
  `
  const after = new Set(afterRows.map((r) => r.extname))
  const stillMissing = required.filter((name) => !after.has(name))
  if (stillMissing.length > 0) {
    throw new Error(
      `Faltan extensiones (${stillMissing.join(', ')}). ` +
        'Crealas como superusuario y volvé a intentar.',
    )
  }
}

async function resetTestSchema(sql) {
  // No dropeamos el schema public: eso eliminaría extensiones instaladas por superusuario.
  // En su lugar borramos objetos creados por migraciones, preservando objetos de extensiones.
  await sql.unsafe(`
    DO $$ DECLARE r record;
    BEGIN
      FOR r IN (
        SELECT c.relname AS name
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
          AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e')
      ) LOOP
        EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', r.name);
      END LOOP;

      FOR r IN (
        SELECT c.relname AS name
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind IN ('v', 'm')
          AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e')
      ) LOOP
        EXECUTE format('DROP VIEW IF EXISTS public.%I CASCADE', r.name);
      END LOOP;

      FOR r IN (
        SELECT t.typname AS name
        FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public' AND t.typtype = 'e'
          AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = t.oid AND d.deptype = 'e')
      ) LOOP
        EXECUTE format('DROP TYPE IF EXISTS public.%I CASCADE', r.name);
      END LOOP;

      FOR r IN (
        SELECT p.proname AS name, pg_get_function_identity_arguments(p.oid) AS args
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public'
          AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e')
      ) LOOP
        EXECUTE format('DROP FUNCTION IF EXISTS public.%I(%s) CASCADE', r.name, r.args);
      END LOOP;

      FOR r IN (
        SELECT c.relname AS name
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind = 'S'
          AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = c.oid AND d.deptype = 'e')
      ) LOOP
        EXECUTE format('DROP SEQUENCE IF EXISTS public.%I CASCADE', r.name);
      END LOOP;
    END $$;
  `)
}

async function main() {
  const urlEnv = getArg('url-env') ?? 'DATABASE_URL_OWNER'
  const reset = hasFlag('reset')
  const connectionString = process.env[urlEnv]

  if (!connectionString) {
    console.error(`Falta la variable de entorno ${urlEnv}.`)
    console.error(
      'Completá tu .env local (ver .env.example) y volvé a intentar.',
    )
    usage()
    process.exit(1)
  }

  let sql
  try {
    sql = postgres(connectionString, { max: 1, onnotice: () => {} })
  } catch (error) {
    console.error('No se pudo crear la conexión a la base.')
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }

  try {
    const dbInfo =
      await sql`select current_database() as db, current_user as usr`
    const { db, usr } = dbInfo[0]
    console.log(`Base: ${db} | Usuario: ${usr}`)

    if (reset) {
      if (!String(db).includes('test')) {
        throw new Error(
          `Rechazado: --reset solo se permite sobre una base de test (nombre actual: ${db}).`,
        )
      }
      console.log('Reset de base de test: verificando extensiones...')
      await ensureExtensions(sql)
      console.log('Limpiando objetos del esquema public...')
      await resetTestSchema(sql)
    }

    await sql.unsafe(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `)

    const entries = await readdir(migrationsDir, { withFileTypes: true })
    const files = entries
      .filter((e) => e.isFile() && e.name.endsWith('.sql'))
      .map((e) => e.name)
      .sort((a, b) => a.localeCompare(b))

    if (files.length === 0) {
      console.log('No hay migraciones en db/migrations/.')
      return
    }

    const appliedRows =
      await sql`select name from schema_migrations order by name`
    const applied = new Set(appliedRows.map((r) => r.name))

    let appliedCount = 0
    let skippedCount = 0

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`SKIP  ${file} (ya aplicada)`)
        skippedCount += 1
        continue
      }

      const fullPath = path.join(migrationsDir, file)
      const contents = await readFile(fullPath, 'utf8')
      console.log(`APPLY ${file} ...`)

      await sql.begin(async (tx) => {
        await tx.unsafe(contents)
        await tx`insert into schema_migrations (name) values (${file})`
      })

      console.log(`OK    ${file}`)
      appliedCount += 1
    }

    console.log(
      `Listo. Aplicadas: ${appliedCount}. Omitidas: ${skippedCount}. Total: ${files.length}.`,
    )
  } finally {
    await sql.end({ timeout: 5 })
  }
}

main().catch((error) => {
  console.error('Error en migraciones:')
  console.error(
    error instanceof Error ? (error.stack ?? error.message) : String(error),
  )
  process.exit(1)
})
