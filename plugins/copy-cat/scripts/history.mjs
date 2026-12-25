// What a page kept and what it changed, from the Wayback Machine: node history.mjs <url> --out <folder> [--years 2] [--points 8]
// A headline, price or offer that survives a year of edits is better evidence than anyone's opinion of it.
// Writes history.md and history.json. Only public snapshots; a page that is drawn by scripts may come back empty.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, die, isMain, web } from "./lib.mjs";

// The tests point this at a local copy.
const ARCHIVE = process.env.COPY_CAT_ARCHIVE || "https://web.archive.org";
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', mdash: ", ", ndash: "-", hellip: "..." };
const plain = (h) => h.replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&(\w+);/g, (m, n) => ENT[n] ?? m).replace(/\s+/g, " ").trim();

export function readSnapshot(html) {
  const tag = (re, n = 1) => [...html.matchAll(re)].map((m) => plain(m[n])).filter((s) => s.length > 1);
  const text = plain(html);
  return {
    title: tag(/<title[^>]*>([\s\S]*?)<\/title>/gi)[0] || "",
    headline: tag(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)[0] || "",
    sections: tag(/<h2[^>]*>([\s\S]*?)<\/h2>/gi).slice(0, 12),
    buttons: [...new Set([...tag(/<button[^>]*>([\s\S]*?)<\/button>/gi), ...tag(/<a[^>]*class="[^"]*(?:btn|button|cta)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi)])].filter((s) => s.length < 50).slice(0, 8),
    prices: [...new Set(text.match(/[$€£₱]\s?\d[\d,.]*\d/g) || [])].slice(0, 10),
    words: text.split(" ").length,
  };
}

/** Evenly spaced snapshots, always with the first and the last. */
export function spread(list, n) {
  if (list.length <= n) return list;
  return [...new Set(Array.from({ length: n }, (_, i) => Math.round((i * (list.length - 1)) / (n - 1))))].map((i) => list[i]);
}

const day = (ts) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
export function lifetimes(points, key) {
  const found = new Map();
  for (const p of points) for (const v of [].concat(p[key]).filter(Boolean)) { const f = found.get(v) || { value: v, first: p.date, last: p.date, seen: 0 }; f.last = p.date; f.seen++; found.set(v, f); }
  return [...found.values()].map((f) => ({ ...f, days: Math.round((new Date(f.last) - new Date(f.first)) / 864e5), now: f.last === points.at(-1)?.date })).sort((a, b) => b.days - a.days || b.seen - a.seen);
}

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { "user-agent": "copy-cat page history (one person's research)" } });
      if (r.ok) return await r.text();
      throw new Error(`answered ${r.status}`);
    } catch (e) { if (i === tries) throw e; await new Promise((ok) => setTimeout(ok, 1500 * i)); }
  }
}

export async function history(url, out, { years = 2, points = 8 } = {}) {
  const from = `${new Date().getFullYear() - years}${String(new Date().getMonth() + 1).padStart(2, "0")}01`;
  const raw = await get(`${ARCHIVE}/cdx/search/cdx?url=${encodeURIComponent(url)}&output=json&fl=timestamp,digest&filter=statuscode:200&collapse=digest&from=${from}&limit=4000`)
    .catch((e) => { throw new Error(`The Wayback Machine didn't answer (${e.message}). It's often busy: try again in a few minutes.`); });
  const rows = raw.trim() ? JSON.parse(raw).slice(1).map(([ts]) => ts) : [];
  if (!rows.length) return { url, points: [] };
  const list = [];
  for (const ts of spread(rows, points)) { // one at a time: it's a free public service
    try { list.push({ date: day(ts), link: `https://web.archive.org/web/${ts}/${url}`, ...readSnapshot(await get(`${ARCHIVE}/web/${ts}id_/${url}`)) }); } catch { /* skip a snapshot that won't load */ }
  }
  const result = { url, versions: rows.length, points: list, kept: { headlines: lifetimes(list, "headline"), buttons: lifetimes(list, "buttons"), prices: lifetimes(list, "prices"), sections: lifetimes(list, "sections").slice(0, 15) } };
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "history.json"), JSON.stringify(result, null, 2));
  const table = (rows2) => (rows2.length ? `| Text | First seen | Last seen | Days | Still there |\n|---|---|---|---|---|\n${rows2.slice(0, 10).map((r) => `| ${r.value.replace(/\|/g, "/").slice(0, 120)} | ${r.first} | ${r.last} | ${r.days} | ${r.now ? "yes" : "no"} |`).join("\n")}` : "None found.");
  writeFileSync(join(out, "history.md"), `# Page history: ${url}\n\n${rows.length} saved versions since ${from.slice(0, 4)}, ${list.length} read. The longer something stayed, the more likely it earns its place. A date is when a snapshot saw it, not the day it changed.\n\n## Headlines\n\n${table(result.kept.headlines)}\n\n## Buttons\n\n${table(result.kept.buttons)}\n\n## Prices\n\n${table(result.kept.prices)}\n\n## Section headings\n\n${table(result.kept.sections)}\n\n## Snapshots\n\n${list.map((p) => `- [${p.date}](${p.link}): ${p.headline || p.title || "(no text: the page is drawn by scripts)"}`).join("\n")}\n`);
  return result;
}

if (isMain(import.meta)) {
  const o = args();
  if (!o._[0] || !o.out) die("node history.mjs <url> --out <folder> [--years 2] [--points 8]");
  await history(web(o._[0]), o.out, { years: Number(o.years) || 2, points: Number(o.points) || 8 }).then((h) => {
    if (!h.points.length) { console.log("No saved versions of this page. Try its home page."); return; }
    console.log(`${h.versions} versions, ${h.points.length} read, ${h.points[0].date} to ${h.points.at(-1).date}`);
    for (const x of h.kept.headlines.slice(0, 4)) console.log(`  ${String(x.days).padStart(4)} days ${x.now ? "(still up)" : "          "} ${x.value.slice(0, 100)}`);
    console.log(`Saved in ${o.out}`);
  }, (e) => die(e.message));
}
