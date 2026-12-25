---
name: brand-kit
description: Saves a business's look, voice, facts and rules in one file so pages, ads and messages come out on brand and only claim what's true. Use when someone wants to set up or change their brand, match an existing website, or before the first page is built for a new business.
license: MIT
argument-hint: "<website, images, or a few words about the feel>"
---

# Set up the brand

One file, `brand/brand.json`, in the shape of `../../references/brand-kit.md`. First Cut reads the same file.

1. **Look at what exists.** With a site: `node ../../scripts/capture.mjs <url> --out brand/source`, then read the real colours and typefaces from the page's styles. No brand yet? Ask for three words for how it should feel and one brand they admire, then propose one direction, not five.
2. **Ask only for what you can't see:** who it's for, how it talks (three words, plus something it would never say), what must never appear, and which facts and numbers are true, with where each came from.
3. **Write the file.** Leave out what you don't know.
4. **Show it, don't describe it:** a small page with a headline, a sentence, a button and a number in the brand. Ask "Does this look like you?" and change it until it does.

Never copy another brand's logo, name, photos or typeface files into a kit.
