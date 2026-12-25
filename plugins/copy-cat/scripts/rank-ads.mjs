// Ranks the ads you noted down by how long they've been running: node rank-ads.mjs <ads.json> [--out ads.md]
// Nobody outside the account can see what an ad earns. But people stop paying for ads that lose, so time running and the
// number of versions made of one idea are the best public signs that it works. Signs, not proof.
// ads.json is a list: { "advertiser", "started": "2026-08-01", "seen": "2026-12-25", "active": true, "versions": 3,
//   "format", "angle", "hook", "offer", "cta", "landing", "link", "note" }. Only advertiser, started and hook are needed.
import { readFileSync, writeFileSync } from "node:fs";
import { args, die, isMain, today } from "./lib.mjs";

const DAY = 864e5;
export function rank(ads, now = today()) {
  return ads.map((a, i) => {
    const start = Date.parse(a.started), end = Date.parse(a.active === false ? a.stopped || a.seen || now : a.seen || now);
    if (!a.advertiser || !a.hook || Number.isNaN(start)) throw new Error(`Ad ${i + 1} needs an advertiser, a hook and a start date like 2026-08-01.`);
    if (end < start) throw new Error(`Ad ${i + 1} (${a.advertiser}) ends before it starts.`);
    const days = Math.round((end - start) / DAY), versions = Math.max(1, Number(a.versions) || 1);
    const sign = days >= 90 || (days >= 45 && versions >= 3) ? "strong" : days >= 30 || (days >= 14 && versions >= 3) ? "fair" : "too early";
    return { ...a, days, versions, sign, score: Math.round(days * (1 + Math.log2(versions) / 2)) };
  }).sort((a, b) => b.score - a.score);
}

/** What the lasting ads have in common, against the ones that are too new to say. */
export function patterns(ranked, key) {
  const map = new Map();
  for (const a of ranked) if (a[key]) { const g = map.get(a[key]) || { value: a[key], ads: 0, lasting: 0, who: new Set(), days: 0 }; g.ads++; g.days = Math.max(g.days, a.days); g.who.add(a.advertiser); if (a.sign !== "too early") g.lasting++; map.set(a[key], g); }
  return [...map.values()].map((g) => ({ ...g, who: g.who.size })).sort((a, b) => b.lasting - a.lasting || b.who - a.who || b.days - a.days);
}

const cell = (s) => String(s ?? "").replace(/\|/g, "/").replace(/\s+/g, " ").trim();
export function report(ranked) {
  const lasting = ranked.filter((a) => a.sign !== "too early").length, advertisers = new Set(ranked.map((a) => a.advertiser)).size;
  const table = (key) => { const rows = patterns(ranked, key); return rows.length ? `| ${key} | ads | lasting | advertisers | longest |\n|---|---|---|---|---|\n${rows.slice(0, 8).map((r) => `| ${cell(r.value)} | ${r.ads} | ${r.lasting} | ${r.who} | ${r.days} days |`).join("\n")}` : "Not noted."; };
  return `# Ads, by staying power\n\n${ranked.length} ads from ${advertisers} advertisers. ${lasting} have run long enough to mean something. Running time is a sign that an ad pays, not proof: big brands also run ads that lose.\n\n| # | Advertiser | Hook | Format | Days | Versions | Sign |\n|---|---|---|---|---|---|---|\n${ranked.map((a, i) => `| ${i + 1} | ${cell(a.advertiser)} | ${a.link ? `[${cell(a.hook).slice(0, 90)}](${a.link})` : cell(a.hook).slice(0, 90)} | ${cell(a.format)} | ${a.days} | ${a.versions} | ${a.sign} |`).join("\n")}\n\n## What lasts\n\nAn angle that several advertisers keep paying for is better evidence than one that a single brand runs.\n\n${table("angle")}\n\n${table("format")}\n\n${table("offer")}\n`;
}

if (isMain(import.meta)) {
  const o = args();
  if (!o._[0]) die("node rank-ads.mjs <ads.json> [--out ads.md]");
  try {
    const ranked = rank(JSON.parse(readFileSync(o._[0], "utf8"))), text = report(ranked);
    if (o.out) { writeFileSync(o.out, text); console.log(`${ranked.length} ads ranked. Saved ${o.out}`); for (const a of ranked.slice(0, 5)) console.log(`  ${String(a.days).padStart(4)} days  x${a.versions}  ${a.sign.padEnd(9)}  ${a.advertiser}: ${a.hook.slice(0, 70)}`); } else console.log(text);
  } catch (e) { die(e.message); }
}
