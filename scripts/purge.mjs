import "dotenv/config";
import postgres from "postgres";

function getArg(name) {
  const prefix = `--${name}=`;
  const arg = process.argv.find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

function usage() {
  console.error("Uso: node scripts/purge.mjs [--url-env=DATABASE_URL_OWNER]");
}

async function main() {
  if (process.argv.includes("--help")) {
    usage();
    process.exit(0);
  }

  const urlEnv = getArg("url-env") ?? "DATABASE_URL_OWNER";
  const connectionString = process.env[urlEnv];
  if (!connectionString) {
    console.error(`Falta la variable de entorno ${urlEnv}. Completá tu .env local (ver .env.example).`);
    process.exit(1);
  }

  const sql = postgres(connectionString, { max: 1, onnotice: () => {} });
  try {
    const dbInfo = await sql`select current_database() as db, current_user as usr`;
    console.log(`Base: ${dbInfo[0].db} | Usuario: ${dbInfo[0].usr}`);

    const reportHashes = await sql`
      update reports
      set reporter_hash = null
      where reporter_hash is not null
        and created_at < now() - interval '7 days'
    `;
    // voter_hash es NOT NULL y parte de la PK: para purgar la huella se eliminan
    // los votos viejos (los contadores ya quedaron materializados en reports).
    const voteRows = await sql`
      delete from report_votes
      where created_at < now() - interval '7 days'
    `;
    const takedownHashes = await sql`
      update takedown_requests
      set requester_hash = null
      where requester_hash is not null
        and created_at < now() - interval '7 days'
    `;
    const takedownEmails = await sql`
      update takedown_requests
      set contact_email = null
      where contact_email is not null
        and status in ('accepted', 'rejected')
        and resolved_at is not null
        and resolved_at < now() - interval '90 days'
    `;
    const sessions = await sql`
      delete from admin_sessions
      where expires_at < now()
    `;
    const attempts = await sql`
      delete from auth_attempts
      where at < now() - interval '1 day'
    `;

    console.log(`reporter_hash anulados: ${reportHashes.count}`);
    console.log(`report_votes purgados (hash): ${voteRows.count}`);
    console.log(`requester_hash anulados: ${takedownHashes.count}`);
    console.log(`contact_email anulados: ${takedownEmails.count}`);
    console.log(`admin_sessions borradas: ${sessions.count}`);
    console.log(`auth_attempts borrados: ${attempts.count}`);
    console.log("Purga OK.");
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error("Error en purga:");
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
