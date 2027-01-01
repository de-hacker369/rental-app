# Part 4: the real database is ready for your phone test

Your real database has the 21 changes, and nothing else in it changed. Part 4 is not merged.

**The branch:** claude/adoring-hopper-3ab1bi. This session has its own branch, so I started it from 48060b7.

**Three links**

- Preview: https://rental-app-git-claude-adoring-hopper-3ab1bi-noob-f6e0.vercel.app
- The new "Put sample data back": https://github.com/de-hacker369/rental-app/blob/claude/adoring-hopper-3ab1bi/supabase/put-sample-data-back.sql
- "Change the day": https://github.com/de-hacker369/rental-app/blob/claude/adoring-hopper-3ab1bi/supabase/change-the-day.sql

**The preview:** the address is right and Vercel built it without errors, after the database change. Vercel asks for its own log in first, so I cannot look inside. Instead I ran the same code on my computer with your real database, and the guest pages open there without errors. You are the first to see the preview itself.

## 1. Tests on the practice copy, before the change

| | Result |
|---|---|
| Browser checks, 30 parts, every page at 8 widths, light and dark | All pass |
| Database checks | 826 pass |
| The database and the app compared, in 800 made-up stays | The same |
| Privacy checks | 94 pass |
| Smaller tests | 310 pass |
| "Put sample data back" | Passes |

Two browser parts, log in and widths, had 4 failures the first time. Three pages opened too slowly while the computer was starting five checks at once, and one page was checked before it was ready. I ran both parts again, and all 7,266 checks passed.

## 2. The real database, before and after

| | Before | After |
|---|---|---|
| Accounts and log ins | 15 | 15, all the same |
| The 7 testers' emails and passwords | 7 | 7, all the same |
| Your own property, its rooms, photo and map link | | All the same |
| Tenancies | 12 | 12, all the same |
| Contracts | 12 | 12, all the same |
| Payments | 48 | 48, all the same |
| Answers "staying or leaving" | did not exist | 0, a new empty table |

- I compared every record in 57 tables, not only the counts.
- All rules are exactly the same as on the practice copy, where everything was tested.
- The migration (the file with the change) has the number of the real project: 20270101170557.

## 3. The live app and the speed

- **The live app works** with the new database: the guest pages open without errors, private pages ask for a log in, and a made-up log in gets the normal message.
- **Reading the day** takes 2 to 3 milliseconds inside Supabase. With the way to Vercel and back it is about 20 to 35 milliseconds, far less than a blink. The app asks it together with its other questions.
- **Not tested:** pages behind the log in, on the real database. I have no passwords. Your phone test does that.

## 4. Your phone test

**Prepare once, in Supabase's SQL Editor**

1. Open the new "Put sample data back", copy all of it, and replace your saved query with it. Do not use the old one any more.
2. Open "Change the day", copy it, and save it as a new query.

You log in as Amina, Baraka, Rehema and Asha. Use a normal tab for Amina, and a private tab for the others. Vercel asks for its own log in first.

| | Who | What you do | What you must see |
|---|---|---|---|
| | You | Run "Put sample data back" | The date is 2026-12-29 |
| 1 | Amina | First page, "See the message" at "Time to meet Baraka" | The message names no day to leave, because the month ends in 2 days |
| 2 | Baraka | "I want to leave". Try 15 January 2027, then 31 December 2026 | First: "Rent is paid 3 months each time." Then: TZS 150,000 to pay. Save it |
| 3 | Baraka | "I am staying", yes. Then "I want to leave" again, 31 December | TZS 450,000 again. Do not save |
| 4 | Baraka | "Add a payment", type 150,000 | "After it you still owe TZS 300,000". Do not send |
| 5 | Rehema | "I want to leave", 31 December 2026, then the button. At "Are you sure?" tap Cancel | TZS 450,000 is not refunded if Amina confirms it |
| 6 | Amina, then Rehema | Amina: Rehema's payment, "Not received". Rehema: "I am staying" | Amina first reads "No answer yet", then: Rehema told you: "I am staying" |
| 7 | Asha | Contract, "I want to leave", 28 February 2027, save | TZS 1,800,000 is not refunded, then "Are you sure?" |
| 8 | Amina, then a guest in a private tab | Amina: "Find a new tenant", "Find a new tenant now". Guest: Mbezi House, "Ask to visit", send it, keep the page open | Free from 1 March 2027 |
| 9 | Asha | "I am staying", yes. Then open the guest's page again | "The tenant is staying". Mbezi House is not on the list any more |
| 10 | Asha | "I want to leave", 31 January 2027, save | TZS 2,400,000 is not refunded |
| 11 | Asha | "Change the day", type 1 June 2027, tap "Pay the next 6 months". Type the reference TEST, tap "Send to the owner", then Cancel | "You told Amina that you leave on 31 January 2027. This pays for the time after that day. Are you staying?" After Cancel nothing is sent |
| | You | Run "Change the day" in Supabase. The date in it is already right | "The app now thinks that it is 2 February 2027" |
| 12 | Amina | First page, then Rent | 4 tenants owe 2,400,000. Juma: "pay by 3 February", not pink |
| 13 | Amina | "Asha moved out", 31 January, "The tenant chose to leave" | It works, although Asha paid until 31 May |
| | You | Run "Put sample data back" | The date is 2026-12-29 again |

In step 11, "Change the day" is a button in the app, where Asha changes the last day. It is not the Supabase command.

During the test, nobody should use the main address. The day changes in the database for everyone, but the app there still believes that it is 29 December.

## 5. After your test

Tell me what you saw. If all is right, say yes to the merge. After the merge I will tell you when you can remove DEMO_TODAY in Vercel.
