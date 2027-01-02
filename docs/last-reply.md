# Round 1 is ready: Swahili for guests, log in and tenants

Nothing is merged. I did not touch your real database. No new package, and nothing that costs money.

- **[Open the preview](https://rental-app-git-claude-swahili-noob-f6e0.vercel.app)** (log in to Vercel first)
- **[The Swahili words, with a number](https://github.com/de-hacker369/rental-app/blob/claude/swahili/docs/swahili-words.md)**
- [Pictures](https://github.com/de-hacker369/rental-app/tree/claude/swahili/docs/pictures), phone and computer, light and dark

## How to correct the words

Write only the number and your words, such as: **12. Maneno mapya**. Skip what is good. Start with numbers 1 to 30, where I am least sure. Each of them has my question below it. The whole list has 878 sentences, so you can send your corrections in parts.

## Your phone test, about 10 minutes

You need no private tab and no Supabase command. You send and save nothing, so the sample data stays as it is. First log out, if you are logged in on the preview.

| | Do this | You see |
|---|---|---|
| 1 | Open the preview. If it is in English, tap "Kiswahili" next to the moon | "Pata nyumba ya ndoto zako" |
| 2 | Tap "Tafuta nyumba", then Tegeta House, then "Omba kuona nyumba" | "Njoo uone Tegeta" |
| 3 | Type a made-up name, choose "saa 8 mchana (14:00)", then tap "English". Do not send | The page is in English. The name and the time are still there |
| 4 | Tap "Kiswahili". Close the tab and open the preview again | It is still in Swahili |
| 5 | Open a home from the list, tap "Akaunti" in the menu, then "Sera ya faragha" | The Privacy policy in Swahili, in a new tab |
| 6 | Go back, tap "Ingia", leave both fields empty and tap "Ingia" | "Andika barua pepe yako" and "Andika nenosiri lako" |
| 7 | Log in as Baraka | "Karibu nyumbani, Baraka" and "Imechelewa siku 28" |
| 8 | Tap "Ongeza malipo", look, and go back. Do not send | "Andika malipo yako" |
| 9 | Tap "Mkataba", then "Soma mkataba wote" | The contract with its own text, as before |
| 10 | Tap "Akaunti", then the row "Lugha". Tap the same row again | First everything is in English, then in Swahili again |
| 11 | Tap "Toka" and log in as Amina | Her pages are still in English. That is right in round 1 |

I did these steps myself on the practice copy, on a phone size.

## Good to know

- **The owner's pages are English until round 2.** Only Account, Your details and Help change for an owner now. Help already names some owner's buttons in Swahili that come in round 2.
- **Tenants have no small button next to the moon.** For them it is the row "Lugha" on the account page, as in your picture.
- **The password email stays in English**, because Supabase sends it.
- **The calendar of a date field follows the phone**, not our app.
- **"DAWASA and a tank" stays in English**, because an owner typed it.
- **The Privacy policy** has one new sentence under "On your phone": "Your language, if you chose it."

## Tests

All tests are green now. A new test fails when a sentence is missing in one language. Another looks for English words on every Swahili page and for words that are cut off, at all 8 widths, in light and dark.

The tests found these things, and I fixed them:
- On very small phones the Swahili log in page did not fit without scrolling.
- At tablet size, some buttons and days were too narrow for the longer words.
- The names of the photos, such as "Living room", were still in English.
- One old check could pass while it looked at the wrong page. Now it cannot.

Not everything was green on the first try. Three parts failed later, because the log in check left Rehema with another password, and because I ran two heavy tests at the same moment. Both were faults in the tests, not in the app. The parts passed when they ran again on a fresh build.

## What I need from you

1. Your corrections by number.
2. What you see in each step of the phone test.

I start round 2, the owner's pages, only after your yes. The merge comes once, at the very end.
