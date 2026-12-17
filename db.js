import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { randomBytes, scryptSync, createHash } from "node:crypto";
import { site } from "./content.js";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
export const hash = (s, salt = randomBytes(16).toString("hex")) =>
  salt + ":" + scryptSync(s, salt, 64).toString("hex");
export const dir = process.env.DATA_DIR || ".data";
const remote = process.env.DATABASE_URL;
if (!remote && process.env.VERCEL)
  throw Error("Configure DATABASE_URL and migrate before launching");
let db;
if (remote) {
  const { Pool } = await import("pg");
  db = new Pool({ connectionString: remote, max: 3, connectionTimeoutMillis: 15000, idleTimeoutMillis: 10000, allowExitOnIdle: true });
} else {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dir !== "memory://") mkdirSync(dir, { recursive: true, mode: 0o700 });
  db = new PGlite(dir);
}
export const close = () => (remote ? db.end() : db.close());
export const tx = async (fn) => {
  const run = (c) =>
    fn(async (sql, params = []) => (await c.query(sql, params)).rows);
  if (!remote) return db.transaction(run);
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    await c.query("select pg_advisory_xact_lock(182846)");
    let data = await run(c);
    await c.query("COMMIT");
    return data;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
};
if (!remote || process.env.MIGRATE) {
  const sql = readFileSync("schema.sql", "utf8");
  if (remote) await db.query(sql);
  else await db.exec(sql);
  await tx(async (q) => {
    await q(
      "insert into travel.settings values('site',$1) on conflict do nothing",
      [JSON.stringify(site)],
    );
    if (!(await q("select login from travel.staff")).length) {
      const creds = {};
      for (const [user, role] of Object.entries({
        admin: "Admin",
        booking: "Reservations",
        accounts: "Accounts",
      })) {
        const pw = randomBytes(14).toString("base64url");
        creds[user] = pw;
        await q("insert into travel.staff(login,role,hash) values($1,$2,$3)", [
          user,
          role,
          hash(pw),
        ]);
      }
      if (dir !== "memory://") {
        mkdirSync(dir, { recursive: true, mode: 0o700 });
        writeFileSync(
          dir + "/initial-logins.json",
          JSON.stringify(creds, null, 2),
          { mode: 0o600 },
        );
        console.log(
          "Initial passwords saved in " +
            dir +
            "/initial-logins.json. Change at first use.",
        );
      }
    }
  });
}
