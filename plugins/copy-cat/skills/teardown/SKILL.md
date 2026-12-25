---
name: teardown
description: Explains why a page, ad, email or offer works by breaking it into beats, claims, offer and path, with what to borrow and what to leave. Use when someone shares a landing page, sales page, ad, email or checkout and asks how it works, why it converts, what to learn from it, or wants it analysed before building anything.
license: MIT
argument-hint: "<url, screenshot or pasted text>"
---

# Take it apart

Paths are relative to this file. Save into the run's `teardown/<name>/`, or `copycat/teardowns/<name>/` when there's no run.

1. **Capture.** `node ../../scripts/capture.mjs <url> --out <folder>`. If the site refuses, add `--window`. If that fails too, ask for screenshots: they're enough. Follow the path a customer takes as far as you can without buying or filling anything in with false details. For the rest, ask the person.
2. **Look before you read.** Open `phone-first.png`. In five seconds: what is it, who is it for, what do I do next? Then the full page.
3. **Beats** (`beats.md`), section by section, using the vocabulary in `../../references/beats.md`: the job, the kind of claim, the length, the proof, the ask. Quote their lines only here, for study.
4. **Path and offer** (`path.md`): ad, page, form or checkout, what comes after, the messages that follow. Prices at each step, what's bundled, what takes the risk away, and the most a customer could spend.
5. **Why it works,** in a few sentences. Separate what you can see from what you suspect. A famous name, a loyal list or a huge budget can carry a weak page: say so when it might.
6. **Give them the short version:**
   - the one idea worth taking;
   - the order of beats to keep;
   - what needs our own words, proof or pictures;
   - what to leave, with the reason: claims we can't back, false urgency, anything in `../../references/rules.md`;
   - what you'd do better.

Offer the next step: build our version, or keep it as research.
