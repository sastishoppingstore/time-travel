export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" }).format(
    new Date(),
  );
export function check(ok, msg = "Invalid input") {
  if (!ok) throw Object.assign(Error(msg), { status: 400 });
}
function cents(n, zero = false) {
  check(
    /^\d{1,10}(\.\d{1,2})?$/.test(String(n)) && (zero || +n > 0),
    "Enter a valid amount",
  );
  return Math.round(+n * 100);
}
export const events = (q) =>
  q(
    "select id,kind,day::text,actor,payload as p,created from travel.events order by id",
  );
export const lines = (q) =>
  q(
    "select event_id as id,account,cents::float8 as cents,customer,invoice,supplier from travel.lines",
  );
export const allowed = {
  Reservations: ["customer", "quote", "booking", "followup", "pnr"],
  Accounts: [
    "customer",
    "invoice",
    "receipt",
    "expense",
    "income",
    "supplierPayment",
    "transfer",
    "request",
    "allocate",
    "reconcile",
    "cost",
    "opening",
    "closeDay",
  ],
  Admin: "*",
};
export function validateTrip(p) {
  check(typeof p.phone === "string" && typeof p.service === "string");
  check(
    p.name?.trim() &&
      /^[+0-9 ()-]{7,24}$/.test(p.phone) &&
      p.phone.replace(/\D/g, "").length >= 7,
    "Name and phone required",
  );
  const dateOK = d => typeof d==="string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && d>=today() && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d
  const positive = v=> Number.isInteger(Number(v)) && +v>0 && +v<=1000
  if(p.service==="Hotel booking") check(p.destination?.trim() && dateOK(p.checkIn) && dateOK(p.checkOut) && p.checkOut>p.checkIn && positive(p.rooms) && positive(p.guests),"Check your hotel dates, rooms and guests.")
  if(p.service==="Visa consultation") check(p.country?.trim() && p.nationality?.trim() && dateOK(p.departure) && positive(p.people),"Check your destination, nationality and date.")
  if(p.service==="Tour plan") check(p.destination?.trim() && /^\d{4}-(0[1-9]|1[0-2])$/.test(p.month) && p.month>=today().slice(0,7) && positive(p.days) && positive(p.people),"Check your destination, month and duration.")
  if(p.service==="Umrah") check(p.package && p.origin?.trim() && dateOK(p.departure) && positive(p.people),"Check your Umrah details.")
  if(p.service==="Group tickets") check(p.from?.trim() && p.to?.trim() && dateOK(p.departure) && positive(p.people) && +p.people>=2,"Check group size, route and date.")
  if (p.service === "Flights") {
    check(
      Array.isArray(p.legs) &&
        p.legs.length > 0 &&
        p.legs.length <= 6 &&
        +p.adults >= 1 &&
        +p.infants <= +p.adults,
      "Check passenger count and route",
    );
    let last = today();
    for (const l of p.legs) {
      check(
        l.from?.trim() &&
          l.to?.trim() &&
          l.from.trim().toLowerCase() !== l.to.trim().toLowerCase() &&
          l.date >= last &&
          Number.isFinite(Date.parse(l.date)),
        "Check your route and date order",
      );
      last = l.date;
    }
    if (p.trip === "Return") check(p.returnDate >= last, "Check return date");
  }
}
export async function post(q, user, kind, p, key) {
  const { role, login } = user;
  check(
    typeof key === "string" && key.length >= 10 && key.length < 120,
    "Missing request ID",
  );
  const dedup = login + ":" + key;
  const old = (
    await q("select id from travel.events where dedup=$1", [dedup])
  )[0];
  if (old) return old;
  check(
    role === "Admin" ||
      (role === "Public" ? kind === "enquiry" : allowed[role]?.includes(kind)),
    "Permission denied",
  );
  const day = p.date || today();
  check(
    /^\d{4}-\d\d-\d\d$/.test(day) && day <= today(),
    "Invalid posting date",
  );
  const all = kind === "enquiry" ? [] : await events(q);
  const get = (id, type) => {
    const r = all.find((x) => x.id === +id && x.kind === type);
    check(r, "Select a valid " + type);
    return r;
  };
  const unique = (type, k, v) =>
    check(
      !all.some((x) => x.kind === type && +x.p[k] === +v),
      "Already processed",
    );
  const accounts = [
    "Cash",
    "Bank",
    ...all.filter((x) => x.kind === "account").map((x) => x.p.name),
  ];
  const asset = (a) => {
    check(accounts.includes(a), "Invalid account");
    return "Funds/" + a;
  };
  const cust = (id) => get(id, "customer").id;
  let list = [],
    customer = null,
    invoice = null,
    supplier = null;
  function add(account, value) {
    if (value)
      list.push({ account, cents: value, customer, invoice, supplier });
  }
  function pair(a, b, n) {
    add(a, n);
    add(b, -n);
  }
  const balance = async (account, c, i = null, s = null) =>
    (await lines(q))
      .filter(
        (x) =>
          x.account === account &&
          x.customer === c &&
          x.invoice === i &&
          x.supplier === s,
      )
      .reduce((a, x) => a + x.cents, 0);
  const inv = (id) => {
    let r = get(id, "invoice");
    check(day >= r.day, "Invoice is dated later than posting");
    invoice = r.id;
    customer = cust(r.p.customer);
    return r;
  };
  switch (kind) {
    case "enquiry":
      validateTrip(p);
      break;
    case "followup":
      get(p.enquiry, "enquiry");
      break;
    case "customer":
      check(typeof p.phone === "string" && typeof p.name === "string");
      check(p.name?.trim() && p.phone?.trim(), "Name and phone required");
      break;
    case "quote":
      cust(p.customer);
      if (p.enquiry) get(p.enquiry, "enquiry");
      check(
        p.service && p.details && p.valid >= today(),
        "Enter service, itinerary and expiry",
      );
      check(
        cents(p.amount) > cents(p.discount || 0, true),
        "Discount too high",
      );
      break;
    case "booking": {
      const quote = get(p.quote, "quote");
      delete p.enquiry;
      check(
        quote.p.valid >= today() && p.approved,
        "Confirm an unexpired quote",
      );
      unique(kind, "quote", p.quote);
      if (quote.p.enquiry) {
        unique(kind, "enquiry", quote.p.enquiry);
        p.enquiry = quote.p.enquiry;
      }
      Object.assign(p, {
        customer: quote.p.customer,
        service: quote.p.service,
        details: quote.p.details,
        terms: quote.p.terms,
        amount:
          (cents(quote.p.amount) - cents(quote.p.discount || 0, true)) / 100,
      });
      break;
    }
    case "pnr":
      get(p.booking, "booking");
      check(p.pnr);
      break;
    case "invoice": {
      const b = get(p.booking, "booking");
      unique(kind, "booking", b.id);
      check(p.due >= day, "Check due date");
      customer = cust(b.p.customer);
      p.customer = customer;
      p.amount = b.p.amount;
      p.service = b.p.service;
      p.details = b.p.details;
      p.terms = b.p.terms;
      pair("Receivable", "Sales", cents(p.amount));
      if (p.cost) {
        supplier = p.supplier?.trim();
        check(supplier, "Supplier required");
        pair("Direct cost", "Payable", cents(p.cost, true));
      }
      break;
    }
    case "cost":
      inv(p.invoice);
      supplier = p.supplier?.trim();
      check(supplier);
      pair("Direct cost", "Payable", cents(p.amount));
      break;
    case "opening":
      check(role === "Admin", "Admin only");
      if (p.customer) {
        customer = cust(p.customer);
        unique(kind, "customer", customer);
        pair("Receivable", "Equity", cents(p.amount) * (p.credit ? -1 : 1));
      } else {
        unique(kind, "accountId", accounts.indexOf(p.account) + 1);
        p.accountId = accounts.indexOf(p.account) + 1;
        pair(asset(p.account), "Equity", cents(p.amount));
      }
      break;
    case "receipt":
    case "allocate": {
      check(!p.more || Array.isArray(p.more), "Invalid extra invoice IDs");
      customer = cust(p.customer);
      const n = cents(p.amount);
      if (kind === "allocate")
        check(
          n <= -(await balance("Receivable", customer)),
          "Insufficient advance",
        );
      add(kind === "receipt" ? asset(p.account) : "Receivable", n);
      let left = n;
      for (const id of new Set(
        [p.invoice, ...(p.more || [])].filter(Boolean).map(Number),
      )) {
        inv(id);
        check(customer === +p.customer, "Invoice belongs to another customer");
        const part = Math.min(
          left,
          Math.max(0, await balance("Receivable", customer, invoice)),
        );
        add("Receivable", -part);
        left -= part;
      }
      invoice = null;
      if (kind === "allocate") check(!left, "Amount exceeds selected dues");
      add("Receivable", -left);
      break;
    }
    case "supplierPayment":
    case "supplierCredit": {
      inv(p.invoice);
      supplier = p.supplier?.trim();
      const n = cents(p.amount);
      check(
        n <= -(await balance("Payable", customer, invoice, supplier)),
        "Exceeds supplier due",
      );
      pair(
        "Payable",
        kind === "supplierPayment" ? asset(p.account) : "Direct cost",
        n,
      );
      break;
    }
    case "income":
      pair(asset(p.account), "Other income", cents(p.amount));
      break;
    case "expense":
      pair("Expense", asset(p.account), cents(p.amount));
      break;
    case "transfer":
      check(p.account !== p.to, "Choose different accounts");
      pair(asset(p.to), asset(p.account), cents(p.amount));
      break;
    case "account":
      check(
        !p.name?.includes(":") &&
          p.name?.trim() &&
          !accounts.includes(p.name) &&
          p.name.length < 60,
        "Choose a new account name",
      );
      break;
    case "request":
      check(["Refund", "Credit note"].includes(p.action));
      check(p.reason?.trim());
      cents(p.amount);
      cust(p.customer);
      if (p.action === "Credit note") {
        inv(p.invoice);
        check(customer === +p.customer);
      }
      break;
    case "approve": {
      const r = get(p.request, "request");
      unique("approve", "request", r.id);
      const a = r.p,
        n = cents(a.amount);
      customer = cust(a.customer);
      Object.assign(p, {
        reason: a.reason,
        amount: a.amount,
        customer,
        action: a.action,
      });
      if (a.action === "Credit note") {
        inv(a.invoice);
        check(
          n <= -(await balance("Sales", customer, invoice)),
          "Exceeds sale",
        );
        const due = Math.max(0, await balance("Receivable", customer, invoice));
        add("Sales", n);
        add("Receivable", -Math.min(n, due));
        invoice = null;
        add("Receivable", -Math.max(0, n - due));
      } else {
        check(
          n <= -(await balance("Receivable", customer)),
          "Refund exceeds credit",
        );
        pair("Receivable", asset(a.account), n);
      }
      break;
    }
    case "reverse": {
      const r = all.find((x) => x.id === +p.event);
      check(
        r &&
          [
            "income",
            "expense",
            "transfer",
            "supplierPayment",
            "receipt",
          ].includes(r.kind) &&
          p.reason?.trim(),
        "Select eligible transaction and enter reason",
      );
      unique(kind, "event", r.id);
      list = (await lines(q))
        .filter((x) => x.id === r.id)
        .map((x) => ({ ...x, cents: -x.cents }));
      check(
        !list.some(
          (x) =>
            x.account === "Receivable" &&
            !x.invoice &&
            x.cents > 0 &&
            all.some(
              (e) => e.id > r.id && ["allocate", "approve"].includes(e.kind),
            ),
        ),
        "Review applied credit before reversal",
      );
      break;
    }
    case "reconcile": {
      const account = asset(p.account);
      check(Number.isFinite(Number(p.actual)), "Enter counted balance");
      p.expected =
        (await lines(q))
          .filter(
            (l) =>
              l.account === account &&
              all.find((e) => e.id === l.id).day <= day,
          )
          .reduce((t, l) => t + l.cents, 0) / 100;
      p.difference = Number((Number(p.actual) - p.expected).toFixed(2));
      break;
    }
    case "closeDay":
    case "reopen":
    case "edit":
    case "access":
      break;
    default:
      check(false, "Unknown action");
  }
  if (list.length || kind === "closeDay") {
    const closed = new Set();
    for (const e of all) {
      if (e.kind === "closeDay") closed.add(e.day);
      if (e.kind === "reopen") closed.delete(e.day);
    }
    check(
      ![...closed].some((d) => day <= d),
      "Period closed. Admin must reopen.",
    );
  }
  check(list.reduce((s, x) => s + x.cents, 0) === 0, "Unbalanced entry");
  const { id } = (
    await q(
      "insert into travel.events(kind,actor,day,payload,dedup) values($1,$2,$3,$4,$5) returning id",
      [kind, login, day, JSON.stringify(p), dedup],
    )
  )[0];
  for (const l of list)
    await q("insert into travel.lines values($1,$2,$3,$4,$5,$6)", [
      id,
      l.account,
      l.cents,
      l.customer,
      kind === "invoice" ? id : l.invoice,
      l.supplier,
    ]);
  return { id };
}
