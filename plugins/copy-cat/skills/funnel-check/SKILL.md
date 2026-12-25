---
name: funnel-check
description: Checks a landing page or funnel before money is spent on it, covering what people see before scrolling on a phone, whether it matches the ad, speed, taps, forms, links, consent and tracking, and explains what to fix first. Use before launching ads, when a page gets visitors but few leads or sales, or when someone asks to audit, test or review a landing page.
license: MIT
argument-hint: "<url or file> [the ad's words]"
---

# Is this page ready for paid visitors?

Paths are relative to this file.

1. `node ../../scripts/funnel-check.mjs <url or file> --ad "<the ad's words>" --out check`. It opens the page the way a phone does inside Instagram or Facebook, reads it and tries its links. It never submits anything.
2. Open `check/first-screen.png` and do the test a script can't: cover the logo. Is it clear what this is, who it's for and what to do next? Does it finish the sentence the ad started?
3. Walk the whole path yourself, as far as you can without creating a fake lead or a charge: form, checkout, thank-you page. A real lead or payment test is the person's to do, from their own phone, with their go.
4. **If it already has traffic,** ask for the numbers at each step (visitors, form started, lead, sale) and find the biggest drop. Fix that step before touching the others. Under about 100 visitors at a step, say it's too early to read. Compare against the CRM or the bank, not the ad platform, which counts some people twice.
5. **Report** the fixes in the order they cost money: broken, then unclear, then slow, then nice to have. For each: what you saw, why it matters, the exact change. Say what's fine, too.

One change at a time when there's traffic to measure it, with the date and the number before. Otherwise nobody knows what worked.
