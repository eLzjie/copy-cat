// Is this computer ready? node doctor.mjs [--install]
// --install adds playwright-core to ~/.copy-cat (about 10 MB). It installs nothing else and changes nothing else.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { args, HOME, launch, playwright } from "./lib.mjs";

if (args().install) { mkdirSync(HOME, { recursive: true }); spawnSync("npm", ["install", "--prefix", HOME, "--no-audit", "--no-fund", "playwright-core@1"], { stdio: "inherit", shell: process.platform === "win32" }); }
const node = Number(process.versions.node.split(".")[0]) >= 20;
let pw = true, chrome = false;
try { playwright(); } catch { pw = false; }
if (pw) { try { await (await launch()).close(); chrome = true; } catch { /* reported below */ } }
const rows = [[node, `Node ${process.versions.node}`, "needs 20 or newer: nodejs.org"], [pw, "Playwright (drives Chrome)", "run this again with --install"], [chrome, "Chrome or Edge", pw ? "install Google Chrome" : "checked after Playwright is in"]];
for (const [ok, name, fix] of rows) console.log(`${ok ? "ok " : "FIX"}  ${name}${ok ? "" : `: ${fix}`}`);
const bad = rows.filter(([ok]) => !ok).length;
console.log(bad ? `\n${bad} to fix. Teardowns from screenshots and pasted text work without it.` : "\nReady.");
process.exitCode = bad ? 1 : 0;
