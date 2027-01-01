# Step 9, part 3: the real database is ready for your phone test

The fix is done, all tests are green, and your real database has the 20 changes. Nothing else in it changed. Part 3 is not merged.

**Three links**

- Preview: https://rental-app-git-claude-gifted-johnson-g7rlin-noob-f6e0.vercel.app
- The new "Put sample data back": https://github.com/de-hacker369/rental-app/blob/claude/gifted-johnson-g7rlin/supabase/put-sample-data-back.sql
- New passwords for the 7 test log ins, only if you need them: https://github.com/de-hacker369/rental-app/blob/main/supabase/new-tester-passwords.sql

## 1. The fix

You were right. I first made a test for it, and the database refused the undo, exactly as you said.

- **Undo the next morning works now.** An undo is never earlier than its "Moved out".
- **The newest one always counts.** Each "Moved out" now has a number. The app looks at the number, not at the clock. If someone is marked again, My rent and your page show only the newest one. The contract page keeps the older undo, as agreed.
- **Tests:** in the database, in the app's own calculation, and in a real browser: marked late in the evening, undone the next morning, marked again, and undone again.

This is inside changes 1 and 8 of your list, so there are still 20.

## 2. Tests, all run again

| | Result |
|---|---|
| Browser checks, every page at 8 widths, light and dark | All pass |
| Smaller tests | 358 pass |
| Database checks | 642 pass |
| The database against lib/rent.ts | Same in 400 made-up cases |
| "Put sample data back", twice in a row | Passes, and leaves other homes alone |
| GitHub's own tests | Pass |
| The app that is online now, with the new database | Works |

The online app gave one red line. That was the old test itself: it still looks for Salma's old contract date, which you changed in question 1.

## 3. The real database, before and after

| | Before | After |
|---|---|---|
| Accounts and log ins | 15 | 15, all the same |
| Properties, yours too | 8 | 8, all the same |
| Tenancies | 14 (6 active) | 14 (6 active), all the same |
| Contracts | 15 | 15, all the same |
| Payments | 45 | 45, all the same |
| "Moved out" records | did not exist | 0, a new empty table |

- I compared every record, not only the counts: also rooms, photos, costs, signatures, visits, applications, files and the lock. Nothing is different.
- All rules in the real database are exactly the same as on the practice copy, where everything was tested.
- The app online now works: 7 guest pages open without errors, private pages ask for a log in, and a made-up log in gets the normal message. I have no passwords, so I could not look inside.

## 4. Your phone test

**First, once:** open the new "Put sample data back" (link above), copy all of it, and replace your saved query in Supabase with it. Then run it. Do not use the old one any more.

Vercel asks for its own log in first. Use a normal tab for Amina, and a private tab for Baraka.

| | Who | What you do | What you must see |
|---|---|---|---|
| 1 | Amina | Rent, Baraka, "Baraka moved out", 28 December 2026, "Rent was not paid" | Baraka still owes 150,000, and Room 2 is empty |
| 2 | Baraka | Log in | "You moved out on 28 December 2026", the reason, and "Ask Amina on WhatsApp" |
| 3 | Amina | "Record old rent", first 100,000, then 50,000 | First "Owes TZS 50,000", then "Nothing owed" |
| 4 | Amina | "Undo", "Yes, undo it" | Baraka lives there again, is paid until 31 December, and **still owes 300,000 of the 3 months** |
| 5 | Baraka | Load the page again | "Amina undid it on the same day", and the same 300,000 |
| 6 | Amina | Tap "Baraka moved out" again | Only from 31 December 2026, because the paid time is protected |
| 7 | Amina | Rent, Rehema, "Rehema moved out" | "First answer Rehema's payment" |
| 8 | Joseph | Log in, tap "Still living here" | The question about Salma goes away |
| 9 | Joseph, if you like | In the evening: Rent, Salma, "Salma moved out", 29 December 2026. The next morning: "Undo" | The undo works. This is the mistake you found |

**After the test:** run "Put sample data back" again.

Until the merge, please use only the preview for "Moved out". The app on the main address has no Undo yet.

## 5. Written down, not built

- **PROJECT.md:** the plain header without the house photo for a tenant who left.
- **PLAN.md, step 11:** the security test on the practice copy, the speed test behind the log in, and the pale text on /where.
- **One thing to know:** CodeQL is free only while this repository is public. So I wrote that it must run before you make the repository private.

## 6. The real pages

These are the same as last time.

Fake people only. Phone: light left, dark right. Computer: light above, dark below.

**1. Baraka owes rent**

"Remind on WhatsApp" has a ready message. "Baraka moved out" is at the bottom.

![Phone](pictures/01-late-tenant-phone.jpg)
![Computer](pictures/01-late-tenant-computer.jpg)

**2. Joseph's first page asks about Salma**

Only after the contract and the paid time have both ended.

![Phone](pictures/02-question-phone.jpg)
![Computer](pictures/02-question-computer.jpg)

**3. The day and the reason**

The day is empty at first. What Baraka still owes changes with the day you choose.

![Phone](pictures/03-form-phone.jpg)
![Computer](pictures/03-form-computer.jpg)

**4. Are you sure?**

![Phone](pictures/04-are-you-sure-phone.jpg)
![Computer](pictures/04-are-you-sure-computer.jpg)

**5. A payment waits, so answer it first**

![Phone](pictures/05-first-answer-phone.jpg)
![Computer](pictures/05-first-answer-computer.jpg)

**6. Amina, after "Moved out"**

![Phone](pictures/06-owner-after-phone.jpg)
![Computer](pictures/06-owner-after-computer.jpg)

**7. Baraka, after "Moved out"**

With the button to ask Amina.

![Phone](pictures/07-tenant-after-phone.jpg)
![Computer](pictures/07-tenant-after-computer.jpg)

**8. Old rent, also in parts**

The page counts what is left.

![Phone](pictures/08-old-rent-phone.jpg)
![Computer](pictures/08-old-rent-computer.jpg)

**9. Baraka's old home: the number, never the map**

![Phone](pictures/09-tenant-home-phone.jpg)
![Computer](pictures/09-tenant-home-computer.jpg)

**10. Undo asks first, and says what is owed again**

![Phone](pictures/10-undo-phone.jpg)
![Computer](pictures/10-undo-computer.jpg)

**11. Amina after the undo: your point 1**

Paid until 31 December, and 300,000 of the 3 months still owed.

![Phone](pictures/11-owner-undone-phone.jpg)
![Computer](pictures/11-owner-undone-computer.jpg)

**12. Baraka after the undo: the same numbers**

![Phone](pictures/12-tenant-undone-phone.jpg)
![Computer](pictures/12-tenant-undone-computer.jpg)

**13. A guest whose visit was already accepted: your point 4**

The map and the number are gone too.

![Phone](pictures/13-guest-phone.jpg)
![Computer](pictures/13-guest-computer.jpg)

**14. The paid time is protected**

![Phone](pictures/14-paid-time-phone.jpg)
![Computer](pictures/14-paid-time-computer.jpg)
