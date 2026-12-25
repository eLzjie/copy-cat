// Did any of their words, names or files end up in ours?
//   node originality.mjs --source <their text.md or folder> [--source ...] --draft <our file or folder> [--draft ...] [--names "Acme, Jane Doe"] [--host acme.com]
// Copying a structure is fine. Copying sentences, names, pictures and logos isn't. This compares every sentence of ours
// with everything of theirs and stops on long shared runs of words. Exits 1 if it finds something.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { args, die, isMain } from "./lib.mjs";

const TEXT = new Set([".md", ".txt", ".html", ".htm", ".tsx", ".jsx", ".ts", ".js", ".mjs", ".vue", ".svelte", ".astro", ".json", ".liquid", ".php", ".csv"]);
export function files(path) {
  if (!existsSync(path)) die(`Nothing at ${path}`);
  if (statSync(path).isFile()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((e) => (/^(node_modules|\.git|\.next|dist|build|out)$/.test(e.name) ? [] : e.isDirectory() ? files(join(path, e.name)) : TEXT.has(extname(e.name).toLowerCase()) ? [join(path, e.name)] : []));
}

/** The words a person would read, from a page, a component or plain text. */
export function prose(text, ext = ".md") {
  let s = text;
  if (ext !== ".md" && ext !== ".txt") s = s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "\n").replace(/className=(?:"[^"]*"|\{[^}]*\})|class="[^"]*"|\b(?:src|href|id|style|d|viewBox)=(?:"[^"]*"|\{[^}]*\})/g, " ").replace(/<\/?(?:em|strong|b|i|span|a|mark|u|small|br)\b[^>]*>/gi, " ").replace(/<[^>]+>/g, "\n");
  return s.replace(/&(?:rsquo|lsquo|#39|apos);/g, "'").replace(/&amp;/g, "&").replace(/&\w+;/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
}
export const words = (s) => s.toLowerCase().replace(/'/g, "").match(/[\p{L}\p{N}]+/gu) || [];
export const sentences = (s) => s.split(/(?<=[.!?])\s+|\n+|["“”]\s*[:,;]|`/).map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => words(x).length >= 4);

// Phrases everyone uses. They don't count as anyone's words.
const COMMON = ["money back guarantee", "terms and conditions", "terms of service", "privacy policy", "all rights reserved", "frequently asked questions", "add to cart", "sign up for free", "no credit card required", "cancel any time", "unsubscribe at any time", "you can unsubscribe", "by clicking", "message and data rates may apply", "reply stop to opt out", "reply stop to unsubscribe", "consent is not a condition of purchase", "free shipping on orders over", "check your inbox", "get started for free", "how does it work", "we will get back to you"].map((p) => words(p).join(" "));

export function compare(theirs, ours, { run = 7, share = 0.6 } = {}) {
  const source = words(theirs), grams = new Set(), at = new Map();
  for (let i = 0; i + 4 <= source.length; i++) { const g = source.slice(i, i + 4).join(" "); grams.add(g); at.has(g) ? at.get(g).push(i) : at.set(g, [i]); }
  const found = [];
  for (const line of sentences(ours)) {
    const w = words(line);
    let shared = 0, longest = 0, where = 0;
    for (let i = 0; i + 4 <= w.length; i++) {
      const g = w.slice(i, i + 4).join(" ");
      if (!grams.has(g)) continue;
      shared++;
      for (const s of at.get(g).slice(0, 40)) { let n = 4; while (i + n < w.length && w[i + n] === source[s + n]) n++; if (n > longest) { longest = n; where = i; } }
    }
    const part = w.slice(where, where + longest).join(" "), ratio = w.length >= 6 ? shared / (w.length - 3) : 0;
    if (longest && COMMON.some((c) => part.includes(c) && words(c).length >= longest - 3)) continue;
    if (longest >= run || (w.length >= 6 && ratio >= share)) found.push({ line, same: part, longest, share: Math.round(ratio * 100) });
  }
  return found;
}

export function traces(raw, { names = [], hosts = [] } = {}) {
  const out = [];
  for (const n of names.filter(Boolean)) { const m = raw.match(new RegExp(`(?<![\\p{L}\\p{N}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "giu")); if (m) out.push(`the name "${n}" (${m.length}x)`); }
  for (const h of hosts.filter(Boolean)) { const m = raw.match(new RegExp(`https?:\\/\\/[^\\s"')]*${h.replace(/\./g, "\\.")}[^\\s"')]*`, "gi")); if (m) out.push(`files or links on ${h}: ${[...new Set(m)].slice(0, 3).join(", ")}`); }
  return out;
}

if (isMain(import.meta)) {
  const o = args(), list = (v) => [].concat(v ?? []).filter((x) => x !== true);
  if (!list(o.source).length || !list(o.draft).length) die('node originality.mjs --source <theirs> --draft <ours> [--names "Acme, Jane Doe"] [--host acme.com]');
  const theirs = list(o.source).flatMap(files).filter((f) => [".md", ".txt", ".html"].includes(extname(f))).map((f) => prose(readFileSync(f, "utf8").replace(/^(Source|Captured|Their words).*$/gm, ""), extname(f))).join("\n\n");
  const split = (v) => list(v).flatMap((x) => x.split(",")).map((x) => x.trim());
  let bad = 0, read = 0;
  for (const f of list(o.draft).flatMap(files)) {
    const raw = readFileSync(f, "utf8"), text = prose(raw, extname(f)), same = compare(theirs, text), left = traces(raw, { names: split(o.names), hosts: split(o.host) });
    read += sentences(text).length;
    if (!same.length && !left.length) continue;
    console.log(`\n${f}`);
    for (const s of same) console.log(`  rewrite: "${s.line.slice(0, 160)}"\n           ${s.longest} words in a row are theirs: "${s.same.slice(0, 120)}"`);
    for (const t of left) console.log(`  remove:  ${t}`);
    bad += same.length + left.length;
  }
  if (!read) die("Found no sentences in the draft. Is that the right file?");
  console.log(bad ? `\n${bad} to fix. Start each line again from its job in the beat sheet, not from their sentence.` : `${read} sentences checked. Nothing of theirs in ours.`);
  process.exitCode = bad ? 1 : 0;
}
