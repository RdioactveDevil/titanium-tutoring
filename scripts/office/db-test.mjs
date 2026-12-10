// Starts a throwaway Postgres 16, applies supabase/migrations, runs the SQL
// tests in supabase/tests/office, and tears the cluster down.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pgBin = process.env.PG_BIN || "/usr/lib/postgresql/16/bin";
const asRoot = process.getuid?.() === 0;

function run(bin, args, opts = {}) {
  const cmd = path.join(pgBin, bin);
  if (asRoot) {
    return execFileSync("runuser", ["-u", "postgres", "--", cmd, ...args], { stdio: "pipe", ...opts });
  }
  return execFileSync(cmd, args, { stdio: "pipe", ...opts });
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function sqlFiles(dir, pattern) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => pattern.test(f))
    .sort()
    .map((f) => path.join(dir, f));
}

// Replace `-- @include <repo-relative path>` lines with that file's contents.
function expandIncludes(sql) {
  return sql.replace(/^-- @include (.+?)\s*$/gm, (_, rel) =>
    fs.readFileSync(path.join(root, rel), "utf8"),
  );
}

async function main() {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "office-pg-"));
  const sockDir = fs.mkdtempSync(path.join(os.tmpdir(), "office-pgsock-"));
  if (asRoot) {
    execFileSync("chown", ["-R", "postgres", dataDir, sockDir]);
  }
  const port = await freePort();
  let started = false;
  let client;
  let failed = false;

  try {
    run("initdb", ["-D", dataDir, "-U", "postgres", "--auth=trust", "-E", "UTF8"]);
    run("pg_ctl", [
      "-D", dataDir, "-w", "-l", path.join(dataDir, "server.log"),
      "-o", `-p ${port} -k ${sockDir} -c listen_addresses=127.0.0.1 -c fsync=off`,
      "start",
    ]);
    started = true;

    client = new pg.Client({ host: "127.0.0.1", port, user: "postgres", database: "postgres" });
    await client.connect();

    const stubs = path.join(root, "supabase/tests/office/_stubs.sql");
    await client.query(fs.readFileSync(stubs, "utf8"));

    for (const file of sqlFiles(path.join(root, "supabase/migrations"), /\.sql$/)) {
      try {
        await client.query(fs.readFileSync(file, "utf8"));
      } catch (err) {
        throw new Error(`migration ${path.basename(file)}: ${err.message}`);
      }
    }

    for (const file of sqlFiles(path.join(root, "supabase/tests/office"), /^[0-9].*\.sql$/)) {
      const name = path.basename(file);
      try {
        const sql = expandIncludes(fs.readFileSync(file, "utf8"));
        await client.query("begin");
        await client.query(sql);
        console.log(`${name} ok`);
      } catch (err) {
        throw new Error(`${name} FAILED: ${err.message}`);
      } finally {
        await client.query("rollback").catch(() => {});
      }
    }
  } catch (err) {
    failed = true;
    console.error(err.message);
  } finally {
    if (client) await client.end().catch(() => {});
    if (started) {
      try { run("pg_ctl", ["-D", dataDir, "-m", "immediate", "stop"]); } catch {}
    }
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(sockDir, { recursive: true, force: true });
  }
  process.exit(failed ? 1 : 0);
}

main();
