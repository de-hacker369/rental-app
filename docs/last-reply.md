# Prime Haven is ready for your phone test

Both parts are on the branch claude/prime-haven. Nothing is merged. I did not touch your real database.

- **[Open the preview](https://rental-app-git-claude-prime-haven-noob-f6e0.vercel.app)** (log in to Vercel first)
- [Pictures](https://github.com/de-hacker369/rental-app/tree/claude/prime-haven/docs/pictures) for phone and computer, in light and dark, with the new logo in 09-logo.jpg
- [The word list](https://github.com/de-hacker369/rental-app/blob/claude/prime-haven/docs/swahili-words.md)

## Your phone test, about 5 minutes

You send and save nothing. If the app is in English, change the language first.

| | Do this | You see |
|---|---|---|
| 1 | Open the log in page | The picture of the logo with "Prime Haven" |
| 2 | Tap "Sera ya faragha" at the bottom | A new tab with "Prime Haven" at the top |
| 3 | Go back and log in as Juma. Tap "Ona risiti" at a payment, then "Shiriki kwa WhatsApp" | WhatsApp opens with "Risiti ya Prime Haven". Do not send it |
| 4 | Tap "Mkataba", "Soma mkataba wote", then "Chapisha au hifadhi kama PDF" | "Prime Haven" below the two signatures. Then cancel |
| 5 | Tap "Akaunti", then "Msaada" | "Ninamwambiaje mwenye nyumba kuwa ninahama?" |
| 6 | Log in as Amina. Tap "Akaunti", then "Msaada" | At "Ninasahihishaje kosa?": "Lazima uandike sababu. Kumbukumbu ya zamani inabaki, na mpangaji wako ataona zote mbili." |

I did these steps myself on the practice copy at phone size. I could not open WhatsApp or the print window there, so I checked the text of the message and made the printed page as a picture.

## What changed

- **Swahili:** all your corrections are in, and 828 in English too. You were right: a correction can be corrected again.
- **The name** stands in one place in the code, lib/app-name.ts. If the register refuses it, we change that file, the two logos from Figma and the word list.
- **The logo:** both files come from Figma as they are.

## Good to know

- **The two new logo files are on no page yet.** The pages show the small picture with the name as text next to it. That was already so with the old logo.
- **The receipt page** shows the name in the WhatsApp text and in the title of the tab, not on the receipt itself. That was also so before.
- **The name under the icon:** after the merge, a phone that already has the app on its home screen can still show "Prime Rentals". Remove the icon and add it again.

## Tests

All tests are green, at all 8 widths, in light and dark and in both languages. A new test fails when "Prime Rentals" is on a page.
