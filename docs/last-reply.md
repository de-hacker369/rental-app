# The movement is built on the guest pages

All 4 effects work on the real guest pages, with the times and strengths of the preview. Everything is pushed to `claude/movement`. Nothing is merged, and your real database is not touched.

**[Open the preview](https://rental-app-git-claude-movement-noob-f6e0.vercel.app)** (log in to Vercel first)

## Your phone test

| | Do this | You should see |
|---|---|---|
| 1 | Open the first page. Tap "Find a home" | The list of homes |
| 2 | Scroll down slowly | New cards come up softly, one time each |
| 3 | Hold your thumb on a card for a moment, and slide away | The card presses in softly |
| 4 | Scroll to the middle of the list, wait 2 seconds and tap a card | Its photo grows into the house page |
| 5 | Scroll the house page down and up | The big photo moves slower than the page. No empty edge, and the words are easy to read |
| 6 | Tap the Back button at the top | The photo shrinks, and the list stands at the same place. The cards do not appear again |
| 7 | Tap a card again. Use your phone's own back | The same place in the list, without the shrinking |
| 8 | Load the list again and tap a card at once | The house page opens, maybe with grey shapes first and without the movement. That is right |
| 9 | Log in as Baraka and look at "My rent" | No movement there |

## Do pages open as fast as before?

Yes. I measured the old and the new version by turns, as a phone with a processor 4 times slower. This is the time until the biggest thing on the page shows:

| Page | Before | After |
|---|---|---|
| First page | 420 ms | 416 ms |
| List | 488 ms | 488 ms |
| House page | 912 ms | 908 ms |

- On a computer the differences were 20 ms or less.
- **The phone works a little longer at the start,** about 40 ms in the last measurement. In an earlier one, the first page was faster. So it may be chance, and I cannot say that one effect causes it.
- **After a tap, a house page opens sooner:** 307 ms instead of 578 ms, on a processor 6 times slower with 3G internet. The browser already gets the page while people look at the list.
- **The price:** about 14 KB more internet for each visit to the list. That is small next to the 660 KB of the whole list.

## Is it smooth?

With a processor 6 times slower, like a cheap Android phone. "Missed" means pictures that the screen drew too late.

| Effect | Missed with it | Missed without it |
|---|---|---|
| 1. Photo grows | 20% | Cannot be compared |
| 2. Cards appear | 2% | 4% |
| 3. Card presses in | 5% | Nothing moves then |
| 4. House page on a phone | 6% | 6% |
| 4. First page on a tablet | 5% | 5% |

- **The house photo does not stutter, so it stays on phones.**
- **Effect 1 is still the heaviest,** but it never stops for longer than 35 ms. With a processor 4 times slower it missed nothing.

## Slow internet

I made the house page come 3 seconds late. The grey shapes came after 26 ms, and nothing moved. My first version was wrong here: after a tap nothing showed for 1.6 seconds. The test found it, and it is fixed.

## Good to know

- **A house page can be up to 5 minutes old,** because the browser gets it in the background. So someone can still see a home that was just taken. The database checks every visit request, so nobody can ask to visit a home that is gone.
- **The first page does not scroll on a phone,** so there you see effect 4 only on the house page.
- **Older phones** may show less movement. Every page still works there.
- **The preview page and its videos are gone.** Its useful checks are now part of the normal browser checks.

## Videos and pictures

Computer videos, at real speed: [the photo grows and shrinks](https://github.com/de-hacker369/rental-app/blob/claude/movement/docs/pictures/1-photo-grows.mp4), [cards appear](https://github.com/de-hacker369/rental-app/blob/claude/movement/docs/pictures/2-cards-appear.mp4), [a card lifts](https://github.com/de-hacker369/rental-app/blob/claude/movement/docs/pictures/3-card-lifts.mp4), [the first page](https://github.com/de-hacker369/rental-app/blob/claude/movement/docs/pictures/4-first-page.mp4), [a house page](https://github.com/de-hacker369/rental-app/blob/claude/movement/docs/pictures/5-house-page.mp4). In the second video the list is longer than it is now, so there is something to scroll. I made them picture by picture, so they show the look and not how smooth it is.

[All pictures and videos](https://github.com/de-hacker369/rental-app/tree/claude/movement/docs/pictures)

## Tests

All browser checks passed at the first full run, in both languages, at all 8 widths, in light and dark. The new part checks Back, slow internet, a broken script, an old browser, paper, the empty edge and "reduce motion".

I have stopped here. Tell me what you see in each step. I merge only after your yes.
