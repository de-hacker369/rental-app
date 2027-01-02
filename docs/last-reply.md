# "Swahili and English" is done and on main

The whole app is now in Swahili and English on [the live app](https://rental-app-neon-eta.vercel.app).

| | Result |
|---|---|
| Your corrections | All 11 are in the app and in [the word list](https://github.com/de-hacker369/rental-app/blob/main/docs/swahili-words.md) |
| The longer words | They fit on every page at all 8 widths, in light and dark |
| The empty file | app/owner/account/layout.tsx is deleted |
| The merge | A merge commit, af6fd52. No squash, no force push, and no branch deleted |
| The live app | 11 guest pages open in Swahili on a Swahili phone, and in English on an English phone. All photos show, and the browser blocks nothing of ours |
| The language button | One tap changes it, and the next page remembers it |
| /owner and /tenant | Ask for a log in |
| GitHub on main | Green after the merge |
| The real database | I did not touch it |

I checked the live app only as a guest, because I have no passwords for it. You tested the pages behind the log in on the preview.

## Three things to know

- **The numbers after 1657 moved by 2.** The word list now shows both forms, one room and more rooms. So 1657 is "‹rooms› hakijalipiwa kodi", and your "vimelipiwa sehemu" and "kimelipiwa sehemu" are 1658 and 1659.
- **Number 1357 was our mistake.** "Aliona nyumba" broke our own rule, and my tests did not see it. Thank you for finding it.
- **One log in check failed in the full run.** The check looked for a form before the page had drawn it. The app was right. The check now waits for the form, and the log in part passed 3 times in a row before the merge.

## Next

The next step in the plan is "Movement on the guest pages". I have not started it. I wait for your message.
