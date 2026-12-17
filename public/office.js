import {
  $,
  root,
  dlg,
  esc as h,
  icon as i,
  img,
  logo,
  money,
  ref,
  btn as b,
  title,
  field as F,
  formData,
  modal,
  notify,
  api,
  bind,
} from "./utils.js";
let D,
  A,
  B,
  E,
  L,
  T,
  page = "Overview",
  search = "",
  from = "",
  until = "",
  party = "",
  acc = "",
  report = "Day book",
  draft,
  staff = "",
  service = "";
const kinds = (k) => E.filter((x) => x.kind === k),
  find = (id) => E.find((x) => x.id === +id),
  name = (id) => find(id)?.p.name || "",
  funds = () => ["Cash", "Bank", ...kinds("account").map((x) => x.p.name)];
const sum = (k, ls = L) =>
  ls.filter((l) => l.account === k).reduce((s, l) => s + l.cents, 0) / 100;
const invDue = (x) =>
  B
    ? x.p.balance
    : sum(
        "Receivable",
        L.filter((l) => l.invoice === x.id),
      );
const balance = (id) =>
  sum(
    "Receivable",
    L.filter((l) => l.customer === +id),
  );
const table = (cols, rows) =>
  `<div class="scroll"><table><thead><tr>${cols.map((t) => "<th>" + t + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("") || '<tr><td colspan="12">No records yet</td></tr>'}</tbody></table></div>`;
const view = (id) => b("view:" + id, ref(id), "text");
const row = (...a) => '<div class="row">' + a.join("") + "</div>";
const metricIcon = label=>({"Enquiries":"inbox","Bookings":"airplane","Collections today":"cash-stack","Expenses today":"receipt","Customer dues":"person-lines-fill","Supplier dues":"buildings","Monthly profit":"graph-up-arrow","Overdue":"clock-history","Cash":"wallet2"}[label]||"bank")
const metrics = (entries) =>
  '<div class="metrics">' +
  entries
    .map(([label, v, a]) =>
      b(
        a,
        i(metricIcon(label))+"<span>" + h(label) + "</span><strong>" + money(v) + "</strong>",
        "metric",
      ),
    )
    .join("") +
  "</div>";
const inRange = (e) =>
  (!from || e.day >= from) &&
  (!until || e.day <= until) &&
  (!staff || e.actor === staff) &&
  (!service || (e.p.service || find(e.p.invoice)?.p.service) === service);
const accounts = () => funds().map((k) => [k, sum("Funds/" + k), "fund:" + k]);
const profit = (ls) =>
  -sum("Sales", ls) -
  sum("Direct cost", ls) -
  sum("Other income", ls) -
  sum("Expense", ls);
const list = (items, extras = () => "", amount = true) =>
  table(
    [
      "Ref",
      "Date",
      "Type",
      "Customer / Details",
      ...(amount ? ["PKR"] : []),
      "Staff",
      "",
    ],
    items
      .slice()
      .reverse()
      .map((e) => [
        view(e.id),
        h(e.day),
        title(e.kind),
        h(
          name(e.p.customer) ||
            e.p.name ||
            e.p.category ||
            e.p.details ||
            e.p.service ||
            e.p.reason ||
            e.p.login ||
            "—",
        ),
        ...(amount ? [e.p.amount ? money(e.p.amount) : "—"] : []),
        h(e.actor),
        extras(e),
      ]),
  );
const login = () =>
  (root.innerHTML = `<div class="login"><div>${logo}<h2>Office sign in</h2><p>Reservations and accounts</p><form id="login">${F("login", "Username") + F("password", "Password", "password")}<button>Sign in →</button></form><a href="/">← Back to the website</a></div></div>`);
async function load() {
  try {
    D = await api("office");
  } catch (e) {
    if (e.status === 401) {
      dlg.close();
      return login();
    }
    throw e;
  }
  A = D.user.role === "Admin";
  B = D.user.role === "Reservations";
  E = D.items;
  L = D.journal;
  T = D.today;
  render();
}
function deskSummary(){
 const pending=kinds("enquiry").map(e=>({e,f:kinds("followup").filter(x=>+x.p.enquiry===e.id).at(-1)?.p}))
 .filter(({e,f})=>f?.status!=="Closed"&&!kinds("booking").some(v=>+v.p.enquiry===e.id))
 .sort((a,b)=>(a.f?.next||"9999").localeCompare(b.f?.next||"9999")||b.e.id-a.e.id)
 const queue='<div class="insight"><div class="insight-head"><h3>Open enquiries</h3>'+b('page:Enquiries','View all →','text')+'</div>'+
 (pending.length?pending.slice(0,4).map(({e,f})=>b('view:'+e.id,i("chat-left-text")+'<span>'+h(e.p.name)+'<small>'+h(e.p.service)+'</small></span><em>'+h(f?.next||f?.status||'New')+'</em>','nexttask')).join(''):'<p>All caught up. New travel requests will appear here.</p>')+'</div>'
 const journal=new Map(E.map(e=>[e.id,e]))
 const days=Array.from({length:7},(_,j)=>{
   const date=new Date(T+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+j-6)
   const day=date.toISOString().slice(0,10),label=date.toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'})
   const funds=L.filter(l=>{const e=journal.get(l.id);return e.day===day&&l.account.startsWith('Funds/')&&!['transfer','opening'].includes(e.kind)&&!(e.kind==='reverse'&&journal.get(+e.p.event)?.kind==='transfer')})
   const total=sign=>funds.filter(l=>l.cents*sign>0).reduce((s,l)=>s+l.cents*sign,0)/100
   return {label,day,ins:B?kinds('enquiry').filter(e=>e.day===day).length:total(1),outs:B?kinds('booking').filter(e=>e.day===day).length:total(-1)}
 })
 const max=Math.max(1,...days.flatMap(x=>[x.ins,x.outs]))
 const key1=B?'Enquiries':'Money in',key2=B?'Bookings':'Money out'
 const totals=['ins','outs'].map((k,j)=>'<span>'+(j?key2:key1)+' <b>'+money(days.reduce((n,d)=>n+d[k],0))+'</b></span>').join('')
 const chart='<div class="insight"><div class="insight-head"><h3>'+(B?'Reservation activity':'Cash flow · PKR')+'</h3><span>Last 7 days</span></div><div class="legend">'+totals+'</div><div class="week">'+days.map(d=>'<button data-do="daily:'+d.day+'" title="'+d.day+' · '+key1+' '+money(d.ins)+' · '+key2+' '+money(d.outs)+'"><span><b style="height:'+d.ins*100/max+'%"></b><b style="height:'+d.outs*100/max+'%"></b></span>'+d.label+'</button>').join('')+'</div></div>'
 return '<div class="desk-grid">'+chart+queue+'</div>'
}
function render() {
  const menu = [
    ["Overview", "grid"],
    ["Enquiries", "inbox"],
    ["Customers", "people"],
    ["Bookings", "airplane"],
    ["Invoices", "receipt"],
    ...(!B
      ? [
          ["Accounts", "wallet2"],
          ["Ledger", "journal"],
          ["Reports", "bar-chart"],
          ["Adjustments", "arrow-counterclockwise"],
        ]
      : []),
    ...(A
      ? [
          ["Website", "globe"],
          ["Staff", "person-lock"],
          ["Audit", "clock-history"],
        ]
      : []),
  ];
  root.innerHTML = `<aside>${logo}<div>${menu.map(([t, ic]) => b("page:" + t, i(ic) + t, t === page ? "sel" : "")).join("")}</div>${b("logout", i("box-arrow-left") + "Sign out")}</aside><div class="work"><div class="heading"><div><small>Time Travel &nbsp; / &nbsp; Office</small><h2>${page}</h2></div><div class="accountmenu">${b("refresh",i("arrow-clockwise")+'<span class="sr">Refresh</span>',"soft")}${b("password", i("person-circle") + h(D.user.login) + " · " + D.user.role, "soft")}</div></div><div id="actions" class="row"></div><div id="filters" class="row"></div><div id="result"></div></div>`;
  const actions = {
    Overview: [
      ...(!B ? ["receipt", "expense"] : []),
      ...(A || B ? ["quote", "booking"] : []),
      "customer",
    ],
    Enquiries: A || B ? ["followup", "quote"] : [],
    Customers: ["customer", ...(A ? ["opening"] : [])],
    Bookings: A || B ? ["quote", "booking", "pnr"] : [],
    Invoices: B
      ? []
      : ["invoice", "receipt", "allocate", "cost", "supplierPayment"],
    Accounts: [
      "income",
      "expense",
      "transfer",
      "reconcile",
      "closeDay",
      ...(A ? ["account", "opening", "reopen"] : []),
    ],
    Adjustments: [
      "request",
      ...(A ? ["approve", "supplierCredit", "reverse"] : []),
    ],
  };
  $("#actions").innerHTML =
    (actions[page] || [])
      .map((k) => b("new:" + k, i("plus-lg") + title(k)))
      .join("") +
    (["Reports", "Ledger"].includes(page)
      ? b("print", "Print / PDF", "soft") + b("export", "Excel", "soft")
      : "");
  let filters = "";
  if (["Reports", "Ledger"].includes(page)) {
    filters =
      page === "Reports"
        ? F(
            "report",
            "Report",
            [
              "Day book",
              "Cash & bank",
              "Receivables",
              "Supplier dues",
              "Income & expenses",
              ...(A
                ? ["Profit & loss", "Booking margins", "Service margins"]
                : []),
            ],
            report,
          )
        : F("party", "Customer", opts("customer"), party);
    filters +=
      F("period", "Period", [
        "Custom",
        "Today",
        "This week",
        "This month",
        "This year",
      ]) +
      F("from", "From", "date", from, "") +
      F("until", "To", "date", until, "");
    if (page === "Reports")
      filters +=
        F("acc", "Account", [["", "All"], ...funds()], acc) +
        F(
          "staff",
          "Posted by",
          [["", "All"], ...new Set(E.map((e) => e.actor))],
          staff,
        ) +
        F(
          "service",
          "Service",
          [["", "All"], ...new Set(kinds("invoice").map((e) => e.p.service))],
          service,
        );
  } else if (!["Overview", "Website", "Staff"].includes(page))
    filters = F(
      "search",
      "Search records",
      "search",
      search,
      'placeholder="Name, phone, ref or note"',
    );
  $("#filters").innerHTML = filters;
  $("#filters").oninput = (e) => {
    const el = e.target,
      v = el.value;
    switch (el.name) {
      case "search":
        search = v;
        break;
      case "party":
        party = v;
        break;
      case "report":
        report = v;
        break;
      case "from":
        from = v;
        break;
      case "until":
        until = v;
        break;
      case "acc":
        acc = v;
        break;
      case "staff":
        staff = v;
        break;
      case "service":
        service = v;
        break;
      case "period": {
        let d = new Date(T);
        until = T;
        if (v === "This week")
          d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
        if (v === "This month") d.setUTCDate(1);
        if (v === "This year") d.setUTCMonth(0, 1);
        from = d.toISOString().slice(0, 10);
        if (v === "Custom") from = until = "";
        $("#filters [name=from]").value = from;
        $("#filters [name=until]").value = until;
        break;
      }
    }
    result();
  };
  result();
}
function result() {
  const match = (e) =>
    [ref(e.id), name(e.p.customer), JSON.stringify(e)]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());
  const select = (...ks) => E.filter((e) => ks.includes(e.kind) && match(e));
  const daily = L.filter((l) => find(l.id).day === T);
  let html = "";
  switch (page) {
    case "Overview":
      html =
        `<div class="welcome"><small>Time Travel · ${T}</small><h2>${B ? "Reservation desk" : "Daily overview · PKR"}</h2></div>` +
        metrics([
          ["Enquiries", kinds("enquiry").length, "page:Enquiries"],
          ["Bookings", kinds("booking").length, "page:Bookings"],
          ...(!B
            ? [
                [
                  "Collections today",
                  daily
                    .filter(
                      (l) =>
                        find(l.id).kind === "receipt" &&
                        l.account.startsWith("Funds/"),
                    )
                    .reduce((s, l) => s + l.cents / 100, 0),
                  "today:Day book",
                ],
                [
                  "Expenses today",
                  sum("Expense", daily),
                  "today:Income & expenses",
                ],
                ...accounts(),
                [
                  "Customer dues",
                  kinds("customer").reduce(
                    (s, e) => s + Math.max(0, balance(e.id)),
                    0,
                  ),
                  "report:Receivables",
                ],
                [
                  "Overdue",
                  kinds("invoice")
                    .filter((e) => e.p.due < T)
                    .reduce((s, e) => s + invDue(e), 0),
                  "report:Receivables",
                ],
                ["Supplier dues", -sum("Payable"), "report:Supplier dues"],
              ]
            : []),
          ...(A
            ? [
                [
                  "Monthly profit",
                  profit(
                    L.filter((l) => find(l.id).day.startsWith(T.slice(0, 7))),
                  ),
                  "month:Profit & loss",
                ],
              ]
            : []),
        ]) +
        deskSummary()+"<h3>Recent activity</h3>" +
        list(E.slice(-10));
      break;
    case "Enquiries":
      html = table(
        [
          "Request",
          "Received",
          "Name",
          "Phone",
          "Service",
          "Status",
          "Next action",
        ],
        select("enquiry")
          .reverse()
          .map((e) => {
            const f = kinds("followup")
              .filter((x) => +x.p.enquiry === e.id)
              .at(-1)?.p;
            return [
              view(e.id),
              e.day,
              h(e.p.name),
              h(e.p.phone),
              h(e.p.service),
              kinds("booking").some((x) => +x.p.enquiry === e.id)
                ? "Converted"
                : h(f?.status || "New") +
                  " " +
                  h(f?.assigned) +
                  " " +
                  h(f?.next),
              A || B
                ? row(
                    b("follow:" + e.id, "Update", "soft"),
                    b("lead:" + e.id, "Quote", "soft"),
                    e.p.service === "Review" && A
                      ? b("review:" + e.id, "Approve")
                      : "",
                  )
                : "",
            ];
          }),
      );
      break;
    case "Customers":
      html = table(
        [
          "ID",
          "Customer",
          "Phone",
          "Email",
          ...(!B ? ["Net due / credit", ""] : []),
        ],
        select("customer").map((e) => [
          view(e.id),
          h(e.p.name),
          h(e.p.phone),
          h(e.p.email),
          ...(!B
            ? [money(balance(e.id)), b("ledger:" + e.id, "Statement", "soft")]
            : []),
        ]),
      );
      break;
    case "Bookings":
      html = list(select("quote", "booking", "pnr"), (e) =>
        e.kind === "quote"
          ? kinds("booking").some((x) => +x.p.quote === e.id)
            ? "Converted"
            : A || B
              ? b("convert:" + e.id, "Book", "soft")
              : ""
          : e.kind === "booking"
            ? kinds("invoice").some((x) => +x.p.booking === e.id)
              ? "Invoiced"
              : B
                ? "Draft"
                : b("bill:" + e.id, "Post invoice", "soft")
            : "",
      );
      break;
    case "Invoices":
      html = table(
        [
          "Invoice",
          "Customer",
          "Service",
          "Due date",
          "Total",
          "Pending",
          "Status",
          "",
        ],
        select("invoice")
          .reverse()
          .map((e) => {
            const v = invDue(e);
            return [
              view(e.id),
              h(name(e.p.customer)),
              h(e.p.service),
              h(e.p.due),
              money(e.p.amount),
              v == null ? "—" : money(v),
              v == null
                ? "Restricted"
                : v === 0
                  ? "Paid"
                  : (e.p.due < T ? "Overdue · " : "") +
                    (v < e.p.amount ? "Partial" : "Unpaid"),
              v > 0 && !B ? b("pay:" + e.id, "Collect", "soft") : "",
            ];
          }),
      );
      break;
    case "Accounts":
      html =
        metrics(accounts()) +
        list(
          select(
            "income",
            "expense",
            "opening",
            "transfer",
            "receipt",
            "supplierPayment",
            "reconcile",
            "closeDay",
            "reopen",
            "reverse",
          ),
        );
      break;
    case "Adjustments":
      html = list(
        select("request", "approve", "supplierCredit", "reverse"),
        (e) =>
          e.kind === "request"
            ? kinds("approve").some((x) => +x.p.request === e.id)
              ? "Approved"
              : "Pending"
            : "",
      );
      break;
    case "Audit":
      html = list(E.filter(match));
      break;
    case "Ledger":
    case "Reports":
      html = reports();
      break;
    case "Staff":
      html = table(
        ["Login", "Role", "Status", ""],
        D.staff.map((x) => [
          h(x.login),
          h(x.role),
          x.enabled ? "Active" : "Disabled",
          b("staff:" + x.login, "Edit", "soft"),
        ]),
      );
      break;
    case "Website":
      editor();
      return;
  }
  $("#result").innerHTML = html;
}
function reports() {
  const ls = L.filter((l) => inRange(find(l.id)));
  const before = L.filter((l) => from && find(l.id).day < from);
  const titleBar = (t) =>
    `<h3>Time Travel · ${h(t)}</h3><p>${h(from || "Beginning")} — ${h(until || T)} · PKR</p>`;
  const statement = (k, filter, t) => {
    let total = sum(k, before.filter(filter)),
      start = total,
      dr = 0,
      cr = 0;
    const rows = ls
      .filter((l) => l.account === k && filter(l))
      .sort(
        (x, y) => find(x.id).day.localeCompare(find(y.id).day) || x.id - y.id,
      )
      .map((l) => {
        let e = find(l.id),
          n = l.cents / 100;
        total += n;
        dr += Math.max(n, 0);
        cr += Math.max(-n, 0);
        return [
          e.day,
          view(l.id),
          title(e.kind),
          h(
            e.p.category ||
              e.p.details ||
              e.p.reason ||
              e.p.note ||
              name(l.customer),
          ),
          n > 0 ? money(n) : "",
          n < 0 ? money(-n) : "",
          money(total),
        ];
      });
    return (
      titleBar(t) +
      table(
        ["Date", "Ref", "Entry", "Details", "Debit", "Credit", "Balance"],
        [
          ["", "", "Opening", "", "", "", money(start)],
          ...rows,
          ["", "", "Closing", "", "" + money(dr), money(cr), money(total)],
        ],
      )
    );
  };
  if (page === "Ledger")
    return party
      ? statement(
          "Receivable",
          (l) => l.customer === +party,
          name(party) + " · " + find(party).p.phone,
        )
      : "<p>Select a customer to view their statement.</p>";
  if (report === "Cash & bank")
    return (acc ? [acc] : funds())
      .map((a) => statement("Funds/" + a, () => true, a))
      .join("");
  const invoices = kinds("invoice").filter(inRange);
  let r = titleBar(report);
  if (report === "Receivables")
    return (
      r +
      table(
        ["Ref", "Customer", "Due date", "Due", "Age", "Reminder"],
        invoices
          .filter((e) => invDue(e) > 0)
          .map((e) => {
            let days = (Date.parse(T) - Date.parse(e.p.due)) / 86400000,
              c = find(e.p.customer);
            return [
              view(e.id),
              h(c.p.name),
              h(e.p.due),
              money(invDue(e)),
              days <= 0
                ? "Current"
                : days <= 30
                  ? "1–30"
                  : days <= 60
                    ? "31–60"
                    : days <= 90
                      ? "61–90"
                      : "90+",
              `<a target="_blank" rel="noopener" href="https://wa.me/${c.p.phone.replace(/\D/g, "").replace(/^0/, "92")}?text=${encodeURIComponent("Hello " + c.p.name + ", Time Travel invoice " + ref(e.id) + " has PKR " + money(invDue(e)) + " remaining. Please confirm your payment date.")}">WhatsApp ↗</a>`,
            ];
          }),
      )
    );
  if (report === "Supplier dues")
    return (
      r +
      table(
        ["Ref", "Supplier", "Due"],
        invoices.flatMap((e) =>
          [
            ...new Set(
              L.filter(
                (l) => l.invoice === e.id && l.account === "Payable",
              ).map((l) => l.supplier),
            ),
          ].map((t) => [
            view(e.id),
            h(t),
            money(
              -sum(
                "Payable",
                L.filter((l) => l.invoice === e.id && l.supplier === t),
              ),
            ),
          ]),
        ),
      )
    );
  if (report === "Profit & loss")
    return (
      r +
      table(
        ["Category", "PKR"],
        [
          ["Net sales", -sum("Sales", ls)],
          ["Direct costs", sum("Direct cost", ls)],
          ["Gross profit", -sum("Sales", ls) - sum("Direct cost", ls)],
          ["Other income", -sum("Other income", ls)],
          ["Expenses", sum("Expense", ls)],
          ["Net profit", profit(ls)],
        ].map(([x, y]) => [x, money(y)]),
      ) +
      "<p>Provisional where supplier costs are pending.</p>"
    );
  if (report.endsWith("margins")) {
    const groups =
      report === "Service margins"
        ? [...new Set(invoices.map((e) => e.p.service))]
        : invoices.map((e) => e.id);
    return (
      r +
      table(
        ["Booking / Service", "Sales", "Cost", "Margin"],
        groups.map((g) => {
          let group = invoices.filter((e) =>
              typeof g === "number" ? e.id === g : e.p.service === g,
            ),
            matched = L.filter((l) => group.some((e) => e.id === l.invoice)),
            pending = group.some(
              (e) =>
                !L.some(
                  (l) => l.invoice === e.id && l.account === "Direct cost",
                ) && e.p.cost !== "0",
            );
          return [
            typeof g === "number" ? view(g) : h(g),
            money(-sum("Sales", matched)),
            money(sum("Direct cost", matched)),
            pending ? "Cost pending" : money(profit(matched)),
          ];
        }),
      )
    );
  }
  return (
    r +
    table(
      ["Ref", "Date", "Type", "Account", "Party / Category", "Debit", "Credit"],
      ls
        .filter(
          (l) =>
            (report === "Day book" ||
              ["Expense", "Other income", "Sales", "Direct cost"].includes(
                l.account,
              )) &&
            (!acc || l.account === "Funds/" + acc),
        )
        .map((l) => {
          let e = find(l.id);
          return [
            view(e.id),
            e.day,
            title(e.kind),
            h(l.account),
            h(e.p.category || l.supplier || name(l.customer)),
            l.cents > 0 ? money(l.cents / 100) : "",
            l.cents < 0 ? money(-l.cents / 100) : "",
          ];
        }),
    )
  );
}

function opts(k, items = kinds(k)) {
  return [
    ["", "Select…"],
    ...items
      .slice()
      .reverse()
      .map((e) => [
        e.id,
        [
          ref(e.id),
          e.p.name || name(e.p.customer),
          e.p.phone || e.p.service || e.p.action,
          e.p.amount ? "PKR " + money(e.p.amount) : "",
        ]
          .filter(Boolean)
          .join(" · "),
      ]),
  ];
}
const optional = (n, t = title(n), v = "") => F(n, t, "text", v, "");
const amount = (n = "amount", t = "Amount · PKR", required = true) =>
  F(
    n,
    t,
    "number",
    "",
    (required ? 'required min=".01"' : 'min="0"') + ' step=".01"',
  );
const form = (id, body, t = "Save") =>
  `<form class="fields" id="${id}">${body}<button class="wide">${t}</button></form>`;
function entry(k, v = {}) {
  const sel = (n, required = true, items = kinds(n)) =>
    F(n, title(n), opts(n, items), v[n] || "", required ? "required" : "");
  const customer = sel("customer"),
    account = F("account", "Account", funds()),
    invoice = sel("invoice"),
    date = F("date", "Posting date", "date", T, 'required max="' + T + '"'),
    note = optional("note"),
    supplier = F("supplier", "Supplier name"),
    reason = F("reason", "Reason", "area");
  const pay =
    customer +
    sel("invoice", false) +
    optional("more", "More invoice IDs (numbers, comma separated)") +
    amount();
  const fields = {
    customer:
      F("name", "Full name", "text", v.name) +
      F("phone", "Phone", "tel", v.phone) +
      optional("email", "Email", v.email) +
      optional("address"),
    quote:
      sel("enquiry", false) +
      customer +
      F("service", "Service", "text", v.service) +
      F("valid", "Valid through", "date", T, 'required min="' + T + '"') +
      amount("amount", "Price before discount") +
      amount("discount", "Discount", false) +
      F(
        "details",
        "Itinerary, items, inclusions and exclusions",
        "area",
        v.details,
      ) +
      F("terms", "Terms", "area", D.site.terms),
    booking:
      sel(
        "quote",
        true,
        kinds("quote").filter(
          (e) => !kinds("booking").some((x) => +x.p.quote === e.id),
        ),
      ) +
      F(
        "approved",
        "Customer approved and availability verified",
        "checkbox",
        "yes",
      ),
    pnr: sel("booking") + F("pnr", "Issued ticket / PNR"),
    followup:
      sel("enquiry") +
      F("status", "Status", ["New", "Contacted", "Quoted", "Closed"]) +
      F("assigned", "Assigned to", ["booking", "admin", "accounts"]) +
      F("next", "Next follow-up", "date", "", ""),
    invoice:
      sel(
        "booking",
        true,
        kinds("booking").filter(
          (e) => !kinds("invoice").some((x) => +x.p.booking === e.id),
        ),
      ) +
      F("due", "Payment due", "date", T) +
      optional("supplier") +
      amount("cost", "Supplier cost (blank if pending)", false) +
      optional("bill", "Supplier bill ref"),
    cost: invoice + supplier + amount() + F("bill", "Supplier bill ref"),
    receipt:
      pay +
      account +
      optional("reference", "Payment reference") +
      '<p class="wide">Leave invoices blank to record an advance. Any excess stays on customer credit.</p>',
    allocate: pay,
    supplierPayment:
      invoice + supplier + account + amount() + optional("reference"),
    supplierCredit: invoice + supplier + amount() + reason,
    income:
      account +
      F("category", "Other income category") +
      amount() +
      '<p class="wide">Use Receipt for invoice payments.</p>',
    expense:
      account +
      F("category", "Expense category") +
      amount() +
      optional("payee"),
    transfer: account + F("to", "Transfer to", funds(), "Bank") + amount(),
    account: F("name", "New cash or bank account"),
    opening:
      sel("customer", false) +
      account +
      amount() +
      F("credit", "Customer credit", "checkbox", "yes", "") +
      '<p class="wide">Choose a customer for a ledger opening. Otherwise this will set an account opening.</p>',
    request:
      F("action", "Type", ["Refund", "Credit note"]) +
      customer +
      sel("invoice", false) +
      amount() +
      account +
      reason,
    approve:
      sel(
        "request",
        true,
        kinds("request").filter(
          (e) => !kinds("approve").some((x) => +x.p.request === e.id),
        ),
      ) +
      '<p class="wide">Verify the amount, account and customer in the original request before approving.</p>',
    reverse:
      F(
        "event",
        "Original posting",
        opts(
          "",
          E.filter((x) =>
            [
              "income",
              "expense",
              "transfer",
              "supplierPayment",
              "receipt",
            ].includes(x.kind),
          ),
        ),
      ) + reason,
    reconcile:
      account +
      F(
        "actual",
        "Count / statement balance",
        "number",
        "",
        'required step=".01"',
      ) +
      F("details", "Statement reference and discrepancy notes", "area"),
    closeDay: F("details", "Closing notes", "area"),
    reopen: reason,
  };
  const fin = [
    "invoice",
    "income",
    "expense",
    "receipt",
    "cost",
    "supplierPayment",
    "opening",
    "transfer",
    "reverse",
    "allocate",
    "approve",
    "supplierCredit",
    "closeDay",
    "reopen",
    "reconcile",
  ].includes(k);
  modal(
    title(k),
    form(
      "post",
      fields[k] +
        (fin ? date : "") +
        note +
        (fin
          ? F(
              "attachment",
              "Optional supporting document",
              "file",
              "",
              'accept="image/jpeg,image/png,image/webp,application/pdf"',
            )
          : ""),
      k === "approve" ? "Approve and post" : "Save " + title(k),
    ),
  );
  $("#post").dataset.kind = k;
  if (k === "receipt" || k === "allocate") {
    const c = $("#post [name=customer]"),
      iv = $("#post [name=invoice]");
    const refresh = () => {
      for (const option of iv.options)
        option.hidden = !!(
          option.value &&
          c.value &&
          +find(option.value).p.customer !== +c.value
        );
    };
    c.onchange = () => {
      iv.value = "";
      refresh();
    };
    refresh();
  }
  if (k === "customer")
    $("#post [name=phone]").oninput = (e) => {
      let x = kinds("customer").find(
        (c) =>
          c.p.phone.replace(/\D/g, "") === e.target.value.replace(/\D/g, ""),
      );
      if (x) notify("Existing customer: " + x.p.name + " · " + ref(x.id));
    };
}
function documentView(id) {
  const e = find(id),
    p = e.p,
    isReceipt = e.kind === "receipt",
    isInvoice = e.kind === "invoice";
  const hidden = [
    "cost",
    "bill",
    "supplier",
    "note",
    "attachment",
    "approved",
    "balance",
    "website",
  ];
  const privateView = !(isReceipt || isInvoice || e.kind === "quote");
  const cells = Object.entries(p)
    .filter(
      ([k, v]) => v !== "" && v != null && (privateView || !hidden.includes(k)),
    )
    .map(([k, v]) => [
      title(k),
      k === "attachment"
        ? `<a href="/api/file/${+v}" target="_blank">Open attachment</a>`
        : k === "customer"
          ? h(name(v)) + " · " + ref(v)
          : k === "legs" && Array.isArray(v)
            ? v
                .map((l) => h(l.from) + " → " + h(l.to) + " " + h(l.date))
                .join("<br>")
            : h(typeof v === "object" ? JSON.stringify(v) : v),
    ]);
  if (isReceipt) {
    const ls = L.filter((l) => l.customer === +p.customer && l.id < e.id);
    const prev = sum("Receivable", ls);
    cells.push(
      ["Previous net due", money(prev)],
      ["Amount received", money(p.amount)],
      ["Net due after receipt", money(prev - p.amount)],
    );
  }
  if (isInvoice && invDue(e) != null)
    cells.push(["Remaining PKR", money(invDue(e))]);
  modal(
    "Time Travel · " + ref(id),
    `<h3>${title(e.kind)} · ${e.day}</h3><p>${h(D.site.address)} ${h(D.site.phone)} · PKR</p>${table(["Field", "Details"], cells)}<p>${h(D.site.footer)}</p>${b("print", "Print / Save PDF")}`,
  );
}
function editor() {
  draft = structuredClone(D.draft || D.site);
  $("#result").innerHTML =
    `<div class="row">${F("group", "Content", ["General", ...Object.keys(draft).filter((k) => Array.isArray(draft[k]))]) + b("add", "Add item", "soft") + b("preview", "Preview", "soft") + b("draft", "Save draft", "soft") + b("publish", "Publish changes")}</div><p>Photo IDs are in PHOTOS.txt. Upload a JPEG, PNG or WebP up to 3 MB to replace a photo. Use a YYYY-MM-DD expiry on offers.</p><div id="blocks"></div>`;
  $("#result select").onchange = blocks;
  blocks();
}
const group = () => $("#result select").value;
function blocks() {
  const k = group(),
    general = k === "General";
  $("#blocks").innerHTML = (general ? [draft] : draft[k])
    .map(
      (obj, j) =>
        `<div class="block fields">${general ? "" : row(b("up:" + j, "↑", "soft"), b("down:" + j, "↓", "soft"), b("remove:" + j, "Remove", "soft")) + "<div></div>"}${Object.entries(
          obj,
        )
          .filter(([key, value]) => !Array.isArray(value))
          .map(
            ([key, value]) =>
              F(
                key,
                title(key),
                ["description", "details", "about", "intro", "terms"].includes(
                  key,
                )
                  ? "area"
                  : "text",
                value,
                `data-idx="${j}"`,
              ) +
              (["image", "logo"].includes(key)
                ? F(
                    "picture",
                    "Upload " + key,
                    "file",
                    "",
                    `data-idx="${j}" data-for="${key}" accept="image/jpeg,image/png,image/webp"`,
                  )
                : ""),
          )
          .join("")}</div>`,
    )
    .join("");
  $("#blocks").oninput = async (e) => {
    const el = e.target,
      o = general ? draft : draft[k][+el.dataset.idx];
    if (el.type === "file") {
      try {
        const id = await upload(el.files[0], true);
        o[el.dataset.for] = "file-" + id;
        blocks();
      } catch (e) {
        notify(e.message);
      }
    } else o[el.name] = el.value;
  };
}
async function upload(file, shared = false) {
  const data = new FormData();
  data.append("file", file);
  data.append("shared", shared);
  return (await api("upload", data)).id;
}
function go(t) {
  page = t;
  from = until = search = acc = staff = service = "";
  render();
  scrollTo(0, 0);
}
bind(
  async (a, k) => {
    if(a==="refresh"){if(page!=="Website"||confirm("Reload and discard any unsaved edits?"))await load();return}
    if(a==="daily"){
      if(B)modal(k,list(E.filter(e=>e.day===k&&["enquiry","booking"].includes(e.kind))))
      else{report="Day book";go("Reports");from=until=k;render()}
      return
    }
    if (a === "page") go(k);
    if (a === "logout") {
      await api("logout", {});
      sessionStorage.clear();
      location.reload();
    }
    if (a === "new") entry(k);
    if (a === "view") documentView(k);
    if (a === "follow") entry("followup", { enquiry: k });
    if (a === "lead") {
      const p = find(k).p,
        c = kinds("customer").find(
          (e) => e.p.phone.replace(/\D/g, "") === p.phone.replace(/\D/g, ""),
        );
      if (!c) {
        entry("customer", p);
        notify("Save this customer, then choose Quote again.");
      } else
        entry("quote", {
          customer: c.id,
          enquiry: k,
          service: p.service,
          details: Object.entries(p).filter(([key,value])=>value&&!["name","phone","email","website","consent","service"].includes(key)).map(([key,value])=>key==="legs"&&Array.isArray(value)?value.map(l=>l.from+" → "+l.to+" · "+l.date).join("\n"):key.replace(/([A-Z])/g," $1")+" · "+String(value)).join("\n")
        });
    }
    if (a === "convert") entry("booking", { quote: k });
    if (a === "bill") entry("invoice", { booking: k });
    if (a === "pay")
      entry("receipt", { invoice: k, customer: find(k).p.customer });
    if (a === "ledger") {
      party = k;
      go("Ledger");
    }
    if (["fund", "today", "month", "report"].includes(a)) {
      report = a === "fund" ? "Cash & bank" : k;
      go("Reports");
      if (a === "fund") acc = k;
      if (a === "today") from = until = T;
      if (a === "month") from = T.slice(0, 8) + "01";
      render();
    }
    if (a === "print") window.print();
    if (a === "export") {
      const rows = [
        ...document.querySelectorAll("#result h3,#result p,#result tr"),
      ].map((x) =>
        x.cells ? [...x.cells].map((y) => y.innerText) : [x.innerText],
      );
      const link = document.createElement("a");
      link.href = await api("export", { rows });
      link.download = "Time-Travel.xlsx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }
    if (a === "staff" || a === "password") {
      const x = D.staff.find((y) => y.login === k) || D.user,
        own = x.login === D.user.login;
      modal(
        "Access · " + x.login,
        form(
          "staff",
          F("login", "Login", "text", x.login, "readonly") +
            (own
              ? ""
              : F("role", "Role", ["Reservations", "Accounts"], x.role) +
                F(
                  "enabled",
                  "Enabled",
                  "checkbox",
                  "yes",
                  x.enabled ? "checked" : "",
                )) +
            F(
              "password",
              "New password (12+ characters)",
              "password",
              "",
              "minlength=12 " + (own ? "required" : ""),
            ),
        ),
      );
    }
    if (a === "review") {
      const p = find(k).p;
      if (!p.consent || !p.review) throw Error("Publication consent missing");
      const site = structuredClone(D.draft || D.site);
      if (
        !site.reviews.some(
          (x) => x.title === p.name && x.description === p.review,
        )
      )
        site.reviews.push({ title: p.name, description: p.review });
      await api("settings", { site, draft: true, key: crypto.randomUUID() });
      page = "Website";
      await load();
      notify("Review added to draft. Check before publishing.");
    }
    if (["up", "down", "remove", "add"].includes(a)) {
      const key = group(),
        arr = draft[key];
      if (!arr) throw Error("Choose a collection");
      const j = Number(k),
        n = j + (a === "up" ? -1 : 1);
      if (a === "add")
        arr.push({
          title: "",
          description: "",
          ...(!["reviews", "faq"].includes(key)
            ? { image: 0, details: "" }
            : {}),
          ...(["offers", "tours", "umrah"].includes(key)
            ? { price: "", days: "", departure: "", includes: "", excludes: "" }
            : {}),
          ...(key === "offers" ? { expiry: "" } : {}),
        });
      else if (a === "remove") arr.splice(j, 1);
      else if (arr[n]) [arr[j], arr[n]] = [arr[n], arr[j]];
      blocks();
    }
    if (a === "preview") {
      sessionStorage.preview = JSON.stringify(draft);
      window.open("/?preview", "_blank");
    }
    if (["publish", "draft"].includes(a)) {
      await api("settings", {
        site: draft,
        draft: a === "draft",
        key: crypto.randomUUID(),
      });
      await load();
      notify("Saved");
    }
  },
  async (f, p, key) => {
    if (f.id === "login") {
      await api("login", p);
      return load();
    }
    if (f.id === "post") {
      if (
        f.dataset.kind === "customer" &&
        kinds("customer").some(
          (c) => c.p.phone.replace(/\D/g, "") === p.phone.replace(/\D/g, ""),
        ) &&
        !confirm("This phone already exists. Create a separate customer?")
      )
        return;
      if (p.attachment?.size) p.attachment = await upload(p.attachment);
      else delete p.attachment;
      if (p.more) p.more = p.more.split(",").map(Number);
      const r = await api("post", { kind: f.dataset.kind, p, key });
      dlg.close();
      await load();
      notify("Saved " + ref(r.id));
      return;
    }
    if (f.id === "staff") {
      await api("staff", { ...p, key });
      dlg.close();
      await load();
    }
  },
);
await load();
