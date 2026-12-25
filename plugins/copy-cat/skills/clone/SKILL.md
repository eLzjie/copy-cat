---
name: clone
description: Builds the person's own version of a page, funnel, offer or campaign that already works for someone else, from research to a tested page with ads, follow-up and tracking, keeping the structure and writing every word new. Use when someone says "copy this", "build our version of", "do what they do", "clone this funnel", or shares a competitor's page or ad and wants one for their own business, whether that's a clinic, a shop, software, a course, an agency or a local trade.
license: MIT
argument-hint: "<links, a competitor, or what you sell>"
---

# Build our version of what works

Someone else already paid to find out what works. Take the structure and the reasons, and leave the words, pictures and names where they are.

Paths are relative to this file, and the scripts are in `../../scripts/`. Run them from the person's project folder.

## The run

`node ../../scripts/new-run.mjs "<name>"` makes `copycat/<date>-<name>/`. Keep `brief.md` and `status.md` true as you go: another session should be able to pick the run up from them.

1. **Brief.** Work out the business, who it's for, and the one thing a visitor should do. Read `../../references/business-types.md` for their kind of business: what counts as a result, the usual path to it, and what to measure. Ask in one message for what you can't find out yourself. Never guess a price, a name, an account, a domain, or whether they have the rights to something.
2. **Find winners,** if they didn't bring one: the find-winners skill.
3. **Teardown:** the teardown skill, for each page, ad and email.
4. **Plan, then stop.** Write `plan.md`: the path step by step with prices, the beats of each page, the offer, the follow-up messages, the tracking, who does what, and every flag from `../../references/rules.md` with its fix. Show it in a few lines and wait for a yes. This is the cheap moment to change your mind.
5. **Build:** the rebuild skill, in their brand and on their stack.
6. **Check:** `originality.mjs` on everything written, then the funnel-check skill on the page.
7. **Hand over** what a person has to do, with exact steps: accounts, domain, payments, a real test from a phone. Then what to watch in the first week, and what would make you change something.

Scale it to the ask. "What makes this page work?" is only a teardown. "Make our landing page like this one" can skip the ads and emails. Say what you left out.

## What to ask a person for

- A yes before anything goes live, gets sent, spends money or writes to an account. Name the exact action. A yes covers that action only.
- Anything behind a login or a paywall. They open it or buy it; you don't work around it.
- The final word on claims, prices and legal pages.

## The line

Structure, order, offer logic, format and pacing are fair to learn from. Sentences, images, video, reviews, names and logos are not, unless a licence says so, and then keep it on file in the run. `../../references/rules.md` has the details, and the reasons to give when someone pushes.
