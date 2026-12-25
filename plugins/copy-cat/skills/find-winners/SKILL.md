---
name: find-winners
description: Researches which ads, pages and offers are working in a market, from public signs like how long an ad has run and what a page has kept over the years, and ranks them. Use for competitor research, ad research, swipe files, "what's working in my niche", "who should we learn from", or before building any new page or campaign.
license: MIT
argument-hint: "<what you sell, a niche, or a competitor>"
---

# Find who's winning, and with what

Nobody outside a company sees its results. What you can see is what it keeps paying for and what it keeps on its page. Collect those signs, rank them, and say how sure you are.

Paths are relative to this file. Save into the run's folder, or `copycat/research/<topic>/`.

1. **Name the players.** Three groups: direct competitors, the biggest spenders in the niche, and one or two businesses in another niche with the same kind of offer. The third group is where fresh ideas come from. Search the way a customer would, and read what customers say in reviews and forums: their words are the best copy research there is.
2. **Their ads.** `../../references/research-sources.md` lists the public ad libraries and what each one shows. Look in the person's own browser, with them signed in where that's needed, a page at a time. Don't bulk-collect: the platforms forbid it and you don't need it. Note each ad worth learning from in `ads.json` (the fields are at the top of `rank-ads.mjs`), in your own words, with its link. Fifteen to forty ads are plenty.
3. **Rank them:** `node ../../scripts/rank-ads.mjs ads.json --out ads.md`. Time running and versions made are signs that an ad pays, not proof. An angle that several advertisers keep paying for beats one brand's favourite.
4. **Their pages.** `node ../../scripts/capture.mjs <url> --out teardown/<name>` for the pages those ads lead to, then `node ../../scripts/history.mjs <url> --out teardown/<name>` for what each page kept and dropped. A headline that lived through a year of edits earned its place.
5. **Say what you found:**
   - the two or three to learn from, and what each does better than the rest;
   - the angles, formats and offers that keep showing up, with the count behind each;
   - what nobody is doing that customers ask for;
   - what you couldn't see, and how sure you are.

End with the one you'd learn from first, and why. The teardown skill takes it from there.
