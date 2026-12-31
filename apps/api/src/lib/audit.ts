import type postgres from 'postgres'

export type AuditEntry = {
  actor: string
  action: string
  tableName: string
  recordId?: string | null
  oldData?: unknown
  newData?: unknown
}

/** Escribe en admin_audit_log usando la misma transacción que la acción auditada. */
export async function insertAudit(db: postgres.ISql, entry: AuditEntry): Promise<void> {
  await db`
    insert into admin_audit_log (actor, action, table_name, record_id, old_data, new_data)
    values (
      ${entry.actor}::uuid,
      ${entry.action},
      ${entry.tableName},
      ${entry.recordId ?? null},
      ${entry.oldData === undefined ? null : JSON.stringify(entry.oldData)}::jsonb,
      ${entry.newData === undefined ? null : JSON.stringify(entry.newData)}::jsonb
    )
  `
}
