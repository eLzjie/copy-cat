// Shared by the Copy Cat scripts: arguments, Chrome, and reading a page the way a visitor sees it.
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const HOME = join(homedir(), ".copy-cat");
export const PLUGIN = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const isMain = (meta) => Boolean(process.argv[1]) && meta.url === pathToFileURL(resolve(process.argv[1])).href;
export const die = (message) => { console.error(message); process.exit(1); };

/** --name value, --flag, and the rest in _. A name used twice becomes a list. */
export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) { out._.push(argv[i]); continue; }
    const key = argv[i].slice(2), value = argv[i + 1] === undefined || argv[i + 1].startsWith("--") ? true : argv[++i];
    out[key] = key in out ? [].concat(out[key], value) : value;
  }
  return out;
}

export const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
export const today = () => new Date().toLocaleDateString("en-CA");
export const web = (url) => { try { const u = new URL(/^https?:/.test(url) ? url : `https://${url}`); return u.href; } catch { return die(`Not a web address: ${url}`); } };

export function playwright() {
  for (const dir of [process.cwd(), HOME, join(homedir(), ".first-cut")]) for (const name of ["playwright-core", "playwright"]) {
    try { return createRequire(join(dir, "x.js"))(name); } catch { /* try the next place */ }
  }
  throw new Error(`Playwright isn't installed yet. Run: node "${join(PLUGIN, "scripts", "doctor.mjs")}" --install`);
}

export async function launch(options = {}) {
  const { chromium } = playwright();
  let why;
  for (const channel of ["chrome", "msedge", undefined]) {
    try { return await chromium.launch({ channel, ...options }); } catch (e) { why ??= e; }
  }
  throw new Error(`Couldn't open Chrome or Edge. ${String(why).split("\n")[0]}`);
}

// Someone else's page must not count our visit, so tracking calls are blocked. Which ones it has is still worth knowing.
export const TRACKERS = [
  ["Meta Pixel", /connect\.facebook\.net|facebook\.com\/tr/], ["Google Tag Manager", /googletagmanager\.com\/gtm/], ["Google Analytics", /google-analytics\.com|googletagmanager\.com\/gtag|analytics\.google\.com/],
  ["Google Ads", /doubleclick\.net|googleadservices|googlesyndication/], ["TikTok Pixel", /analytics\.tiktok\.com/], ["Pinterest", /ct\.pinterest\.com|pinimg\.com\/ct/], ["Snapchat", /sc-static\.net\/scevent|tr\.snapchat/],
  ["LinkedIn", /snap\.licdn\.com|px\.ads\.linkedin/], ["Microsoft Ads", /bat\.bing\.com/], ["Microsoft Clarity", /clarity\.ms/], ["Hotjar", /hotjar\.com/], ["Segment", /segment\.(io|com)/], ["Mixpanel", /mixpanel\.com/], ["FullStory", /fullstory\.com/], ["PostHog", /posthog\.com/],
];
export const tracker = (url) => TRACKERS.find(([, re]) => re.test(url))?.[0];

const BUILT_WITH = [
  ["Shopify", /cdn\.shopify\.com|myshopify/], ["WooCommerce", /woocommerce/], ["WordPress", /wp-content|wp-includes/], ["Webflow", /website-files\.com|webflow\.js/], ["Framer", /framerusercontent|framer\.com/], ["Wix", /wixstatic|parastorage/],
  ["Squarespace", /squarespace/], ["Next.js", /\/_next\//], ["GoHighLevel", /leadconnectorhq|msgsndr|filesafe\.space/], ["ClickFunnels", /clickfunnels/], ["Kajabi", /kajabi/], ["Unbounce", /ubembed|unbounce/], ["Leadpages", /leadpages|lpages/], ["HubSpot", /hs-scripts|hsforms|hubspot/],
  ["Stripe", /js\.stripe\.com|buy\.stripe\.com|checkout\.stripe/], ["PayPal", /paypal\.com\/sdk|paypalobjects/], ["Whop", /whop\.com/], ["Gumroad", /gumroad/], ["ThriveCart", /thrivecart/], ["SamCart", /samcart/], ["Klaviyo", /klaviyo/], ["Mailchimp", /list-manage\.com|chimpstatic/], ["Kit", /convertkit|kit\.com/], ["beehiiv", /beehiiv/],
  ["Calendly", /calendly/], ["Cal.com", /cal\.com\/embed|app\.cal\.com/], ["Typeform", /typeform/], ["Wistia", /wistia/], ["Vimeo", /player\.vimeo/], ["YouTube", /youtube\.com\/embed|youtube-nocookie/], ["Intercom", /intercom/], ["Trustpilot", /trustpilot/],
];
/** From the files a page loads and the addresses in its code, never from its words. */
export const builtWith = (files, html = "") => { const all = [...files, ...[...html.matchAll(/(?:src|href|action|data-src)="([^"]+)"/g)].map((m) => m[1])].join("\n"); return BUILT_WITH.filter(([, re]) => re.test(all)).map(([name]) => name); };

/** Phone size is a short one on purpose: it's what's left of the screen inside Instagram's or Facebook's browser. */
export const VIEWS = { phone: { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1440, height: 900 } } };

export async function visit(browser, url, view, { block = true } = {}) {
  const ctx = await browser.newContext(VIEWS[view]), seen = new Set(), files = [], errors = [];
  let bytes = 0;
  if (block) {
    await ctx.route("**/*", (r) => { const t = tracker(r.request().url()); if (t) seen.add(t); return t ? r.abort() : r.continue(); });
    await ctx.addInitScript(() => { const none = () => {}; window.fbq ??= none; window.gtag ??= none; window.ttq ??= { track: none, page: none, load: none, identify: none }; });
  }
  const page = await ctx.newPage();
  page.on("request", (r) => { files.push(r.url()); const t = tracker(r.url()); if (t) seen.add(t); });
  page.on("response", async (r) => { bytes += Number(r.headers()["content-length"]) || 0; if (r.status() >= 400 && !tracker(r.url())) errors.push(`${r.status()} ${r.url()}`); });
  page.on("pageerror", (e) => errors.push(`script error: ${e.message.split("\n")[0]}`));
  const began = Date.now(), res = await page.goto(url, { waitUntil: "commit", timeout: 45000 });
  // How long a visitor waits for something to read: intro animations and slow fonts count.
  const readable = await page.waitForFunction(() => [...document.querySelectorAll("h1,h2,p,span,div")].some((el) => {
    const r = el.getBoundingClientRect(), c = getComputedStyle(el);
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 5) || parseFloat(c.fontSize) < 22 || r.width < 60 || r.top > innerHeight - 20 || r.bottom < 20) return false;
    const hit = document.elementFromPoint(Math.min(innerWidth - 2, r.left + r.width / 2), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2)));
    if (!hit || !(el.contains(hit) || hit.contains(el))) return false;
    for (let e = el; e; e = e.parentElement) { const k = getComputedStyle(e); if (k.visibility === "hidden" || Number(k.opacity) < 0.5) return false; }
    return true;
  }), undefined, { timeout: 12000, polling: 50 }).then(() => Number(((Date.now() - began) / 1000).toFixed(1)), () => null);
  await page.waitForLoadState("load", { timeout: 30000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  return { ctx, page, status: res?.status() ?? 0, trackers: seen, files, errors, readable, weight: () => bytes };
}

/** Scrolls to the bottom and back, so anything that loads or fades in on scroll is there for the picture. */
export async function reveal(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < Math.min(document.documentElement.scrollHeight, 40000); y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 400));
  });
}

/** Runs in the page: what a visitor gets before they scroll, and what's on the page overall. */
export function readPage() {
  // The real screen: a page that's too wide makes phones zoom out, and then innerHeight is bigger than what fits.
  const W = Math.min(innerWidth, screen.width), H = Math.min(innerHeight, screen.height);
  const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
  const shown = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); return r.width > 2 && r.height > 2 && c.visibility !== "hidden" && c.display !== "none" && Number(c.opacity) > 0.05; };
  const onFirst = (el) => { const r = el.getBoundingClientRect(); return shown(el) && r.top >= -2 && r.bottom <= H + 2 && r.left < W && r.right > 0; };
  const looksLikeButton = (el) => {
    if (el.matches("button,input[type=submit],[role=button]")) return true;
    const c = getComputedStyle(el), r = el.getBoundingClientRect();
    return r.height >= 30 && (c.backgroundColor !== "rgba(0, 0, 0, 0)" || c.backgroundImage !== "none" || parseFloat(c.borderTopWidth) > 0) && clean(el.innerText).length < 60;
  };
  const press = [...document.querySelectorAll("a[href],button,input[type=submit],[role=button]")].filter((el) => shown(el) && looksLikeButton(el));
  const name = (el) => clean(el.innerText || el.value || el.getAttribute("aria-label")).slice(0, 80);
  const buttons = press.map((el) => ({ text: name(el), first: onFirst(el), size: [Math.round(el.getBoundingClientRect().width), Math.round(el.getBoundingClientRect().height)], href: el.getAttribute("href") || "" })).filter((b) => b.text);
  const words = [...document.querySelectorAll("h1,h2,h3,h4,p,li,span,div,strong,b,label")].filter((el) => onFirst(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2));
  const big = words.map((el) => ({ text: clean(el.innerText), size: parseFloat(getComputedStyle(el).fontSize), top: el.getBoundingClientRect().top, tag: el.tagName })).filter((w) => w.text.length > 3);
  const headline = document.querySelector("h1") && onFirst(document.querySelector("h1")) ? { text: clean(document.querySelector("h1").innerText), size: parseFloat(getComputedStyle(document.querySelector("h1")).fontSize) } : [...big].sort((a, b) => b.size - a.size)[0] || null;
  const below = headline ? big.filter((w) => w.text !== headline.text && !headline.text.includes(w.text) && w.size < headline.size && w.text.length > 20).sort((a, b) => b.size - a.size)[0] : null;
  const fields = [...document.querySelectorAll("input,select,textarea")].filter((el) => shown(el) && !/^(hidden|submit|button|checkbox|radio|image|reset)$/.test(el.type));
  const text = document.body.innerText, count = (re) => (text.match(re) || []).length;
  const nav = document.querySelector("nav,header");
  return {
    title: document.title, description: document.querySelector("meta[name=description]")?.content || "", ogImage: document.querySelector('meta[property="og:image"]')?.content || "",
    first: { headline: headline?.text.slice(0, 200) || "", subhead: below?.text.slice(0, 240) || "", buttons: [...new Set(buttons.filter((b) => b.first).map((b) => b.text))], fields: fields.filter(onFirst).length, menuLinks: nav ? [...nav.querySelectorAll("a[href]")].filter(shown).length : 0 },
    outline: [...document.querySelectorAll("h1,h2,h3")].filter(shown).map((h) => ({ level: Number(h.tagName[1]), text: clean(h.innerText).slice(0, 160) })).filter((h) => h.text),
    buttons: Object.entries(buttons.reduce((a, b) => ((a[b.text] = (a[b.text] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 15),
    fields: fields.map((f) => clean(f.labels?.[0]?.innerText || f.placeholder || f.name || f.type).slice(0, 40)),
    prices: [...new Set(text.match(/(?:[$€£₱₹¥]|USD ?|AUD ?|PHP ?)\s?\d[\d,.]*\d|\b\d[\d,.]*\s?(?:€|£|₱|USD|EUR)/g) || [])].slice(0, 25),
    words: text.split(/\s+/).filter(Boolean).length, videos: document.querySelectorAll("video,iframe[src*=youtube],iframe[src*=vimeo],iframe[src*=wistia]").length, images: [...document.images].filter(shown).length,
    signals: { reviews: count(/\breviews?\b|\btestimonials?\b|★|\bverified (?:buyer|customer)/gi), guarantee: count(/\bguarantee|money.back|refund/gi), urgency: count(/\bonly \d+ (?:left|spots|seats)|\bends (?:today|tonight|soon|in)\b|\blast chance|\bcountdown|\blimited (?:time|spots)/gi), income: count(/\$\s?\d[\d,]*\s?(?:\/|per|a|in)\s?(?:day|week|month|year)|\bpassive income|\bquit your job|\bfinancial freedom/gi), faq: count(/\bfaq\b|frequently asked/gi) },
    text,
  };
}
