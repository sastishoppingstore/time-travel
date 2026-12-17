import express from "express";
import helmet from "helmet";
import multer from "multer";
import { rateLimit } from "express-rate-limit";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { tx, hash, digest } from "./db.js";
import { post, check, events, lines, today } from "./ledger.js";
import ExcelJS from "exceljs";
const app = express(),
  wrap = (fn) => async (req, res) => {
    let result = await tx((q) => fn(q, req, res));
    if (!res.headersSent) res.json(result);
  };
const upload = multer({ limits: { fileSize: 3000000 } });
if (process.env.VERCEL) app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "img-src": ["'self'", "data:"],
        "upgrade-insecure-requests": null,
      },
    },
    strictTransportSecurity: false,
  }),
  express.json({ limit: "400kb" }),
);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && req.get("x-travel") !== "1")
    return res.sendStatus(403);
  next();
});
const settings = async (q, name = "site") =>
  (await q("select value from travel.settings where name=$1", [name]))[0]
    ?.value;
const save = (q, k, v) =>
  q(
    "insert into travel.settings values($1,$2) on conflict(name) do update set value=excluded.value",
    [k, JSON.stringify(v)],
  );
const token = (req) =>
  digest(req.headers.cookie?.match(/(?:^|; )tt=([a-f0-9]+)/)?.[1] || "");
async function auth(q, req) {
  const u = (
    await q(
      "select login,role from travel.sessions join travel.staff using(login) where enabled and token=$1 and expires>now()",
      [token(req)],
    )
  )[0];
  if (!u) throw Object.assign(Error("Please sign in"), { status: 401 });
  return u;
}
const admin = (u) => check(u.role === "Admin", "Admin only");
const limit = () =>
  rateLimit({
    windowMs: 600000,
    limit: 30,
    handler: (req, res) =>
      res.status(429).json({ error: "Please wait before trying again." }),
  });
app.get(
  "/api/site",
  wrap(async (q) => {
    let site = await settings(q);
    site.offers = site.offers.filter((x) => x.expiry >= today());
    return { site, today: today() };
  }),
);
app.post(
  "/api/enquiry",
  limit(),
  wrap((q, req) => {
    const { key, p } = req.body;
    check(JSON.stringify(p).length < 6000 && !p.website && !p.date);
    return post(q, { role: "Public", login: "visitor" }, "enquiry", p, key);
  }),
);
app.post(
  "/api/login",
  limit(),
  wrap(async (q, req, res) => {
    const { login, password } = req.body;
    const u = (
      await q("select * from travel.staff where login=$1 and enabled", [login])
    )[0];
    const h = hash(String(password), u?.hash.split(":")[0]);
    check(
      u && timingSafeEqual(Buffer.from(h), Buffer.from(u.hash)),
      "Invalid login",
    );
    const t = randomBytes(32).toString("hex");
    await q("delete from travel.sessions where expires<=now()");
    await q(
      "insert into travel.sessions values($1,$2,now()+interval '8 hours')",
      [digest(t), login],
    );
    res.cookie("tt", t, {
      httpOnly: true,
      sameSite: "strict",
      secure: !!process.env.VERCEL || req.secure,
      maxAge: 28800000,
    });
    return { ok: true };
  }),
);
app.post(
  "/api/logout",
  wrap(async (q, req, res) => {
    await q("delete from travel.sessions where token=$1", [token(req)]);
    res.clearCookie("tt");
    return { ok: true };
  }),
);
app.get(
  "/api/office",
  wrap(async (q, req) => {
    const u = await auth(q, req),
      a = u.role === "Admin",
      b = u.role === "Reservations";
    let items = await events(q),
      journal = await lines(q);
    if (b) {
      items = items
        .filter((e) =>
          [
            "customer",
            "enquiry",
            "followup",
            "quote",
            "booking",
            "pnr",
            "invoice",
          ].includes(e.kind),
        )
        .map((e) => {
          if (e.kind === "invoice") {
            const { customer, amount, booking, due, service } = e.p;
            return {
              ...e,
              p: {
                customer,
                amount,
                booking,
                due,
                service,
                balance:
                  e.actor === u.login ||
                  items.find((x) => x.id === +booking)?.actor === u.login
                    ? journal
                        .filter(
                          (l) =>
                            l.invoice === e.id && l.account === "Receivable",
                        )
                        .reduce((s, l) => s + l.cents, 0) / 100
                    : null,
              },
            };
          }
          return e;
        });
      journal = [];
    }
    return {
      user: u,
      items,
      journal,
      today: today(),
      site: await settings(q),
      draft: a ? await settings(q, "draft") : null,
      staff: a
        ? await q("select login,role,enabled from travel.staff order by login")
        : [],
    };
  }),
);
app.post(
  "/api/post",
  wrap(async (q, req) => {
    const u = await auth(q, req),
      { kind, p, key } = req.body;
    check(
      !["access", "edit", "enquiry"].includes(kind) &&
        JSON.stringify(p).length < 24000,
    );
    return post(q, u, kind, p, key);
  }),
);
app.post(
  "/api/settings",
  wrap(async (q, req) => {
    const u = await auth(q, req);
    admin(u);
    const { site, key, draft } = req.body,
      old = await settings(q);
    for (const [k, v] of Object.entries(old))
      check(
        Array.isArray(v) ? Array.isArray(site[k]) : typeof site[k] === "string",
        "Check field " + k,
      );
    check(
      site.hero.length && site.hero.every((x) => x.title && String(x.image)),
      "Keep a hero photo",
    );
    await save(q, draft ? "draft" : "site", site);
    if (!draft) await q("delete from travel.settings where name='draft'");
    return post(
      q,
      u,
      "edit",
      { details: draft ? "Draft saved" : "Website published" },
      key,
    );
  }),
);
app.post(
  "/api/staff",
  wrap(async (q, req) => {
    const u = await auth(q, req),
      { login, password, role, enabled, key } = req.body;
    if (login !== u.login) {
      admin(u);
      check(["Accounts", "Reservations"].includes(role));
      await q(
        "update travel.staff set role=$1,enabled=$2 where login=$3 and role!='Admin'",
        [role, !!enabled, login],
      );
    }
    if (password) {
      check(password.length >= 12, "Use at least 12 characters");
      await q("update travel.staff set hash=$1 where login=$2", [
        hash(password),
        login,
      ]);
    }
    await q("delete from travel.sessions where login=$1", [login]);
    return post(q, u, "access", { login, role, enabled }, key);
  }),
);
app.post(
  "/api/upload",
  upload.single("file"),
  wrap(async (q, req) => {
    const u = await auth(q, req),
      shared = req.body.shared === "true";
    if (shared) admin(u);
    else check(u.role !== "Reservations");
    const f = req.file;
    check(
      f &&
        [
          "image/jpeg",
          "image/png",
          "image/webp",
          ...(!shared ? ["application/pdf"] : []),
        ].includes(f.mimetype),
      "JPEG, PNG, WebP or private PDF only",
    );
    return (
      await q(
        "insert into travel.files(media,bytes,shared) values($1,$2,$3) returning id",
        [f.mimetype, f.buffer, shared],
      )
    )[0];
  }),
);
app.get(
  "/api/file/:id",
  wrap(async (q, req, res) => {
    const f = (
      await q("select * from travel.files where id=$1", [req.params.id])
    )[0];
    check(f);
    if (!f.shared) check((await auth(q, req)).role !== "Reservations");
    res.type(f.media).send(Buffer.from(f.bytes));
  }),
);
app.post("/api/export", async (req, res) => {
  const u = await tx((q) => auth(q, req));
  check(u.role !== "Reservations");
  const w = new ExcelJS.Workbook(),
    s = w.addWorksheet("Time Travel");
  for (const r of req.body.rows) s.addRow(r.map((v) => String(v)));
  s.columns.forEach((c) => (c.width = 26));
  s.getRow(1).font = { bold: true };
  res
    .attachment("Time-Travel.xlsx")
    .send(Buffer.from(await w.xlsx.writeBuffer()));
});
app.use("/scene", express.static("node_modules/three/build"));
app.use(express.static("public"));
app.get("/office", (req, res) =>
  res
    .set("X-Robots-Tag", "noindex")
    .sendFile("public/office.html", { root: process.cwd() }),
);
app.get("/blog/:slug", (req, res) =>
  res.sendFile("public/index.html", { root: process.cwd() }),
);
app.get(
  "/sitemap.xml",
  wrap(async (q, req, res) => {
    const site = await settings(q),
      origin =
        site.domain.match(/^https:\/\/[\w.-]+$/)?.[0] ||
        "http://localhost:3000";
    res
      .type("xml")
      .send(
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          ["/", ...site.blog.map((_, i) => "/blog/" + i)]
            .map((x) => "<url><loc>" + origin + x + "</loc></url>")
            .join("") +
          "</urlset>",
      );
  }),
);
app.use((err, req, res, next) => {
  if (!err.status) console.error(err.message);
  res
    .status(err.status || 400)
    .json({
      error: err.status
        ? err.message
        : "Unable to complete. Check input and try again.",
    });
});
if (!process.env.VERCEL)
  app.listen(process.env.PORT || 3000, "127.0.0.1", () =>
    console.log(
      "Time Travel running at http://127.0.0.1:" + (process.env.PORT || 3000),
    ),
  );
export default app;
