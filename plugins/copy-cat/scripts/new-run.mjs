// Starts a run: node new-run.mjs "<name>"
// Makes copycat/<date>-<name>/ with brief.md (what was decided), status.md (where it is) and ads.json (for ad notes).
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, die, isMain, PLUGIN, slug, today } from "./lib.mjs";

export function newRun(name, { dir = "copycat" } = {}) {
  if (!name || !slug(name)) die('Name the run: new-run.mjs "dentist whitening offer"');
  const out = join(dir, `${today()}-${slug(name)}`);
  if (existsSync(out)) die(`${out} already exists.`);
  cpSync(join(PLUGIN, "templates", "run"), out, { recursive: true });
  for (const f of readdirSync(out).filter((x) => x.endsWith(".md"))) writeFileSync(join(out, f), readFileSync(join(out, f), "utf8").replaceAll("{{name}}", name).replaceAll("{{date}}", today()));
  console.log(out);
  return out;
}

if (isMain(import.meta)) newRun(args()._[0]);
