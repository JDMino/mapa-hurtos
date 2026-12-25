import postgres from 'postgres'
import { getEnv } from './env.ts'

export type SqlClient = postgres.Sql

let sqlClient: SqlClient | undefined

export function getDb(): SqlClient {
  if (sqlClient) return sqlClient
  const env = getEnv()
  sqlClient = postgres(env.DATABASE_URL, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  })
  return sqlClient
}

export async function closeDb(): Promise<void> {
  if (!sqlClient) return
  const client = sqlClient
  sqlClient = undefined
  await client.end({ timeout: 5 })
}
