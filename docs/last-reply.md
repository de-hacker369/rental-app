# Part 1 is ready for your phone test: account page, privacy and help

Nothing is merged, and your real database did not change. I only looked at it. No new package, and nothing that costs money.

**[Open the preview](https://rental-app-git-claude-account-and-swahili-noob-f6e0.vercel.app)** (log in to Vercel first). The branch is `claude/account-and-swahili`.

## What is new

- **Account page** for owner, tenant and guest, as in your pictures, with Help. "Delete account" says "Coming in version 2" and does nothing.
- **Light or dark:** one button at the top of every page. The app follows the phone until you tap it. Only the full-screen house photo has no button.
- **Privacy policy and Terms of use** open in a new tab, without a Back button. The logo opens the first page.
- **Sign up:** the new tick starts empty, and the server refuses an application without it.
- **No scripts from other websites.** A Content-Security-Policy, a list that tells the browser whose code may run, allows only ours. Your exact words are in CLAUDE.md, with a test.
- All new sentences are in one file, ready for Swahili. Your 30 words with the corrections are in PROJECT.md.

## Phone test

Use the sample people. The passwords are the ones you already have.

| | Who | Do this | You must see |
|---|---|---|---|
| 1 | Guest | Tap the moon at the top. Close the tab and open the preview again | It stays dark, without a white flash |
| 2 | Guest | Tap the sun, so the app is the same as your phone again. Then switch your phone to dark | The app becomes dark by itself. If your phone is dark now, do it the other way round |
| 3 | Guest | Log in page: tap "Privacy policy" at the bottom. Then your phone's back button. Open it again and tap the logo | A new tab. Back brings you to the log in page. The logo opens the first page |
| 4 | Amina | Log in, then Account. Tap Edit, Help, "Privacy policy" and "Delete account" | Everything opens, only "Delete account" does nothing |
| 5 | Amina | Contracts, Rehema, "Print or save as PDF" | Your phone's print page, white, without a menu |
| 6 | Amina | Homes, Goba House, "Make an invite link". Copy it | "Copied" |
| 7 | Guest, in a private tab | Open that link and fill in the form. Tap "Terms of use" in the tick line and come back. Tap "Send application" without that tick | Everything you typed is still there. "Tick this first". **Do not send it** |
| 8 | Baraka | "Add a payment" with a receipt photo, reference TEST, and send it | You come back to My rent, and it says "To confirm" |
| 9 | Amina | Rent, tap Baraka, then "See receipt photo" | The photo opens |
| 10 | Guest | Add the preview to your home screen and open it there. Log in page, "Privacy policy", then back | You can come back, with the phone's button or with the logo |
| | You | Run your saved "Put sample data back" in Supabase | The date is 2026-12-29 |

"Put sample data back" did not change, so the one you saved is right.

I did these steps on the practice copy, and they worked. I did not do the home screen in step 10.

## Pictures

In [docs/pictures](https://github.com/de-hacker369/rental-app/tree/claude/account-and-swahili/docs/pictures), each in light and dark: account, guest, your details, help, privacy, terms, log in and sign up, on a phone and on a computer.

## What I could not test on the preview

The preview asks for your Vercel log in, so I cannot open it. I tested the list of allowed scripts in two other ways, and steps 1, 4, 5, 8 and 9 test it on the preview itself.

| | Practice copy | This app with your real project's address, guest pages only | Preview |
|---|---|---|---|
| Log in | Works | Not tested | Your steps 4 and 8 |
| House photos | Work | Work, also a photo that is stored in Supabase | Your steps 1 and 6 |
| Receipt photos | Work | Not tested | Your steps 8 and 9 |
| Printing a contract | Works, one white A4 page | Not tested | Your step 5 |
| Theme without a flash | Works | Not tested | Your step 1 |

I also cannot test a real home screen app. On some phones the page may open in the same window. Then the form fills itself in again, except the password.

Vercel's own small toolbar may be gone on the preview. That is right, because it is a script from outside.

## Every sentence in the Privacy policy

| Sentence | True because | Where I checked |
|---|---|---|
| **What we keep** | | |
| Your name, phone number and email. | Yes | Tables profiles and phone_numbers, and Supabase's log ins |
| Your homes, rent, payments, receipts and contracts. | Yes | Their tables, and the private folder for receipts |
| An owner's costs. | Yes | Table costs |
| If you ask to visit a home: your name, your phone number, and the day and time. | Yes | Table viewings |
| If you apply for a home: your move-in day and how many people move in. | Yes | Table applications |
| When a tenant stays or leaves: the tenant's answer, the last day and the reason. | Yes | Tables stay_answers, move_outs and tenancies |
| **Who can see it** | | |
| An owner and a tenant see only what belongs to their own home. | The database refuses the rest | The rules on every table, and tests with a second and a third owner |
| When you ask to visit a home, its owner sees your name and phone number. | Only that owner | The rule on viewings |
| When an owner accepts a visit, the guest sees the owner's name, phone number and the place on the map. | Not before | read_visit in the database |
| Everyone can see the homes on the public list. | Yes | The rules for strangers |
| Nobody sees your password. | It is saved scrambled, and no page shows it | All log ins in the real project, looked at only |
| **On your phone** | | |
| Your log in, until you log out. | The only cookie. It goes when you log out | lib/supabase.ts, and a new test |
| Light or dark, if you chose it. | Nothing is kept before you tap | lib/theme.ts, and a new test |
| The private links of your last 5 visits. | Yes | lib/remembered.ts, and a new test |
| Until you close the tab: what you typed in a form (but never your password), the page to go back to, and a link to set a new password. | Yes | 6 files that save something, and a test that fails when a new one comes |
| Your browser also keeps copies of pictures, as it does for every website. | That is how browsers work | Not our code |
| **Against misuse** | | |
| We count wrong log ins and visit requests. Your email, phone number and internet address are scrambled for this, and deleted after about a day. | Two jobs delete them every hour. Nothing older than 26 hours was there | lib/login-limits.ts, and the real project, looked at only |
| **Where it is** | | |
| Supabase stores the data in Germany. | Frankfurt | The settings of the real project |
| Vercel runs the app. | Yes | vercel.json |
| **No trackers** | | |
| No ads, and nobody follows what you do here. | No page asks anything from another website | Every page at 8 widths, and a test of our packages |

Six things are not in your picture or your answers. I added them because they are true: an owner's costs, the move-in day and number of people, the answer about staying or leaving, what a guest sees after an accepted visit, the public list, and the copies of pictures.

## Two ideas for later

1. **Say that the people who run the app can see the data.** You can open all tables in Supabase, but no passwords. I recommend adding this sentence when the lawyer checks the text. It costs nothing.
2. **Say that Vercel and Supabase see internet addresses** when a page opens, like every company that runs websites. I recommend the same moment, because the lawyer knows which words are needed.

## Tests

Every automatic test is green, but not all on the first try:

- Two parts of the log in checks and one page check failed while five parts ran together. Alone, they passed.
- One check of the reset link looked for the form too early. The form came 30 times out of 30, at most 57 ms later, so the test now waits for it.
- One old check said that nothing may stand below "Continue as guest". Your two links stand there now, so I changed that check.

Tell me what you see in each step. I merge only after your yes, and I start part 2 only after that.
