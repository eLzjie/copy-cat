// Checks your own page before you pay for visitors: node funnel-check.mjs <url or file.html> [--ad "the ad's words"] [--out <folder>]
// The first question is what someone sees before scrolling, on the short screen inside Instagram's or Facebook's browser.
// Then speed, taps, forms, links, tracking and share picture. It opens the page and follows its links; it never submits.
// Exits 1 if something needs fixing.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { args, die, isMain, launch, readPage, visit, web } from "./lib.mjs";

const STOP = new Set("a an and are as at be but by can do for from get has have how i if in is it its just me my no not of on or our out so than that the their them they this to up us was we what when who why will with you your".split(" "));
const stem = (w) => w.replace(/(?:ing|ed|es|s)$/, "");
export const keywords = (s) => [...new Set((s.toLowerCase().replace(/['\u2019]/g, "").match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 2 && !STOP.has(w)).map(stem))];
/** How much of the ad's own language the first screen repeats: someone who clicked those words should see them again. */
export function match(ad, first) { const a = keywords(ad), f = new Set(keywords(first)); const hit = a.filter((w) => f.has(w)); return { share: a.length ? hit.length / a.length : 0, hit, missing: a.filter((w) => !f.has(w)) }; }

function inspect() {
  const shown = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 1 && r.height > 1 && c.visibility !== "hidden" && c.display !== "none"; };
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim().slice(0, 50), name = (el) => clean(el.innerText || el.value || el.getAttribute("aria-label") || el.querySelector("img")?.alt);
  const inText = (el) => getComputedStyle(el).display === "inline" && el.closest("p,li,label,small,footer");
  const taps = [...document.querySelectorAll("a[href],button,input[type=submit],[role=button]")].filter((el) => shown(el) && !inText(el)).map((el) => { const r = el.getBoundingClientRect(); return { name: name(el), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((t) => t.h < 40 || t.w < 24);
  const boxes = [...document.querySelectorAll("input,select,textarea")].filter((el) => shown(el) && !/^(hidden|submit|button|image|reset)$/.test(el.type));
  const typed = boxes.filter((el) => !/^(checkbox|radio)$/.test(el.type));
  return {
    taps, sideways: document.documentElement.scrollWidth - Math.min(innerWidth, screen.width),
    small: typed.filter((el) => parseFloat(getComputedStyle(el).fontSize) < 16).length,
    unlabeled: typed.filter((el) => !el.labels?.length && !el.getAttribute("aria-label") && !el.getAttribute("aria-labelledby")).map((el) => el.placeholder || el.name || el.type),
    wrongType: typed.filter((el) => (/e-?mail/i.test(el.name + el.placeholder) && el.type !== "email") || (/phone|mobile/i.test(el.name + el.placeholder) && el.type !== "tel")).map((el) => el.name || el.placeholder),
    ticked: boxes.filter((el) => el.type === "checkbox" && el.defaultChecked).length,
    phoneField: typed.some((el) => el.type === "tel" || /phone|mobile/i.test(el.name)), consent: /\bstop\b[\s\S]{0,200}(?:opt out|unsubscribe|cancel)|rates may apply/i.test(document.body.innerText),
    links: [...document.querySelectorAll("a[href]")].map((a) => ({ href: a.href, raw: a.getAttribute("href"), name: name(a) })),
    ids: [...document.querySelectorAll("[id]")].map((e) => e.id), leftovers: (document.body.innerText.match(/lorem ipsum|\{\{[^}]*\}\}|\bTODO\b|your (?:headline|company name|text) here|\bplaceholder\b/gi) || []),
    noAlt: [...document.images].filter((i) => shown(i) && !i.hasAttribute("alt")).length, h1: document.querySelectorAll("h1").length, lang: document.documentElement.lang,
    icon: Boolean(document.querySelector('link[rel~="icon"]')), pixels: [...document.scripts].map((s) => s.textContent).join("\n").match(/fbq\(\s*['"]init['"]\s*,\s*['"]\d+/g) || [],
  };
}

export function judge({ phone, info, status, errors, readable, bytes, trackers, ad }) {
  const fix = [], note = [], f = phone.first;
  if (status >= 400) fix.push(`the page answers ${status}`);
  if (!f.headline) fix.push("first screen: no headline before scrolling");
  if (!f.buttons.length && !f.fields) fix.push("first screen: nothing to press before scrolling. Move the button or the form up");
  if (readable === null || readable > 2.5) fix.push(`first screen: ${readable === null ? "nothing to read after 12 s" : `${readable} s before there's something to read`}. An intro, a slow font or a big script is in the way`);
  if (ad) {
    const m = match(ad, `${f.headline} ${f.subhead} ${f.buttons.join(" ")}`);
    if (m.share < 0.34) fix.push(`message match: the first screen repeats ${m.hit.length ? `only "${m.hit.join('", "')}"` : "none of the words"} from the ad. Missing: ${m.missing.slice(0, 8).join(", ")}`);
    else note.push(`message match: ${Math.round(m.share * 100)}% of the ad's words are on the first screen`);
  }
  if (f.menuLinks > 3) note.push(`${f.menuLinks} menu links on the first screen. A page you pay for works better with one way forward`);
  if (info.sideways > 1) fix.push(`the page scrolls sideways by ${info.sideways} px on a phone`);
  if (info.taps.length) fix.push(`${info.taps.length} things too small to tap: ${info.taps.slice(0, 4).map((t) => `"${t.name || "no name"}" ${t.w}x${t.h}`).join(", ")}`);
  if (phone.fields.length > 4) note.push(`the form asks for ${phone.fields.length} things. Each one costs you people: ask later for what can wait`);
  if (info.small) fix.push(`${info.small} form fields under 16 px: iPhones zoom in when they're tapped`);
  if (info.unlabeled.length) fix.push(`form fields without a label: ${info.unlabeled.slice(0, 4).join(", ")}`);
  if (info.wrongType.length) fix.push(`wrong keyboard for: ${info.wrongType.join(", ")}. Use type="email" and type="tel"`);
  if (info.ticked) fix.push("a checkbox is ticked in advance. Consent has to be the visitor's own tick");
  if (info.phoneField && !info.consent) note.push("it asks for a phone number but doesn't say what texts to expect or how to stop them. In the US you need that before texting");
  if (info.leftovers.length) fix.push(`leftover text: ${[...new Set(info.leftovers)].slice(0, 4).join(", ")}`);
  if (info.pixels.length > new Set(info.pixels).size) fix.push("the same Meta Pixel starts twice, so events count double");
  if (!trackers.length) note.push("no tracking found. If you'll pay for visitors, add it before the first click");
  if (bytes > 4e6) fix.push(`${(bytes / 1e6).toFixed(1)} MB to load on a phone. Aim under 2 MB`);
  if (!phone.title) fix.push("no page title"); if (!phone.description) note.push("no description for search results");
  if (!phone.ogImage) note.push("no share picture (og:image)"); if (!info.icon) note.push("no icon for the browser tab");
  if (info.h1 !== 1) note.push(`${info.h1} main headings (h1). One is clearest`); if (!info.lang) note.push("no language set on the page"); if (info.noAlt) note.push(`${info.noAlt} pictures without alt text`);
  if (phone.signals.income) fix.push("an income claim. Regulators and ad platforms act on these: remove it or prove it");
  for (const e of [...new Set(errors)].slice(0, 6)) fix.push(e);
  return { fix, note };
}

export async function check(target, { ad, out } = {}) {
  const url = existsSync(target) ? pathToFileURL(resolve(target)).href : web(target), browser = await launch();
  try {
    const v = await visit(browser, url, "phone"), phone = await v.page.evaluate(readPage), info = await v.page.evaluate(inspect);
    if (out) { mkdirSync(out, { recursive: true }); await v.page.screenshot({ path: join(out, "first-screen.png") }); }
    const errors = [...v.errors], here = v.page.url().split("#")[0];
    for (const l of info.links) if (l.raw === "#" || l.raw === "") errors.push(`link goes nowhere: "${l.name}"`); else if (l.raw.startsWith("#") && !info.ids.includes(decodeURIComponent(l.raw.slice(1)))) errors.push(`link to a part of the page that isn't there: ${l.raw}`);
    const outside = [...new Map(info.links.filter((l) => /^https?:/.test(l.href) && l.href.split("#")[0] !== here).map((l) => [l.href.split("#")[0], l.name])).entries()].slice(0, 60);
    await Promise.all(outside.map(async ([href, name]) => {
      const r = await fetch(href, { redirect: "follow", signal: AbortSignal.timeout(12000), headers: { "user-agent": "Mozilla/5.0 (copy-cat link check)" } }).catch(() => null);
      if (r && (r.status === 404 || r.status === 410 || (r.status >= 500 && r.status < 600))) errors.push(`broken link: "${name}" ${href} (${r.status})`);
    }));
    const result = judge({ phone, info, status: v.status, errors, readable: v.readable, bytes: v.weight(), trackers: [...v.trackers], ad });
    if (out) writeFileSync(join(out, "funnel-check.md"), `# Funnel check\n\n${url}\n\n## Fix\n\n${result.fix.map((x) => `- ${x}`).join("\n") || "Nothing."}\n\n## Worth knowing\n\n${result.note.map((x) => `- ${x}`).join("\n") || "Nothing."}\n`);
    return { ...result, first: phone.first, readable: v.readable, trackers: [...v.trackers] };
  } finally { await browser.close(); }
}

if (isMain(import.meta)) {
  const o = args();
  if (!o._[0]) die('node funnel-check.mjs <url or file.html> [--ad "the ad\'s words"] [--out <folder>]');
  await check(o._[0], o).then((r) => {
    console.log(`First screen: "${r.first.headline || "no headline"}" / ${r.first.buttons.join(" | ") || "no button"} (after ${r.readable ?? "more than 12"} s)`);
    console.log(r.fix.length ? `\nFix ${r.fix.length}:\n- ${r.fix.join("\n- ")}` : "\nNothing to fix.");
    if (r.note.length) console.log(`\nWorth knowing:\n- ${r.note.join("\n- ")}`);
    process.exitCode = r.fix.length ? 1 : 0;
  }, (e) => die(e.message));
}
