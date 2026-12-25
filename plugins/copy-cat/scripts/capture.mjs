// Saves a page so it can be studied: node capture.mjs <url> --out <folder> [--window]
// Writes phone.png and desktop.png (whole page), phone-first.png (what people see before scrolling), text.md (the words,
// in order) and page.json (first screen, outline, buttons, fields, prices, tools and trackers). It opens the page the way
// a visitor does, twice, blocks its tracking so the visit isn't counted, and doesn't log in, click or send anything.
// Some sites refuse a background browser. --window opens a normal one, so the person can pass the check themselves.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, builtWith, die, isMain, launch, readPage, reveal, visit, web } from "./lib.mjs";

export async function capture(url, out, { window = false } = {}) {
  mkdirSync(out, { recursive: true });
  const browser = await launch({ headless: !window });
  try {
    const result = {};
    await Promise.all(["phone", "desktop"].map(async (view) => {
      const v = await visit(browser, url, view);
      if (v.status >= 400 && window) await v.page.waitForFunction((n) => document.body.innerText.length > n, 1500, { timeout: 60000 }).catch(() => {});
      else if (v.status >= 400) throw new Error(`The page answered ${v.status}${v.status === 403 ? ": it refuses background browsers. Try again with --window" : ""}.`);
      if (view === "phone") await v.page.screenshot({ path: join(out, "phone-first.png") });
      result[view] = await v.page.evaluate(readPage);
      await reveal(v.page);
      await v.page.screenshot({ path: join(out, `${view}.png`), fullPage: true });
      const after = await v.page.evaluate(readPage); // lazy sections are there now
      for (const k of ["outline", "buttons", "fields", "prices", "words", "videos", "images", "signals", "text"]) result[view][k] = after[k];
      result[view].tools = builtWith(v.files, await v.page.content());
      result[view].readable = v.readable;
      result[view].trackers = [...v.trackers];
      result[view].address = v.page.url();
      await v.ctx.close();
    }));
    const { text, ...desktop } = result.desktop, when = new Date().toISOString();
    const page = { url, address: desktop.address, captured: when, title: desktop.title, description: desktop.description, secondsToRead: result.phone.readable, phoneFirst: result.phone.first, desktopFirst: desktop.first, outline: desktop.outline, buttons: desktop.buttons, fields: desktop.fields, prices: desktop.prices, words: desktop.words, videos: desktop.videos, images: desktop.images, signals: desktop.signals, tools: desktop.tools, trackers: [...new Set([...desktop.trackers, ...result.phone.trackers])] };
    writeFileSync(join(out, "page.json"), JSON.stringify(page, null, 2));
    writeFileSync(join(out, "text.md"), `# ${desktop.title}\n\nSource: ${url}\nCaptured: ${when}\nTheir words, for study only. Ours get written from the beats, never from this file.\n\n${text}\n`);
    return page;
  } finally { await browser.close(); }
}

if (isMain(import.meta)) {
  const o = args();
  if (!o._[0] || !o.out) die("node capture.mjs <url> --out <folder>");
  await capture(web(o._[0]), o.out, { window: Boolean(o.window) }).then((p) => {
    const f = p.phoneFirst;
    console.log(`${p.title}\nFirst screen on a phone:\n  headline  ${f.headline || "(none before scrolling)"}\n  under it  ${f.subhead || "-"}\n  buttons   ${f.buttons.join(" | ") || "(none before scrolling)"}\n  fields ${f.fields}, menu links ${f.menuLinks}\n  something to read after ${p.secondsToRead ?? "more than 12"} s`);
    console.log(`Page: ${p.words} words, ${p.outline.length} headings, ${p.videos} videos, prices ${p.prices.join(", ") || "none"}\nMade with: ${p.tools.join(", ") || "unknown"}. Tracking: ${p.trackers.join(", ") || "none seen"}\nSaved in ${o.out}`);
  }, (e) => die(e.message));
}
