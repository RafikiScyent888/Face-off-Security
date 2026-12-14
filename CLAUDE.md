# FACE-OFF: Security+ — project context

Read with `/root/.claude/CLAUDE.md`, which sets the rules and wins over this file: push to GitHub after each verified change,
AAA contrast on painted pixels, the royal palette, the program footer, Easier reading everywhere.

## What this is

A team review game for CompTIA Security+ (SY0-701), played in class: the instructor's screen on the projector (`#/host/CODE`), each
team's students on their phones (`#/play/CODE/N`). `index.html` holds the styles, `app.js` the whole game, `questions-security.js` and `acronyms-security.js`
the clues. Rooms live in Firebase's Realtime Database (`firebase-config.js`, `FIREBASE-SETUP.md`), loaded only when a room is
hosted or joined, with a REST fallback when gstatic is blocked (common on school wi-fi). `demo.html` shows the host and two
phones side by side in one window. Five games share this engine (Core 1, Core 2, Network+, Security+, CySA+); a fix to one
usually belongs in all five. GitHub Pages serves `main`.

## The accreditation pass (14 December 2026)

The owner, 14 December 2026: "Yes, start on the quick wins". Measured by playing whole games: the host on a desk and two
students on phones, sharing a room on a stand-in for Firebase (`verify/fakefb.mjs`), through joining, the board, clues, buzzes,
answers, judging, the Daily Double and its wagers, the rounds' ends and the eliminations, every new screen measured.
Before: 33 of 70 text runs under the floor as its pages opened (desk and phone together), and 58 kinds more found by pressing every button; no program footer. Played through on the old code, the Core 1 game (the other four share its styles) had 176 failing kinds over 23 screens, played to its champion.
- **One style block, `<style id="aaa-contrast">`, at the end of the head** (the same in all five games):
  - the page's blue deeper (white on its light end `#2f4fb0` was 6.85:1, and 5-6:1 under a card or button);
  - the gold lighter, `#fde047` (the board's point values were 3.6-4.4:1, the standings 4.3-5.1:1);
  - green, red, orange, purple and the two class colours deeper where lettering sits on them (white on the old green button
    was 4.7:1); the timer, the answer box and the warning edges use bright shades, so a line still shows on navy;
  - **nothing faded**: every quieter line is solid lettering, told apart by size, capitals and spacing (the faded ones were
    2.0-6.8:1, "no players yet" 1.7:1); a state that was shown by fading (eliminated, out, bye, full, a colour taken, not
    available, disabled) keeps its words and gains a dashed edge; disabled buttons are the program's solid silver;
  - the logo mark solid gold (its orange end put the dark lettering at 4.35:1), the big titles solid gold instead of lettering
    cut from a gradient, the BUZZ button's red and the "YOU'RE UP" green deeper (2.3:1 before);
  - button hover darkens with an outline (the white wash put white lettering at 5.6:1);
  - animations stop for anyone whose device asks for reduced motion.
- **The buzz queue** (`app.js`): each chip was filled with its team's colour under white lettering (2:1 on Gold); the colour is
  now a thick edge (`--tc`) and the name sits on dark.
- **The program footer** under the game and under the demo; the demo page scrolls under 1150px wide instead of cutting its
  panels off, and on a phone they stack.

## Checks: `verify/` (need Playwright and Chromium; not needed to run the site)

`bash verify/all.sh` runs the program's tools on `index.html` and `demo.html` (see CySA-Sims' and Network-Sims' CLAUDE.md for
how each works and was calibrated), `aaa-focus.mjs` (every link and button reached by Tab and hovered, each state measured) and
`facedrive.mjs`, the whole game played and measured as above (`FACE DRIVE FAILURES 0`; it counts failing kinds of text, page
errors, and a game that never finishes a round). The demo page opens the live game, so it isn't in the check for outside
fetches: Firebase is the one outside service the program allows.
