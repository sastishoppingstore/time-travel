import { mkdtempSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
const dir = mkdtempSync(join(tmpdir(), "tt-backup-"));
try {
  for (const mode of ["original", "restore"]) {
    if (mode === "restore")
      cpSync(join(dir, "original"), join(dir, "restore"), { recursive: true });
    const code = `import {tx,close} from './db.js';import {post,events,lines} from './ledger.js'
 if(process.env.MODE==='original')await tx(q=>post(q,{login:'admin',role:'Admin'},'income',{amount:'12.34',account:'Cash'},'backup-test-key'))
 if((await tx(events)).length!==1||(await tx(lines))[0].cents!==1234)throw Error('Restore failed')
 await close()`;
    execFileSync(process.execPath, ["--input-type=module", "-e", code], {
      env: {
        ...process.env,
        MODE: mode,
        VERCEL: "",
        DATABASE_URL: "",
        DATA_DIR: join(dir, mode),
      },
    });
  }
  console.log("Backup restore verified");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
