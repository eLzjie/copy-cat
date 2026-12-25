---
name: setup
description: Checks that this computer can run Copy Cat's scripts and helps install what's missing. Use when Copy Cat is new on a computer, or when one of its scripts says something isn't installed.
license: MIT
---

# Set up Copy Cat

1. Run `node ../../scripts/doctor.mjs` (relative to this file). It changes nothing.
2. For each FIX line, say what it is and ask before installing. `--install` adds Playwright, about 10 MB, in `~/.copy-cat`. It uses the Chrome or Edge that's already there.
3. Run it again until it says "Ready."

Nothing to install, or not allowed to? Teardowns still work from screenshots and pasted text, and `rank-ads.mjs` and `originality.mjs` need only Node.
