# Round 2 is ready: the owner's pages in Swahili and English

Nothing is merged. I did not touch your real database. No new package, and nothing that costs money.

- **[Open the preview](https://rental-app-git-claude-swahili-noob-f6e0.vercel.app)** (log in to Vercel first)
- **[The Swahili words](https://github.com/de-hacker369/rental-app/blob/claude/swahili/docs/swahili-words.md)**. Round 2 starts at number 879, at the end of the list
- [Pictures](https://github.com/de-hacker369/rental-app/tree/claude/swahili/docs/pictures) of 12 owner's pages, phone and computer, light and dark

## Your phone test, about 10 minutes

You need no private tab and no Supabase command. You confirm, send and save nothing, so the sample data stays as it is.

| | Do this | You see |
|---|---|---|
| 1 | Log in as Amina. If the app is in English, tap "Account", then the row "Language" | Everything is in Swahili |
| 2 | Tap "Nyumba" | "Nyumba zako leo" and "Baraka anadaiwa 450,000, na watu 3 wanasubiri jibu lako." |
| 3 | Tap "Ona ujumbe" | The ready message to Baraka in Swahili. Do not send it |
| 4 | Tap "Kodi" | "Nani bado anadaiwa kodi" |
| 5 | Tap Rehema, then tap "Thibitisha" once. In the box, tap "Ghairi" | "Una uhakika?" After "Ghairi" nothing is confirmed |
| 6 | Tap "Nyumba", then the card "Faida ya Desemba". Tap "Miezi 3" | "Hali ya nyumba zako" and "Oktoba hadi Desemba 2026" |
| 7 | Tap "Nyumba", then "Maombi yote", then Grace | "Grace anataka kuona nyumba" and "saa 4 asubuhi (10:00)". Do not answer |
| 8 | Tap "Nyumba", then the plus. Leave everything empty and tap "Endelea: picha na maelezo" | "Andika jina, kwa mfano Sinza Rooms" |
| 9 | Tap "Mikataba", then Juma | "Mkataba wa Juma", with the contract's own text |
| 10 | Tap "Akaunti", then the row "Lugha" | Everything is in English again |

I did these steps myself on the practice copy, on a phone size. I cannot open the preview, because it asks for your Vercel log in.

## How to correct the words

Write only the number and your words, such as: **879. Maneno mapya**. Start with 879 to 905, where I am least sure. Each has my question below it. Numbers 1 to 878 are the same as in round 1.

## Good to know

- **Sentence 538 is right now:** "The 1 month is owed again", and "The 2 months are owed again". I checked every other sentence that counts, and a test now watches them.
- **The security skill** is in step 11 of PLAN.md, for the practice copy only. I have not used it.
- **Room names:** when an owner types "Chumba 2", the app saves "Room 2". So each person reads it in their own language.
- **WhatsApp messages** are in the language that the owner uses in the app.
- **Still in English:** what an owner typed, such as "Night guard", and the password email that Supabase sends. The calendar of a date field follows the phone.

## Tests

Every owner's page passed in Swahili and in English at all 8 widths, in light and dark. Every check is green in the end, but not at the first try:

- The checks found real mistakes of mine, and I fixed them. The biggest one: the contracts list had lost the year of each end date. Also, the button "Haijapokelewa" did not fit at 600 px, and the tenant's contract page was too wide at 900 px.
- The log in check and a few others stopped while the computer was very busy, or because a test itself was wrong. I ran those parts again alone, and they passed.

## What I need from you

1. Your corrections by number, or "no corrections".
2. What you see in each step of the phone test.
3. One file does nothing any more: app/owner/account/layout.tsx. May I delete it?

I merge only after your yes.
