import { tx, hash, close } from "./db.js";
import { randomBytes } from "node:crypto";
const pw = randomBytes(16).toString("base64url");
await tx(async (q) => {
  if (
    !(
      await q(
        "update travel.staff set hash=$1 where login=$2 returning login",
        [hash(pw), process.argv[2]],
      )
    ).length
  )
    throw Error("Choose admin, booking or accounts");
  await q("delete from travel.sessions where login=$1", [process.argv[2]]);
});
console.log("Temporary password:", pw);
await close();
