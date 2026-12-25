---
name: rebuild
description: Writes and builds the page, ads and follow-up messages from a teardown's beats, in the person's brand, voice and stack, with every word and picture their own. Use after a teardown or an approved plan, or when someone has a structure they like and wants their own page, ad copy or emails written to it.
license: MIT
argument-hint: "[run folder] [what to build]"
---

# Build it as ours

Work from `beats.md` and `plan.md`, never with their text open beside you. Paths are relative to this file.

## Write

For each beat, keep the job, the kind of claim, the length and the place of the ask. Change everything else.

- Start each line from what the beat has to do and what's true about this business. If you catch yourself swapping words in their sentence, start over from the job.
- Use the customer's own words from reviews and calls. Use real numbers from the brand kit's `facts`. No fact for a claim? Ask for it, or drop the claim.
- The first screen finishes the sentence the ad started. Same words, same picture in the reader's head.
- One page, one next step. Say what happens after they press it.
- Read it aloud. If a person wouldn't say it, change it.

## Build

- **Use what they have:** their site, their page builder, their checkout. No stack yet? One plain HTML file is fine for a first page, and it goes live anywhere.
- **Look:** the brand kit, not the source's design. `../../references/page-craft.md` has what separates a considered page from a template. Our own photos and screenshots.
- **Form or checkout:** ask only for what the next step needs. Never touch live payment settings without a yes for that change.
- **After the click:** the thank-you page and the follow-up are part of the job. `../../references/follow-up.md`.
- **Tracking:** one event each for view, lead or booking, and purchase, sent once. Name them in `plan.md`. If the browser and the server both report a sale, share one ID so it counts once.
- **Ads:** three or four concepts from the formats that lasted, in our words and with our footage. Each one leads to a page that says the same thing.

## Prove it's ours

`node ../../scripts/originality.mjs --source teardown --draft build --names "<their names>" --host <their domain>`

Fix every line it lists by writing it again from its job. Then look at the two pages side by side: would their designer or their customer mix them up? If so, change more than the words. Then run the funnel-check skill.
