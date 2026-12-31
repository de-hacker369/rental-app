# The real database is ready for step 8. Now your phone test

The database change went well, and nothing of yours is different. Nothing is merged.

## 1. Nothing of yours changed
I compared everything just before and just after the change. All 21 comparisons were the same:
- your own property, with its rooms, photos and map link
- all 15 accounts, with their names and phone numbers
- all 15 log ins, with their emails and passwords (I compared scrambled codes and never saw a password)
- every other home, tenant, payment, contract, cost, visit and photo

The new rules on the real project are exactly the same as the ones I tested on the practice copy.

## 2. The migration file has the real number
It is now `20261231125602_visits_and_applications.sql`, and it is pushed.

## 3. The app online now still works
I opened the main address in a real browser: the first page, the areas, the list, 3 home pages with photos, and the log in page. There were no errors. A made-up log in gave the normal message, "The email or the password is not right".

**I could not test:** a real log in, because I do not have the passwords. Please log in once as Amina on the main address: https://rental-app-neon-eta.vercel.app/log-in

## 4. Is the secret key set for previews?
**I do not know.** I cannot see Vercel's settings from here. I also tried to open the preview, with your permission, but Vercel asks for its own log in first, so I could not check it there. There are two ways for you to know. Never send me the key.

**The quick way:** log in as Amina on the preview link below. If you get in, the key is there, because without it nobody can log in. If you read "Log in is not working right now", the key is missing.

**Where to look on your phone:**
1. Open vercel.com in your browser and log in.
2. Tap the project **rental-app**. Open its menu, then **Environment Variables**. (These are settings that the app reads on the server.)
3. Find **SUPABASE_SECRET_KEY**. The word **Preview** or **All Environments** must be next to it.
4. If Preview is missing: tap the three dots, then Edit, tick **Preview** and save. Then tell me. The preview must be made again before it sees the key, and I can do that with a push.

## 5. Your phone test
**The preview link:** https://rental-app-git-claude-gifted-johnson-g7rlin-noob-f6e0.vercel.app

Use two tabs: a normal tab for the owner, and a private tab for the guest.

**Vercel will ask for a log in inside the private tab.** I checked: the preview is protected. This is Vercel's own page, not our app. A private tab does not know that you are logged in.
1. Log in there with your own Vercel account. The preview then opens. Keep the private tab open until the test is finished, or you must log in again.
2. If that does not work: open vercel.com in the normal tab, then the project, **Deployments**, and tap the newest one of this branch. Tap **Share**, choose **Anyone with the link** and copy the link. Open that link in the private tab. Your free plan allows one such link. Switch it back to "Only people with access" after the test.

The preview uses the real database, so please use only made-up names, numbers and emails, such as test1@example.com. Use only the two homes named here, and not your own property.

1. **Ask.** Guest: open **Goba House**, tap "Ask to visit" and send it. You see "Request sent". Copy the private link.
2. **Accept.** Owner: log in as Amina. Tap the request under "Waiting for you", then "Accept the visit". Tap "Tell ... on WhatsApp". WhatsApp opens with the message. You do not have to send it.
3. **See the place.** Guest: open the private link again. You see the map button, Call and WhatsApp.
4. **Apply.** Guest: tap "Apply for this home" and send it. You see "Application sent", and no "My home" or "Contract" in the menu.
5. **Accept the application.** Owner: open the application and accept it. Goba House is gone from the public list.
6. **Cancel.** Owner: tap "Cancel this move-in". The guest opens My rent again and reads that it was cancelled. Goba House is on the public list again.
7. **Decline.** Guest: ask to visit **Kijitonyama Apartment**. Owner: decline it. The guest opens that private link and can choose another time.
8. **Invite.** Owner: open Kijitonyama Apartment and tap "Make an invite link". Guest: log out, then open the link. You see "Amina invites you".
9. **Remember.** Guest: open Homes. Your visit is on top. Tap "Remove from this phone".
10. **Dark.** Switch to dark and look at two pages again.

If something looks wrong, send me a screenshot and the number of the step.

## 6. The demo day in HANDOFF.md
It was only in PROJECT.md. I added it to "Before real users" in HANDOFF.md, with both places.

**I also found a mistake in our notes.** In the database, an empty demo day means the real day. In the app it does not: when DEMO_TODAY is empty, the app still says 29 December 2026.

**What I suggest:** change that one line in the app, with a test, later, just before real users. It is a small job and costs nothing. I do not do it now, because if DEMO_TODAY is not filled in at Vercel, the demo would jump to today's real date. It is written in HANDOFF.md, so nobody forgets it.

## Two things for you
1. **Now: replace your saved "Put sample data back" query.** The old one is for the old database. Copy the whole new text from here: https://github.com/de-hacker369/rental-app/blob/claude/gifted-johnson-g7rlin/supabase/put-sample-data-back.sql
   Run it after your phone test. It also removes the test accounts that you made.
2. **Before the merge: switch off "Show on the public list" for your own property.** If not, strangers can ask to visit it.

After your test, tell me if I can merge.

The pictures of all pages are still in [docs/pictures](pictures).
