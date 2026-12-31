# Step 8 is online, and the security step is ready

**A. Step 8 is merged and works on the main address:** https://rental-app-neon-eta.vercel.app

**B. The security step is on its own branch and is not merged.** No page of the app changed. I did not touch your own property or the real database.

## A. Step 8

- I opened 9 pages of the main address in a real browser, at a phone and a computer size: the first page, areas, homes, two homes, "Ask to visit", a private link and an invite that do not exist, and log in. No errors, no broken photos, no sideways scrolling.
- I did not send a visit request or log in there, because that writes in your real database.
- **"Put sample data back":** https://github.com/de-hacker369/rental-app/blob/main/supabase/put-sample-data-back.sql . Replace your saved query with this one.

## B1. Forbidden extra fields: nothing extra is saved

I sent fields that nobody may send (role, owner, user id, status, price and more) straight to the server, as a guest, a tenant, the right owner and the other owner.

| Where | What I did | Result |
|---|---|---|
| Every form (28) and every photo address (4) | Sent each one normally and with the extra fields ("Forgot password" and "New password" only with them) | Nothing extra was saved |
| Every table | 653 tries to write a forbidden column | All refused |
| Homes, money and tenants of someone else | Tried to change, delete and add | Nothing changed |
| Role "owner" on a tenant's own account | Wrote it there, then opened the owner's page | Still a tenant |

It is a test now. If we add a form or a table later and forget it there, the test fails. I also broke three rules on purpose, and it noticed all three.

## B2. Unsafe packages

A package is ready-made code from others that our app uses. GitHub now checks all of them for known safety problems, on every push. After the merge it also checks every Monday. Today: **0 problems**.

**One switch for you, free:** on GitHub open the repository > Settings > Advanced Security > Dependabot alerts > Enable. Then GitHub can also warn you when a package becomes unsafe.

## B3. The shared log ins

### New passwords after each tester
I made one command for it. Nobody types a password or sends one, also not to me.

1. Run "Put sample data back", as usual.
2. Open https://github.com/de-hacker369/rental-app/blob/claude/security-step/supabase/new-tester-passwords.sql and copy everything.
3. In Supabase: SQL Editor > new query > paste > Run. If Supabase asks if you are sure, say yes. Save it for next time.
4. You see 7 names, each with a new password. **They are shown only once.** Put them in your phone's password manager. If you lose them, run it again.
5. Give the next tester only the password they need.

It also **logs out everyone** with these 7 log ins, on every phone. That includes you, when you use Amina. It changes nothing else, or it stops.

One limit: the app closes at once. But someone technical who goes around our app could still use the old log in for up to 1 hour (Supabase's normal setting). So wait 1 hour before the next tester.

### Can a tester change the password or email?
- **In our app: no.** There is no button for it, and "Forgot password" sends a link only to the email of the account.
- **Around our app, the password: yes.** Someone technical can ask Supabase directly, and Supabase does not ask for the old password. I tried it on the practice copy and it worked. Your command above repairs it.
- **Around our app, the email:** Supabase first asks for a yes from both the old and the new address, if one setting is on. Please look: Supabase > Authentication > Sign In / Providers > Email > "Secure email change" must be on.

**My suggestion: a small lock in the database.** Then nobody can change the password or email of these 7 log ins, except you with the command. Supabase's own settings do not stop it, because the testers know the password.
- **Cost:** free, one small change in the real database.
- **Tested:** on the practice copy a tester was refused, log in still worked, and your command still worked. I took the lock away again.
- **When:** before the first tester. While it is on, you cannot change Amina's email in Supabase's own screens. If you want another email there, change it first.

## B4. Backup: the plan, nothing is built

Supabase's free plan has no daily backups. This is the free way:

1. **A second, private repository**, only for backups. Never this public one.
2. **A robot on GitHub makes a copy each night.** It copies the tables, the rules and the log ins.
3. **The copy is locked with a password** before it is saved (encrypted: unreadable without that password). You keep that password in your password manager. Without it, nobody can open the copy, also not us.
4. **Copies stay for 30 days,** then the oldest goes away. The free GitHub plan has enough room for our small database.
5. **We put one copy back on the practice copy,** to prove that it works, and again every month.
6. **Photos and receipts** are not in that copy. They need a second part, before real tenants.

What you do on your phone: make the private repository, and type the database password there yourself in a secret field. Never send it to me.

**When:** the sample data can be made again at any time, so the family test does not need it. Your own property cannot. I suggest building points 1 to 5 before step 9, and the photos before real tenants.

## B5. Browser protections

| Protection | What it does | Now |
|---|---|---|
| Always a safe connection (HTTPS) | Nobody on the same Wi-Fi can read along | On |
| Our pages cannot sit inside another website | Stops a fake page around our log in | On |
| The browser does not guess the kind of file | Stops a photo that hides a program | On |
| Private links are not passed on or found by search engines | Keeps visits and invites private | On |
| The log in cannot be read by code in the page | Harder to steal a log in | On |
| **Content-Security-Policy** | A list of whose code may run on our pages | **Missing** |
| **Permissions-Policy** | Switches off the microphone and location, which we never use | **Missing** |

**Do we need them for the beta? No.** They are a second wall. The first wall is there: our app uses no code from other websites, and what people type is always shown as plain words.

**Before real tenants: yes, both.** They are free. The first needs care, because a mistake can stop the theme or the log in button, so every page must be tested again.

## What I tested
- The new test: 190 checks. The new passwords: 14 checks. Log in and the visit form again: 211 checks. The normal tests: 326. All pass.
- I did not run all the other browser checks again, because no page changed since they passed for step 8.
- GitHub's own tests are green.
- I could not try the password command in your real Supabase. Only you run it.

There is nothing new to see on the preview.

## Three questions
1. May I merge the security step?
2. May I build the lock and add it to the real database?
3. May I build the backup before step 9?
