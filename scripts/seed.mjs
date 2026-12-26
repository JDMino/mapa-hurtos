import "dotenv/config";
import postgres from "postgres";

const BBOX = { latMin: -27.545, latMax: -27.378, lngMin: -59.08, lngMax: -58.875 };
const SNAP_DEG = 0.0005;

const CRIME_TYPES = [
  "robo_persona",
  "arrebato_motochorro",
  "vehiculo",
  "domicilio",
  "comercio",
  "otro",
];
const STOLEN_ITEMS = [
  "celular",
  "dinero_billetera",
  "moto",
  "bicicleta",
  "mochila_bolso",
  "autopartes",
  "otro",
];
const MODI = [
  "arrebato_moto",
  "a_pie",
  "forzaron_acceso",
  "descuido",
  "entro_comercio",
  "otro",
];
const PLACE_TYPES = [
  "via_publica",
  "vehiculo_estacionado",
  "domicilio",
  "comercio",
  "transporte_publico",
  "plaza_parque",
];
const OFFENDERS = ["1", "2", "3_o_mas", "no_sabe"];
const VIOLENCE = ["sin_violencia", "con_violencia", "con_arma"];
const TIME_BANDS = ["manana", "tarde", "noche"];
const DENOUNCED = ["si", "no", "en_tramite"];

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261222);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const int = (min, max) => Math.floor(rand() * (max - min + 1)) + min;

function snap(value) {
  return Math.round(value / SNAP_DEG) * SNAP_DEG;
}

function randomCoord() {
  // cluster around a few hotspots + some spread
  const hotspots = [
    { lat: -27.4512, lng: -58.9867, w: 0.28 },
    { lat: -27.4606, lng: -58.9839, w: 0.22 },
    { lat: -27.4475, lng: -59.02, w: 0.14 },
    { lat: -27.432, lng: -58.965, w: 0.1 },
    { lat: -27.483, lng: -59.01, w: 0.1 },
    { lat: -27.418, lng: -58.94, w: 0.08 },
    { lat: -27.505, lng: -58.95, w: 0.08 },
  ];
  let r = rand();
  let chosen = hotspots[hotspots.length - 1];
  for (const h of hotspots) {
    r -= h.w;
    if (r <= 0) {
      chosen = h;
      break;
    }
  }
  const lat = snap(chosen.lat + (rand() - 0.5) * 0.03);
  const lng = snap(chosen.lng + (rand() - 0.5) * 0.03);
  const clampedLat = Math.min(BBOX.latMax, Math.max(BBOX.latMin, lat));
  const clampedLng = Math.min(BBOX.lngMax, Math.max(BBOX.lngMin, lng));
  return { lat: snap(clampedLat), lng: snap(clampedLng) };
}

function daysAgo(n) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function buildReports(count) {
  const reports = [];
  for (let i = 0; i < count; i++) {
    const { lat, lng } = randomCoord();
    const crimeType = pick(CRIME_TYPES);
    const source = i < 12 ? "press" : "citizen";
    const statusRoll = rand();
    let status = "visible";
    if (statusRoll > 0.9) status = "pending";
    else if (statusRoll > 0.86) status = "hidden";

    const confirmations = status === "visible" ? int(0, 4) : int(0, 2);
    const flags = status === "pending" ? int(3, 6) : int(0, 2);

    reports.push({
      lat,
      lng,
      crime_type: crimeType,
      stolen_item: pick(STOLEN_ITEMS),
      modus: pick(MODI),
      place_type: pick(PLACE_TYPES),
      offenders: pick(OFFENDERS),
      violence: pick(VIOLENCE),
      occurred_on: daysAgo(int(0, 360)),
      time_band: pick(TIME_BANDS),
      denounced: pick(DENOUNCED),
      source,
      source_url: source === "press" ? `https://example.com/noticia/${i + 1}` : null,
      status,
      confirmations,
      flags,
      admin_note: "SEED: dato de prueba",
    });
  }
  return reports;
}

async function main() {
  const urlEnv = process.argv.find((a) => a.startsWith("--url-env="))?.slice("--url-env=".length) ?? "DATABASE_URL_OWNER";
  const force = process.argv.includes("--force");
  const allowNonDev = process.argv.includes("--allow-non-dev");
  const connectionString = process.env[urlEnv];

  if (!connectionString) {
    console.error(`Falta la variable de entorno ${urlEnv}. Completá tu .env local (ver .env.example).`);
    process.exit(1);
  }

  const sql = postgres(connectionString, { max: 1, onnotice: () => {} });
  try {
    const dbInfo = await sql`select current_database() as db, current_user as usr`;
    const { db, usr } = dbInfo[0];
    console.log(`Base: ${db} | Usuario: ${usr}`);

    const dbName = String(db);
    if (!allowNonDev && !/dev|test|local/i.test(dbName)) {
      throw new Error(
        `Rechazado: la base "${dbName}" no parece de desarrollo/test. Usa --allow-non-dev solo si estás 100% seguro.`,
      );
    }

    const existing = await sql`select count(*)::int as n from reports where admin_note = 'SEED: dato de prueba'`;
    const existingCount = existing[0].n;
    if (existingCount > 0 && !force) {
      console.log(`Ya existen ${existingCount} reportes seed. Reejecutá con --force para reemplazarlos.`);
      return;
    }

    const reports = buildReports(150);

    await sql.begin(async (tx) => {
      await tx`delete from report_votes where report_id in (select id from reports where admin_note = 'SEED: dato de prueba')`;
      await tx`delete from reports where admin_note = 'SEED: dato de prueba'`;

      for (const r of reports) {
        await tx`
          insert into reports (
            geom, crime_type, stolen_item, modus, place_type, offenders, violence,
            occurred_on, time_band, denounced, source, source_url, status,
            confirmations, flags, admin_note
          ) values (
            ST_SetSRID(ST_MakePoint(${r.lng}, ${r.lat}), 4326)::geography,
            ${r.crime_type}::crime_type,
            ${r.stolen_item}::stolen_item,
            ${r.modus}::modus,
            ${r.place_type}::place_type,
            ${r.offenders}::offenders_count,
            ${r.violence}::violence_level,
            ${r.occurred_on}::date,
            ${r.time_band}::time_band,
            ${r.denounced}::denounced_status,
            ${r.source}::report_source,
            ${r.source_url},
            ${r.status}::report_status,
            ${r.confirmations},
            ${r.flags},
            ${r.admin_note}
          )
        `;
      }
    });

    const total = await sql`select count(*)::int as n from reports`;
    const byStatus = await sql`select status, count(*)::int as n from reports group by status order by status`;
    console.log(`Seed OK: insertados ${reports.length} reportes de prueba.`);
    console.log(`Total en tabla reports: ${total[0].n}`);
    console.log(`Por estado: ${byStatus.map((r) => `${r.status}=${r.n}`).join(", ")}`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error("Error en seed:");
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
