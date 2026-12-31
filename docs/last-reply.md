# The shared log ins are locked, and the security step is merged

**Main address:** https://rental-app-neon-eta.vercel.app

Your own property and all accounts are the same as before. Step 9 is not started.

## 1. The lock

A tester can no longer change the password or email of Amina, Rehema, Baraka, Asha, Juma, Joseph or Salma. Not in the app, and not around it.

**Your real database**
- I compared 29 things just before and just after: your own property, all accounts, every log in and all other data. **Everything is the same.**
- There are 16 accounts now: the 15 first ones, and one that you made when you tested applying.
- All 7 log ins are in the lock.

**Tried on the practice copy, with the lock on**

| What | Result |
|---|---|
| Normal log in with all 7 | Works |
| Change the password or email of one of the 7, around the app | Refused |
| Someone else changes their own password | Works |
| Your password command | Works |
| "Put sample data back" | Works, and the lock stays on |
| Change Amina's email with the new command | Works |
| Take the lock off with the new command | Works |

I have no passwords for the real project, so please log in once as Amina to be sure.

## 2. "Forgot password"

Everyone sees one new line on this page. It is the same for every email, so it never tells who has an account.

| Phone | Computer |
|---|---|
| <img src="pictures/35-forgot-phone.jpg" width="240" alt="Forgot password on a phone"> | <img src="pictures/35-forgot-computer.jpg" width="480" alt="Forgot password on a computer"> |

Someone who opens the link of a locked log in and types a new password sees this:

| Phone | Phone, dark | Computer |
|---|---|---|
| <img src="pictures/37-shared-phone.jpg" width="220" alt="This password stays the same, on a phone"> | <img src="pictures/dark-37-shared-phone.jpg" width="220" alt="The same page in dark"> | <img src="pictures/37-shared-computer.jpg" width="440" alt="The same page on a computer"> |

Only Amina has a real email. The other 6 have a made-up one, so their link reaches nobody. That is why the line is already on the first page.

**This is also true for you:** you cannot use "Forgot password" for Amina now. If you lose the password, run your password command.

## 3. Your commands

For each one: open the link, copy everything, then in Supabase: SQL Editor > new query > paste > Run.

**After each tester, in this order:**
1. Put the sample data back: https://github.com/de-hacker369/rental-app/blob/main/supabase/put-sample-data-back.sql
2. Make 7 new passwords: https://github.com/de-hacker369/rental-app/blob/main/supabase/new-tester-passwords.sql . They are shown only once. It also logs everyone out, you too. Wait 1 hour before the next tester.

**Only when you need them. I did not run them:**
- **Another email for Amina:** https://github.com/de-hacker369/rental-app/blob/main/supabase/change-amina-email.sql . Type the new email in the line that says TYPE THE NEW EMAIL HERE. Type it only in Supabase, not in the file on GitHub, because everyone can read that. The password stays the same.
- **Take the lock off:** https://github.com/de-hacker369/rental-app/blob/main/supabase/remove-lock.sql . Do this when the testing is over. Make 7 new passwords first.

## 4. "Before real users" in HANDOFF.md

Added, and nothing of it is built:
- the backup plan
- both missing browser protections
- the old password or an email code before a password change
- a yes from both the old and the new email address
- a warning email when a password or email changes
- a second code at log in for owners

Supabase already has a setting or a ready-made part for the last four. The warning email needs our own email service first, and that is already on the list.

## 5. What I tested

- Every browser check, on phone, tablet and computer sizes, in light and dark: all pass. 124 of them are new, for the lock.
- The normal tests (326), the database rules (408) and the "Put sample data back" test: all pass.
- The main address after the merge: 9 pages on a phone and a computer size, no errors and no broken photos. The new line on "Forgot password" is there, and a made-up log in gives the normal message.
- I cannot test on a real phone from here.
