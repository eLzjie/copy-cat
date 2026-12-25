<a href="https://www.elicelino.com/copycat"><img src="assets/hero.svg" width="100%" alt="Copy Cat. Copy what works, not the words. Find the page, ad or offer that already wins in your market, learn why, and build your own."></a>

# Copy Cat

A plugin for Claude Code and Codex. It finds what already works in your market, works out why, and helps you build your own version: the same structure, your words, your pictures, your proof.

It's for any business with something to sell or a form to fill: a dental clinic, an online shop, an app, a course, an agency, a charity.

<a href="https://www.elicelino.com/copycat#watch"><img src="assets/watch.jpg" width="100%" alt="Watch Copy Cat work, a 34 second video"></a>

## Install

**Claude Code**

```
/plugin marketplace add eLzjie/copy-cat
/plugin install copy-cat@copy-cat
```

**Codex**

```
codex plugin marketplace add eLzjie/copy-cat
```

Then install Copy Cat from the plugins list.

**Any other agent that reads `SKILL.md` files:** clone this repo and point it at `plugins/copy-cat/skills`. Keep the folder together, because the skills share scripts.

Then say `set up Copy Cat`. It needs Node 20 and Chrome or Edge.

## Say what you want

| You say | You get |
|---|---|
| "What's working for dentists running whitening ads?" | Ads ranked by how long they've been paid for, the pages behind them, and the one to learn from first |
| "Why does this page work?" plus a link | Its beats, its offer and its path, with what to borrow and what to leave |
| "Build our version" | A plan to approve, then the page, ads and follow-up in your brand |
| "Is my page ready for ads?" plus your link | What people see before scrolling, what's broken, and what to fix first |

## How a run goes

1. **Find winners.** Nobody can see a competitor's sales. You can see which ads they keep paying for, and which headline survived two years of edits. Copy Cat collects those signs and ranks them.
2. **Take it apart.** Every section gets a job: hook, problem, proof, offer, ask.
3. **Plan, and stop.** You approve before anything is built.
4. **Build it as yours,** from the beats, never from their text.
5. **Prove it's yours.** A script compares every sentence with the source and fails on shared runs of words, names, pictures or links.
6. **Check it like a visitor,** on the short screen inside Instagram's browser, before you spend on ads.

## The scripts work on their own

They're in `plugins/copy-cat/scripts` and need no AI.

```
node capture.mjs https://example.com --out study/example      what a visitor sees, the outline, prices, tools
node history.mjs https://example.com --out study/example      headlines, buttons and prices that lasted
node rank-ads.mjs ads.json --out ads.md                       ads you noted, by staying power
node originality.mjs --source study --draft site --names "Example Co"
node funnel-check.mjs https://yoursite.com --ad "the words in your ad"
```

A funnel check looks like this:

```
First screen: "Welcome to our website" / no button (after 3.1 s)

Fix 4:
- first screen: nothing to press before scrolling. Move the button or the form up
- first screen: 3.1 s before there's something to read. An intro, a slow font or a big script is in the way
- message match: the first screen repeats none of the words from the ad. Missing: emergency, plumber, tonight
- a checkbox is ticked in advance. Consent has to be the visitor's own tick
```

## What it won't do

- Copy anyone's sentences, pictures, reviews, name or logo.
- Collect ads in bulk, or get around logins, paywalls and bot checks.
- Invent proof, income claims or countdowns.
- Publish, send, buy or change an account without your yes for that exact action.

The reasons, and what the law says about some of them, are in [rules.md](plugins/copy-cat/references/rules.md).

## Goes with First Cut

[First Cut](https://github.com/eLzjie/first-cut) turns ideas and references into finished posts and videos. Both read the same `brand/brand.json`, so you set your brand up once.

## Tests

`node --test "tests/*.test.mjs"` opens a real browser against made-up pages. Found something wrong? Open an issue with the page or the sentence that broke it.

MIT licence. Made by [Eli Celino](https://www.elicelino.com), who builds funnels, apps and ads for founders.
