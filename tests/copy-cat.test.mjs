// node --test "tests/*.test.mjs"   (opens a real browser against pages served from this file)
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { capture } from "../plugins/copy-cat/scripts/capture.mjs";
import { check, match } from "../plugins/copy-cat/scripts/funnel-check.mjs";
import { args, builtWith, slug } from "../plugins/copy-cat/scripts/lib.mjs";
import { compare, prose, sentences, traces } from "../plugins/copy-cat/scripts/originality.mjs";
import { patterns, rank, report } from "../plugins/copy-cat/scripts/rank-ads.mjs";

const page = (body, head = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Test page</title>${head}<style>body{margin:0;font:18px sans-serif}h1{font-size:34px}.btn{display:inline-block;padding:14px 20px;background:#225;color:#fff}input{font-size:18px;padding:10px}</style></head><body>${body}</body></html>`;
const THEIRS = page(`<nav><a href="/a">Home</a><a href="/b">About</a></nav><h1>Stop losing leads after five o'clock</h1><p>We answer every call your team misses and book the job before your competitor does.</p><a class="btn" href="/buy">Hear a sample call</a>
  <h2>How it works</h2><p>Forward your number in two minutes and keep the phone you have.</p><h2>Pricing</h2><p>Plans from $99 a month with a 30 day money back guarantee.</p><h2>Reviews</h2><p>★★★★★ "It paid for itself." verified customer</p>
  <script src="https://connect.facebook.net/en_US/fbevents.js"></script><script src="https://js.stripe.com/v3/"></script>`, '<meta name="description" content="d">');
const GOOD = page(`<h1>Missed calls after hours, answered and booked</h1><p>Your phone keeps working when you've gone home.</p><form><label for="e">Email</label><input id="e" type="email" name="email"><button class="btn">Get the sample</button></form><p>No spam. <a href="/ok">Privacy</a></p>
  <script>window.fbq=window.fbq||function(){};fbq('init','123');</script><script src="https://connect.facebook.net/x.js"></script>`, '<meta name="description" content="d"><meta property="og:image" content="/x.png"><link rel="icon" href="data:,">');
const BAD = page(`<div style="height:900px"></div><h1>Welcome to our website</h1><a class="btn" style="padding:2px" href="#">Go</a><form><input name="email" type="text" placeholder="Email" style="font-size:12px"><input type="checkbox" checked><input type="tel" name="phone" placeholder="Phone"></form><p>Make $5,000 a month. {{first_name}}</p><a href="/gone">Terms</a><a href="#nowhere">Jump</a><div style="width:700px;height:10px"></div>
  <script>function fbq(){};fbq('init','9');fbq('init','9');</script>`);
const SNAP = (h, price) => `<html><head><title>T</title></head><body><h1>${h}</h1><a class="btn-primary">Start free</a><p>Only ${price}</p><h2>Why us</h2></body></html>`;

let server, base, dir;
before(async () => {
  dir = mkdtempSync(join(tmpdir(), "copy-cat-"));
  server = createServer((req, res) => {
    const p = req.url, send = (body, status = 200, type = "text/html") => res.writeHead(status, { "content-type": type }).end(body);
    if (p.startsWith("/cdx")) return send(JSON.stringify([["timestamp", "digest"], ["20250105000000", "a"], ["20250601000000", "b"], ["20260101000000", "c"], ["20261201000000", "d"]]), 200, "application/json");
    if (p.startsWith("/web/2025010")) return send(SNAP("Old headline", "$49"));
    if (p.startsWith("/web/")) return send(SNAP("The headline that stayed", p.includes("202506") ? "$49" : "$79"));
    if (p === "/theirs") return send(THEIRS);
    if (p === "/good") return send(GOOD);
    if (p === "/bad") return send(BAD);
    if (p === "/gone") return send("no", 404);
    return send("ok");
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); rmSync(dir, { recursive: true, force: true }); });

test("capture reads the first screen, the outline, prices, tools and trackers", async () => {
  const p = await capture(`${base}/theirs`, join(dir, "theirs"));
  assert.equal(p.phoneFirst.headline, "Stop losing leads after five o'clock");
  assert.match(p.phoneFirst.subhead, /^We answer every call/);
  assert.deepEqual(p.phoneFirst.buttons, ["Hear a sample call"]);
  assert.deepEqual(p.outline.map((h) => h.text).slice(1), ["How it works", "Pricing", "Reviews"]);
  assert.deepEqual(p.prices, ["$99"]);
  assert.deepEqual([p.tools, p.trackers], [["Stripe"], ["Meta Pixel"]]);
  assert.ok(p.secondsToRead < 3 && p.signals.guarantee > 0 && p.signals.reviews > 0);
  for (const f of ["phone-first.png", "phone.png", "desktop.png", "text.md", "page.json"]) assert.ok(existsSync(join(dir, "theirs", f)), f);
});

test("the same page passes the funnel check when it's right", async () => {
  const r = await check(`${base}/good`, { ad: "Missing calls after hours? Get them answered." });
  assert.deepEqual(r.fix, []);
  assert.ok(r.note.some((n) => n.startsWith("message match")));
});

test("the funnel check finds what costs you visitors", async () => {
  const all = (await check(`${base}/bad`, { ad: "Emergency plumber tonight" })).fix.join("\n");
  for (const re of [/no headline before scrolling/, /nothing to press before scrolling/, /message match/, /scrolls sideways/, /too small to tap/, /under 16 px/, /without a label/, /wrong keyboard for: email/, /ticked in advance/, /leftover text: \{\{first_name\}\}/, /Meta Pixel starts twice/, /income claim/, /goes nowhere/, /isn't there: #nowhere/, /broken link.*gone/]) assert.match(all, re);
});

test("originality: a copied sentence is caught, the same idea in our words isn't", () => {
  const theirs = prose(THEIRS, ".html");
  const copied = compare(theirs, "We answer every call your team misses and book the job before anyone else.");
  assert.equal(copied.length, 1);
  assert.ok(copied[0].longest >= 11);
  assert.deepEqual(compare(theirs, "When the shop is closed, someone still picks up, writes down the job and puts it on tomorrow's list."), []);
  assert.deepEqual(compare(theirs, "Every plan has a 30 day money back guarantee."), [], "a phrase everyone uses is nobody's");
});
test("originality: names, pictures and links left behind", () => {
  assert.deepEqual(traces('<img src="https://cdn.acme.com/hero.png"> Loved by Acme fans, not acmeism', { names: ["Acme"], hosts: ["acme.com"] }), ['the name "Acme" (2x)', "files or links on acme.com: https://cdn.acme.com/hero.png"]);
  assert.deepEqual(sentences(prose('<p className="x y">One small step for <b>this</b> page.</p><p>Tiny.</p>', ".tsx")), ["One small step for this page."]);
});

test("ads rank by staying power, and bad dates are refused", () => {
  const ads = [
    { advertiser: "A", started: "2026-12-20", hook: "New one", angle: "fear", format: "video" },
    { advertiser: "B", started: "2026-06-01", hook: "Old faithful", angle: "proof", format: "static" },
    { advertiser: "C", started: "2026-11-01", versions: 4, hook: "Many versions", angle: "proof", format: "video" },
    { advertiser: "D", started: "2026-06-01", active: false, stopped: "2026-06-10", hook: "Dropped", angle: "fear" },
  ];
  const r = rank(ads, "2026-12-25");
  assert.deepEqual(r.map((a) => a.hook), ["Old faithful", "Many versions", "Dropped", "New one"]);
  assert.deepEqual(r.map((a) => a.sign), ["strong", "strong", "too early", "too early"]);
  const top = patterns(r, "angle")[0];
  assert.deepEqual([top.value, top.lasting, top.who], ["proof", 2, 2]);
  assert.match(report(r), /4 ads from 4 advertisers\. 2 have run long enough/);
  assert.throws(() => rank([{ advertiser: "A", hook: "x", started: "soon" }]), /start date like/);
});

test("page history shows what stayed", async () => {
  process.env.COPY_CAT_ARCHIVE = base;
  const { history, spread } = await import("../plugins/copy-cat/scripts/history.mjs");
  const h = await history("https://example.com/", join(dir, "history"), { points: 4 });
  assert.equal(h.kept.headlines[0].value, "The headline that stayed");
  assert.ok(h.kept.headlines[0].days > 500 && h.kept.headlines[0].now && !h.kept.headlines[1].now);
  assert.deepEqual(h.kept.prices.find((p) => p.value === "$79").now, true);
  assert.match(readFileSync(join(dir, "history", "history.md"), "utf8"), /4 saved versions/);
  assert.deepEqual(spread([1, 2, 3, 4, 5, 6, 7], 3), [1, 4, 7]);
});

test("small pieces", () => {
  assert.deepEqual(args(["x", "--source", "a", "--source", "b", "--window"]), { _: ["x"], source: ["a", "b"], window: true });
  assert.equal(slug("Café: whitening offer!"), "cafe-whitening-offer");
  assert.deepEqual(builtWith(["https://cdn.shopify.com/a.js"], "<p>We love beehiiv and Stripe</p>"), ["Shopify"]);
  assert.equal(match("Emergency plumber tonight", "A plumber, tonight").share.toFixed(2), "0.67");
});
