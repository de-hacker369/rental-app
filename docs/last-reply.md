# Step 9, part 1: reading contracts

Part 1 is built and pushed. It is **not merged**, and your real database is **not changed**. Parts 2, 3 and 4 are not started.

**The preview link:** https://rental-app-git-claude-gifted-johnson-g7rlin-noob-f6e0.vercel.app

Vercel asks for its own log in first. Use your Vercel account there, not Amina's.

## Before your phone test

Today the contracts in your real database hold only the facts (home, days, rent). The 9 rules are not saved there yet. They come with the new "Put sample data back" command.

1. Open [the new put-sample-data-back.sql](https://github.com/de-hacker369/rental-app/blob/claude/gifted-johnson-g7rlin/supabase/put-sample-data-back.sql) and copy all of it.
2. In Supabase, open your saved query, replace the old text with the new one, and save it.
3. Run it. As before, it also removes accounts that were made by applying for a sample home, if nothing links them to another home. It does not touch your own property.

If you skip this, the pages still work. You then see only the facts, and a line that says the rules were not saved.

The result has one new number, `contracts_on_other_homes`. It only counts.

## What you can do now

- **The owner** opens Contracts and sees all contracts. In "Signed by both", the contract that ends first is at the top. Juma's contract ends in 33 days, so it has its own card. Old contracts open with a tap.
- **The tenant** opens Contract and sees how long it still runs, the rent and the main rule. "Read the whole contract" opens the full text. Someone who moved out can still read their old one.
- **Both** read the same Swahili text, with your new words for rules 4 and 5 and the new rule 9. The English says "Only the Swahili text counts", also on a phone.
- **Printing** gives one white A4 page, also when the app is dark.

## How to print, tap by tap

First open a contract and tap **Print or save as PDF**. A PDF is a file that looks the same on every phone and printer.

**iPhone, in Safari**
1. Apple's print screen opens, with a small picture of the page.
2. For paper: choose your printer, then tap **Print**.
3. For a PDF: tap the **Share** button (a square with an arrow up) in the print screen, then **Save to Files**, then **Save**.

**Android, in Chrome**
1. The print screen opens. Tap the line at the top with the printer's name.
2. For a PDF: choose **Save as PDF**, tap the round **PDF** button, then **Save**.
3. For paper: choose your printer and tap the round **print** button.

**In the app opened from the home screen**
1. Tap the same button. If the print screen opens, do the same as above.
2. If nothing opens, a short help appears after about 1 second. Tap **Copy**, open Safari or Chrome, and paste the link.
3. Log in there. You land on Homes (the owner) or My rent (a tenant). Open the contract again from the menu, and tap the same button.

Why this help: developers report that on some versions of iOS 27, printing does nothing in an app on the home screen, and gives no message ([one report](https://github.com/kylehoehns/benchcard/issues/500), [another](https://github.com/computi71/bandregie/issues/435)). I found no word from Apple about it.

**What I tested:** the printed page in a computer's Chromium browser, and the help on a pretend phone that does nothing. **What I could not test:** a real iPhone or Android phone, a real printer, and the app on a real home screen. The names of the buttons on your phone can be a little different. So please test this part yourself.

## Your phone test

1. Log in as Amina. Open **Contracts**. Juma has his own card. Under "Signed by both" you see Baraka, Rehema, Neema and Asha, in that order.
2. Tap **6 old contracts**. The list opens, the newest first.
3. Open Rehema's contract. Read rules 4, 5 and 9.
4. Tap **Read it in English**. The last line is "Only the Swahili text counts."
5. Tap **Print or save as PDF** and save it. Open the file: one white page, without the menu.
6. Switch to dark in Account, and look at the contract again. The paper stays white.
7. Log in as Rehema. Open **Contract**: "9 months left". Tap **Read the whole contract**. It is the same text.
8. The home screen test: open the preview in your browser, add it to your home screen, open it from there, and print again. If Vercel's log in makes this too hard, skip it. You can then test it on the main address after the merge, before part 2.

Please tell me which phone you used, and what happened in steps 5 and 8.

## The pictures

These are the real pages, with sample data. On the left light, on the right dark.

**The owner's list**

![The list on a phone](pictures/01-list-phone.jpg)
![The list on a computer, light](pictures/01-list-computer-light.jpg)
![The list on a computer, dark](pictures/01-list-computer-dark.jpg)

**One contract, for the owner**

![A contract on a phone](pictures/02-contract-phone.jpg)
![A contract on a computer, light](pictures/02-contract-computer-light.jpg)
![A contract on a computer, dark](pictures/02-contract-computer-dark.jpg)

**The tenant's page**

![My contract on a phone](pictures/03-my-contract-phone.jpg)
![My contract on a computer, light](pictures/03-my-contract-computer-light.jpg)
![My contract on a computer, dark](pictures/03-my-contract-computer-dark.jpg)

**The tenant reads it, with the English open**

![Reading on a phone](pictures/04-read-phone.jpg)

**The help when printing does nothing**

![The help on a phone](pictures/05-help-phone.jpg)

**Someone who moved out**

![Moved out, on a phone](pictures/06-moved-out-phone.jpg)
![Moved out, on a computer, light](pictures/06-moved-out-computer-light.jpg)
![Moved out, on a computer, dark](pictures/06-moved-out-computer-dark.jpg)

**The printed page**

![The printed contract](pictures/07-printed.jpg)

## Good to know

- **Your answers** for all four parts are in PROJECT.md, "Contracts and moving out". "Make the contract" and "Accept a new tenant early" are in Later. The pictures of the plan are now in docs/step-9.
- **Someone you accept in the app today** has no contract yet. Contracts says so, and signing comes in part 2.
- **The tests:** every browser check passes on the practice copy, at 8 screen sizes, in light and dark. The tests for "Put sample data back", the database rules, visits and rent pass too. Another owner or tenant cannot open a contract that is not theirs.
- **One old file is not used any more:** components/coming-soon.tsx, the old "Coming soon" page. I did not delete it, because your rules say to ask first. I suggest yes. Nothing on the screen changes.

## What I need from you

1. Did the phone test work, and may I merge part 1?
2. May I delete components/coming-soon.tsx?

After that I make the pictures you asked for before part 2: Daudi waiting for Amina to sign, the tenant's cancel page, and pictures 8 and 12 again. I start building part 2 only after your yes.
