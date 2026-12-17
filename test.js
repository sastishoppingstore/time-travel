import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { post, lines, events, today } from "./ledger.js";
process.env.DATA_DIR = "memory://";
delete process.env.DATABASE_URL;
const { tx, close } = await import("./db.js");
const send = async (kind, p = {}, role = "Admin", key = randomUUID()) =>
  (await tx((q) => post(q, { login: role, role }, kind, p, key))).id;
const total = async (a) =>
  (await tx(lines))
    .filter((x) => x.account === a)
    .reduce((s, l) => s + l.cents, 0) / 100;
let customer, invoice;
test("duplicate request creates one enquiry and no financial entries", async () => {
  const key = randomUUID(),
    p = {
      name: "Sample",
      phone: "00000000",
      service: "Flights",
      trip: "Return",
      adults: 1,
      infants: 0,
      legs: [{ from: "Lahore", to: "Jeddah", date: today() }],
      returnDate: today(),
    };
  assert.equal(
    await send("enquiry", p, "Public", key),
    await send("enquiry", p, "Public", key),
  );
  assert.equal((await tx(events)).length, 1);
  assert.equal((await tx(lines)).length, 0);
});
test("quote conversion, supplier cost and partial collection", async () => {
  customer = await send("customer", { name: "Sample", phone: "00000000" });
  const quote = await send(
    "quote",
    {
      customer,
      valid: today(),
      details: "LHE to JED",
      service: "Flights",
      amount: 100000,
    },
    "Reservations",
  );
  const booking = await send(
    "booking",
    { quote, approved: true },
    "Reservations",
  );
  await assert.rejects(send("booking", { quote, approved: true }));
  invoice = await send(
    "invoice",
    { booking, cost: 85000, supplier: "A", due: today() },
    "Accounts",
  );
  await assert.rejects(send("invoice", { booking, due: today() }));
  for (const [account, amount] of [
    ["Cash", 40000],
    ["Bank", 20000],
  ])
    await send("receipt", { customer, invoice, amount, account }, "Accounts");
  await send("expense", { account: "Cash", amount: 3000 });
  assert.deepEqual(
    await Promise.all(
      [
        "Receivable",
        "Payable",
        "Funds/Cash",
        "Funds/Bank",
        "Sales",
        "Direct cost",
        "Expense",
      ].map(total),
    ),
    [40000, -85000, 37000, 20000, -100000, 85000, 3000],
  );
});
test("transfers and settlements do not inflate profit", async () => {
  await send("transfer", { account: "Cash", to: "Bank", amount: 10000 });
  assert.equal(await total("Funds/Cash"), 27000);
  assert.equal(await total("Funds/Bank"), 30000);
  await send("receipt", { invoice, customer, amount: 40000, account: "Bank" });
  assert.equal(await total("Receivable"), 0);
  assert.equal(
    -(await total("Sales")) -
      (await total("Direct cost")) -
      (await total("Expense")),
    12000,
  );
});
test("advance and credit allocation, refund approval and permissions", async () => {
  await send("receipt", { customer, account: "Cash", amount: 5000 });
  const quote = await send("quote", {
    customer,
    valid: today(),
    service: "Flight",
    details: "test",
    amount: 8000,
  });
  const booking = await send("booking", { quote, approved: 1 });
  const inv = await send("invoice", { booking, due: today() });
  await send("allocate", { invoice: inv, customer, amount: 5000 });
  assert.equal(await total("Receivable"), 3000);
  assert.equal(await total("Funds/Cash"), 32000);
  const request = await send(
    "request",
    {
      action: "Credit note",
      reason: "Cancel",
      amount: 8000,
      invoice: inv,
      customer,
    },
    "Accounts",
  );
  await assert.rejects(send("approve", { request }, "Accounts"));
  await send("approve", { request });
  const refund = await send(
    "request",
    {
      action: "Refund",
      reason: "Cancel",
      amount: 5000,
      account: "Cash",
      customer,
    },
    "Accounts",
  );
  await send("approve", { request: refund });
  await assert.rejects(send("approve", { request: refund }));
  assert.equal(await total("Receivable"), 0);
  assert.equal(await total("Funds/Cash"), 27000);
  await assert.rejects(
    send("receipt", { customer, amount: 7, account: "Cash" }, "Reservations"),
  );
  assert.equal(
    (await tx(lines)).reduce((s, l) => s + l.cents, 0),
    0,
  );
});
test("closed periods and reversals", async () => {
  const event = await send("expense", { amount: "7.50", account: "Bank" });
  await send("closeDay");
  await assert.rejects(send("income", { amount: 12, account: "Bank" }));
  await send("reopen");
  await send("reverse", { event, reason: "test" });
  assert.equal(await total("Expense"), 3000);
});
test.after(close);

test("booking widget validates hotel, visa, tour and group details",async()=>{
 const {validateTrip}=await import('./ledger.js')
 const p={name:"Demo",phone:"00000000",destination:"Dubai",people:"3",departure:today()}
 const hotel={...p,service:"Hotel booking",rooms:1,guests:3,checkIn:today(),checkOut:"2099-01-01"}
 assert.doesNotThrow(()=>validateTrip(hotel))
 assert.throws(()=>validateTrip({...hotel,checkOut:today()}))
 assert.throws(()=>validateTrip({...p,service:"Visa consultation"}))
 assert.doesNotThrow(()=>validateTrip({...p,service:"Visa consultation",country:"UAE",nationality:"Pakistani"}))
 assert.throws(()=>validateTrip({...p,service:"Tour plan",month:"2020-01",days:4}))
 assert.throws(()=>validateTrip({...p,service:"Group tickets",from:"LHE",to:"DXB",people:"1"}))
})
