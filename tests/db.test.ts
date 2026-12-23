import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";

const ownerUrl = process.env.DATABASE_URL_OWNER_TEST;
const appUrl = process.env.DATABASE_URL_TEST;
const hasDb = Boolean(ownerUrl && appUrl);

const describeDb = hasDb ? describe : describe.skip;

const owner = postgres(ownerUrl, { max: 1, onnotice: () => {} });
const app = postgres(appUrl, { max: 1, onnotice: () => {} });

const marker = "TEST:F2.6";

async function clean() {
  await owner`delete from report_votes where report_id in (select id from reports where admin_note = ${marker})`;
  await owner`delete from reports where admin_note = ${marker}`;
  await owner`delete from admin_audit_log where new_data->>'marker' = ${marker} or old_data->>'marker' = ${marker}`;
  await owner`delete from admin_sessions where admin_id in (select id from admin_users where email like 'test-f26-%@example.com')`;
  await owner`delete from admin_users where email like 'test-f26-%@example.com'`;
}

beforeAll(async () => {
  await clean();
});

afterAll(async () => {
  await clean();
  await owner.end({ timeout: 5 });
  await app.end({ timeout: 5 });
});

describeDb("DB F2.6", () => {
  it("mapa_app no puede modificar ni borrar admin_audit_log", async () => {
    const [user] = await owner`
      insert into admin_users (email, password_hash)
      values ('test-f26-audit@example.com', 'hash')
      returning id
    `;

    const [log] = await owner`
      insert into admin_audit_log (actor, action, table_name, record_id, new_data)
      values (${user.id}::uuid, 'create', 'reports', 'r1', ${owner.json({ marker })})
      returning id
    `;

    await expect(
      app`update admin_audit_log set action = 'tampered' where id = ${log.id}`,
    ).rejects.toThrow(/permission denied|permiso denegado/i);

    await expect(
      app`delete from admin_audit_log where id = ${log.id}`,
    ).rejects.toThrow(/permission denied|permiso denegado/i);

    const [stillThere] = await owner`
      select action from admin_audit_log where id = ${log.id}
    `;
    expect(stillThere.action).toBe("create");
  });

  it("trigger de votos cuenta y pasa a pending al alcanzar umbral", async () => {
    await owner`update app_settings set flag_threshold = 3 where id = true`;

    const [report] = await owner`
      insert into reports (
        geom, crime_type, stolen_item, modus, place_type, offenders, violence,
        occurred_on, time_band, denounced, source, status, admin_note
      ) values (
        ST_SetSRID(ST_MakePoint(-58.9839, -27.4606), 4326)::geography,
        'robo_persona', 'celular', 'a_pie', 'via_publica', '1', 'sin_violencia',
        ((now() at time zone 'America/Argentina/Buenos_Aires')::date),
        'noche', 'no', 'citizen', 'visible', ${marker}
      )
      returning id, confirmations, flags, status
    `;

    expect(report.confirmations).toBe(0);
    expect(report.flags).toBe(0);
    expect(report.status).toBe("visible");

    await app`
      insert into report_votes (report_id, kind, voter_hash)
      values (${report.id}::uuid, 'confirm', 'h-confirm-1')
    `;

    let [r] = await owner`
      select confirmations, flags, status from reports where id = ${report.id}::uuid
    `;
    expect(r).toEqual({ confirmations: 1, flags: 0, status: "visible" });

    await app`
      insert into report_votes (report_id, kind, voter_hash)
      values (${report.id}::uuid, 'flag', 'h-flag-1')
    `;
    await app`
      insert into report_votes (report_id, kind, voter_hash)
      values (${report.id}::uuid, 'flag', 'h-flag-2')
    `;

    [r] = await owner`
      select confirmations, flags, status from reports where id = ${report.id}::uuid
    `;
    expect(r).toEqual({ confirmations: 1, flags: 2, status: "visible" });

    await app`
      insert into report_votes (report_id, kind, voter_hash)
      values (${report.id}::uuid, 'flag', 'h-flag-3')
    `;

    [r] = await owner`
      select confirmations, flags, status from reports where id = ${report.id}::uuid
    `;
    expect(r).toEqual({ confirmations: 1, flags: 3, status: "pending" });
  });

  it("reports_in_range filtra por dias/tipo/franja/violencia y solo visibles", async () => {
    await owner`delete from report_votes where report_id in (select id from reports where admin_note = ${marker})`;
    await owner`delete from reports where admin_note = ${marker}`;

    const [today] = await owner`
      select (now() at time zone 'America/Argentina/Buenos_Aires')::date::text as d
    `;
    const todayDate = today.d;

    const insert = async (overrides) => {
      const r = {
        lat: -27.4606,
        lng: -58.9839,
        crime_type: "robo_persona",
        stolen_item: "celular",
        modus: "a_pie",
        place_type: "via_publica",
        offenders: "1",
        violence: "sin_violencia",
        occurred_on: todayDate,
        time_band: "noche",
        denounced: "no",
        source: "citizen",
        status: "visible",
        ...overrides,
      };
      const [row] = await owner`
        insert into reports (
          geom, crime_type, stolen_item, modus, place_type, offenders, violence,
          occurred_on, time_band, denounced, source, status, admin_note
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
          ${r.status}::report_status,
          ${marker}
        ) returning id
      `;
      return row.id;
    };

    const keep = await insert({});
    await insert({ occurred_on: "2000-01-01" }); // old
    await insert({ crime_type: "comercio" }); // wrong type
    await insert({ time_band: "manana" }); // wrong band
    await insert({ violence: "con_arma" }); // wrong violence
    await insert({ status: "pending" }); // not visible
    await insert({ status: "hidden" }); // not visible

    const rows = await app`
      select id from reports_in_range(
        30,
        array['robo_persona']::crime_type[],
        'noche'::time_band,
        'sin_violencia'::violence_level
      )
      where id in (select id from reports where admin_note = ${marker})
    `;

    expect(rows.map((r) => r.id)).toEqual([keep]);
  });

  it("public_reports no expone columnas sensibles", async () => {
    const cols = await owner`
      select column_name
      from information_schema.columns
      where table_schema = 'public' and table_name = 'public_reports'
      order by ordinal_position
    `;
    const names = cols.map((c) => c.column_name);

    expect(names).not.toContain("reporter_hash");
    expect(names).not.toContain("admin_note");
    expect(names).not.toContain("created_by");
    expect(names).not.toContain("updated_by");
    expect(names).not.toContain("geom");

    expect(names).not.toContain("contact_email");

    // expected public shape (no reporter_hash/admin_note/created_by/updated_by/geom)
    expect(names).toEqual([
      "id",
      "lat",
      "lng",
      "crime_type",
      "stolen_item",
      "modus",
      "place_type",
      "offenders",
      "violence",
      "occurred_on",
      "time_band",
      "denounced",
      "source",
      "source_url",
      "confirmations",
      "weight",
    ]);
  });
});
