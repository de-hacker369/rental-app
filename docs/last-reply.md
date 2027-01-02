# The movement preview is ready

Nothing is built in the app. I only made one preview page, on the branch `claude/movement`. Your real database is not touched.

**[Open the preview](https://rental-app-git-claude-movement-noob-f6e0.vercel.app/movement)** (log in to Vercel first)

Each effect has a "Play again" button, its time, and a video of the same effect on a computer. After a tap, the page also says how smoothly your own phone drew it. The homes are samples, and no page links to this page. On the live address it does not exist.

## My advice

| Effect | Time | Phone | Tablet | Computer |
|---|---|---|---|---|
| 1. A photo grows into the house page | 350 ms | Yes | Yes | Yes |
| 2. Cards appear softly | 350 ms each | Yes | Yes | Yes |
| 3. A card presses in on a tap, or lifts under the mouse | 150 ms, 250 ms with a mouse | Yes | Yes | Yes |
| 4. The big photo moves slower | Follows your thumb | **No** | Yes | Yes, but you hardly see it |

ms means milliseconds. 1,000 ms is one second.

**Why not effect 4 on phones:** it did not stutter. But our first page fits on a phone screen and does not scroll, so nothing would move. On a computer the page scrolls only a little, so the photo moves about 28 px. On a tablet you really see it.

## What I measured

I made the processor of my test browser 4 and 6 times slower, to act like a cheap Android phone. A screen shows about 60 pictures a second. "Missed" means pictures that came too late. Each number is the middle one of 5 tries.

| Effect | Missed, 4 times slower | Missed, 6 times slower | The same without the effect, 6 times slower |
|---|---|---|---|
| 1. Photo grows | 4% | 15% | Cannot be compared |
| 2. Cards appear | 0% | 1% | 3% |
| 3. Card presses in | 2% | 8% | 13% |
| 4. Slow photo, phone size | 0% | 3% | 3% |
| 4. Slow photo, whole tablet screen | 0% | 3% | 3% |

- **Effects 2, 3 and 4 add no stutter.** Small differences are chance.
- **Effect 1 is the heaviest.** On the slowest setting it misses about 1 picture in 7, but never waits longer than 34 ms. It also starts about 0.1 to 0.2 seconds after the tap, because the browser first takes a picture of both pages. The movement itself took 469 ms there, so still under half a second.
- **A slowed-down computer is not a real cheap phone.** Your own phone is the better test.

## Good to know

- **Do pages open as fast as now?** I cannot measure that yet, because the guest pages have not changed. The rules for the movement are about 1 KB, and there is no package. I measure it when it is built, before you say yes to the merge.
- **Reduce motion:** nothing moves, and no card waits. The videos play only when you tap them.
- **Effect 2 needs a long list.** On a computer, all sample homes are already on the screen, so no card appears later. I made the list longer in that video.
- **The videos** were made picture by picture on the practice copy, so they show how it looks, not how smooth it is.
- **Tests:** the preview page passes at all 8 widths, in light and dark. I did not run the browser checks of the other pages, because nothing in them changed.

## What I need from you

1. Which effects do you want: 1, 2, 3 and 4?
2. Is effect 4 only for tablets and computers fine?
3. Is anything too fast, too slow or too strong?

I build it in the app only after your yes.
