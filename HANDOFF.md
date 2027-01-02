# Handoff

Updated 2 January 2027. Steps 1 to 8, 10, "Edit property" and "Computer design" are done and on main. **Step 8 is approved and on main.** The small security step and the lock on the testers' log ins are on main too, see "Security step". The plan of step 9 (contracts and moving out) is approved. **Part 1, reading contracts, is approved and on main.** **Part 2, sign first, then pay, is approved and on main.** Belmont tested it on an Android phone on 31 December 2026, also with an invite link. **Part 3, moved out, is approved and on main** (1 January 2027). **Part 4, staying or leaving, is approved and on main** (1 January 2027). **Step 9 is done.** **Part 1 of "Swahili and English", the new account page with privacy and help, is approved and on main** (2 January 2027). **Part 2, the whole app in Swahili and English, is approved and on main** (2 January 2027). **"Swahili and English" is done.** **"Prime Haven" (the last Swahili corrections and the new name) is approved and on main** (2 January 2027). Next is "Movement on the guest pages". Wait for Belmont's message before starting it.

**"Movement on the guest pages" is approved and on main (2 January 2027, merge c16ab97).** Belmont tested it on a phone. **Next: step 11, but do not start it. Belmont's next message changes it.**
- components/movement.ts has the script: growInto (the photo that grows or shrinks), useAppear (the cards) and useShapesReady. The looks are at the end of app/globals.css. components/home-result.tsx is the card. On a tenant's page the same card has no movement (isGuestPage).
- The photo grows only when the whole house page is already in the browser. So the cards on the screen fetch it in the background, after the grey shapes. Never at the same time: then a tap in between shows nothing (the check "slowInternet").
- useShapesReady counts the small pieces that Next asks for, because Next does not tell when they are there. After an update of Next, run PARTS="movement" npm run test:browser.
- lib/last-list.ts remembers how far the list was scrolled, only in the open page. Nothing new is saved on the phone.
- tests/browser/movement.mjs is the part "movement" of npm run test:browser. ONLY=smooth measures with a slowed-down processor (SLOWER, EFFECT and TRIES, see its first lines).

## Done

- The plan and the Figma design (36 screens) are agreed.
- The sample photos are in public/photos.
- Belmont's design changes and the owner's Rent list are written in CLAUDE.md, PROJECT.md and PLAN.md.
- Step 1 is done and merged into main. It was tested in Chromium, and Belmont tested it on his phone and approved it on 29 December 2026.
  - Colours are in app/globals.css, fonts in app/layout.tsx, shared pieces in components.
  - The page with every shared piece is app/pieces. It opens only in the browser checks (TEST_PAGES=yes). Its form only pretends to send.

- Moved out (step 9) and the Money page (step 10) are in the plan. The full check is now step 11 and going public is step 12.
- Step 2 is done, approved and merged into main. The calculation is lib/rent.ts and its tests are tests/rent.test.ts (npm test).
- Step 3 is done, approved and merged into main.
  - The Supabase project is "rental-app" in Frankfurt, on the free plan. Its tables and rules are in supabase/migrations and the fake data is in supabase/seed.sql. Running the seed again starts the fake data afresh. It refuses while the sample owner uses a real email. On 30 December 2026 the real project was put back by undoing only the records that Belmont's test had changed, so the emails and passwords stayed.
  - tests/rules.sql tries to break every rule. It ends with an error on purpose: the error is the report, and it undoes everything. Run it on a practice Postgres or in Supabase's SQL editor.
  - tests/privacy.test.ts logs in as the sample people and needs the names in .env.example, or it is skipped. Run it on the practice copy only. The real project belongs to Belmont's testers.
  - On the real project, Amina, Rehema, Baraka, Asha, Juma, Joseph and Salma have log ins (Belmont has set all 7 passwords). They are for Belmont's testers. Never change or remove their passwords or emails, and never end their sessions there. The other sample people have no password. Do every test on the practice copy, where npm run test:browser makes new passwords each time.

- Step 4, part 1 (light and dark theme) is done.
  - Colours are in app/globals.css, the no-flash script in lib/theme.ts and the switch in components/theme-switch.tsx.
  - Use the colour names (bg-card, text-accent, text-soft) and not bg-white, so a screen works in both themes. Use Paper for contracts: it stays white.
- Step 4 is done, approved and merged into main on 29 December 2026. Belmont tested log in, the ball and the reset link inside the Gmail app on the live preview.
  - Part 2 is log in, forgot password, new password, the account pages and separate areas.
  - The log in page and its button have Belmont's new design. The button is components/log-in-button.tsx and the movement is in app/globals.css. BallLandsHere in components/area.tsx must stay in the owner's and tenant's pages, or the circle does not play.
  - proxy.ts sends visitors away from /owner and /tenant. Every page also checks the role on the server with only() in lib/person.ts. Every new owner or tenant page must do the same.
  - Log in uses Supabase's normal flow. Only the reset email uses the implicit flow, so the link opens in any browser, also the one inside Gmail. lib/reset-link.ts takes the tokens out of the address before the page loads.
  - Forgot password answers first and sends the email afterwards, so the answer is the same whatever Supabase says. The server's log gets only an error code.
  - Limits: 5 wrong tries in 15 minutes (same email and connection), 20 in 1 hour (same email), 30 in 15 minutes (same connection). lib/login-limits.ts is the only file that uses the secret key. Without the key, nobody can log in.
  - Shared form pieces: components/use-checks.ts, components/password-field.tsx and lib/checks.ts.
- Step 5 is done, approved and merged into main on 29 December 2026.
  - A tenant who moves in later has the group "soon" in lib/rent.ts. "paidUntil" can be empty: always use the words in lib/home-words.ts.
  - Pages: app/owner (dashboard), app/owner/homes (all homes), homes/[id] (one home), homes/new (add a property), app/owner/rent (Rent list).
  - lib/homes.ts reads everything for these pages and gets every rent figure from lib/rent.ts.
  - lib/today.ts gives the date. It asks the database (see "Step 9, part 4").
  - Add a property: the form keeps what was typed in the browser tab (sessionStorage). The database function add_property saves the home, rooms and photos together, or nothing.
  - Photos: lib/shrink-photo.ts makes them smaller on the phone, app/owner/photos/route.ts receives them, and lib/photo.ts removes everything hidden in the file. Photos of a form that was never saved are removed after 2 days, when that owner starts another form.
  - A page that log in opens must put NotDuringLogIn around its loading shapes.
- Step 6 is done, approved and merged into main on 30 December 2026. Belmont tested it on a phone.
  - Tenant: app/tenant (My rent), tenant/pay (record a payment), tenant/payments/[id] (receipt).
  - Owner: owner/tenants/[id] (all payments of one tenant), owner/payments/[id] (one payment), and its pages not-received, settled and correct. The answer buttons are components/payment-answer.tsx and hold-button.tsx.
  - lib/tenancies.ts reads one tenancy for both sides. Every figure comes from lib/rent.ts (paymentStories and coverage are new).
  - Receipt photos: app/tenant/receipts/route.ts receives them, app/receipts/[id]/route.ts opens them with a link of 1 minute.
  - The migration payments_once is on the real project too.
  - After an answer the server sends the owner to the next page. The code around it must call unstable_rethrow, or a saved payment looks like an error.
  - sameRecord in lib/payment.ts compares a saved record with what was sent now. When they differ, the next page opens with ?saved=<id> and shows what is saved.
  - The logo is components/logo.tsx. The PNG icons in public/brand are drawn from app-icon.svg with full corners, because phones round them.
- Step 10 is done, approved and merged into main on 30 December 2026. Belmont tested it on a phone.
  - The fake data changed: Juma starts on 1 February 2026 and owes nothing, Baraka pays every 3 months and owes 450,000. The database refuses rent for 1 month. The final rent rules are in PROJECT.md.
  - lib/money.ts calculates everything (tests/money.test.ts), lib/money-words.ts writes it in words, lib/money-data.ts reads it. Amounts are exact and are rounded only in signed().
  - Pages: owner/money, owner/money/[homeId] (costs of one home), owner/money/cost (record) and owner/money/cost/[id] (correct or delete).
  - The graphs of this step were replaced by bars in "Computer design".
  - The migrations three_months_or_more and costs_once are on the real project too.
  - The database refuses a cost after the real day in Dar es Salaam. The app also refuses every day after the demo date.

- "Edit property" is done, approved and merged into main on 30 December 2026. Belmont tested it on a phone.
  - Pages: app/owner/homes/[id]/edit (one page with links), and under it details, photos, rooms/new and rooms/[unitId]. Their server functions are in edit/actions.ts, and edit/use-save.ts sends one change at a time.
  - lib/edit-home.ts reads what these pages need. lib/edit-words.ts has their sentences, ready to translate.
  - The migration edit_property is on the real project too. The version of the app that was online before it was tested with it and still works. Units now have created_at: the day a room was added.
  - The database refuses: a new rent while someone lives there, a second unit in a house, a house that becomes rooms, deleting the last room, and deleting anything with a tenancy, a cost, or an application that is waiting or accepted.
  - Photos: a new photo of a saved home goes to its folder at once, but shows only after saving. lib/house-photos.ts deletes files that no home uses.
  - "Add a property" compares every detail after a lost answer (sameProperty in app/owner/actions.ts) and opens the home with ?first=1 when they differ.
  - Money page: a comparison needs figures from the first month of the period before (covers in lib/money.ts), for the total and for each home.
- GitHub runs npm test and the build on every push (.github/workflows/check.yml). It uses no keys, and it is free while the repository is public. A private repository on GitHub's free plan has a monthly limit of free minutes. The browser checks are not in it: they need Docker, a practice Supabase and Playwright, which is not in package.json, and take several minutes.

- "Computer design", both parts, is done, approved and merged into main on 30 December 2026. Belmont tested it on a phone. GitHub's automatic test had never run when it was merged: every test passed on the practice copy instead.
  - The owner's frame is OwnerArea in components/area.tsx: menu.tsx, owner-menu.tsx, top-bar.tsx and find-box.tsx. Its numbers come from lib/menu-news.ts. A page that reads the homes gives the menu newer numbers with MenuNews.
  - Rent page: rent-table.tsx (up to 10 tenants) and rent-many.tsx (more), lib/coming-next.ts. calendarMonths in lib/rent.ts gives the same months for every tenant.
  - Bars: month-bars.tsx, month-board.tsx and earn-bar.tsx replace the 3 old graph files.
  - tests/browser/tenants.mjs gives Zawadi 0, 1 or 50 tenants on the practice copy only and takes them away again. desk.mjs uses it.
  - The sample owner is now called Amina (sample), also on the real project. There is no database change in this step.
  - Part 2: the tenant's frame is TenantArea in components/area.tsx. My home is app/tenant/my-home, and lib/my-home.ts is the only place that reads the owner's phone number and the map link. For a tenant who moved out it does not ask for them, and the database refuses them too.
  - The 12 months of the contract and "Paid for this contract year" come from lib/rent.ts.
  - The receipt photo opens on a page inside the app, because an app on an iPhone's home screen does not share its log in with a new tab.
  - The home screen: app/manifest.ts. A phone that added the app before this change must remove it and add it again.
  - supabase/seed.sql refuses to run where a property exists that is not sample data. The real project has one, and it is Belmont's own.
- On 30 December 2026 the second sample owner, Mikocheni Apartment and its one cost were removed from the real project. A fingerprint of every other table was the same before and after. seed.sql still makes them on the practice copy.
- supabase/put-sample-data-back.sql is built and tested (npm run test:put-back). Step 7 changed it for Goba House, Kijitonyama Apartment and Joseph: the version that Belmont saved before must be replaced. It now expects 7 sample homes and 7 log ins. Belmont runs it in Supabase's SQL Editor after a tester. Never run it for Belmont.
  - It treats a home added to the owner's account after 30 December 2026, 22:00 UTC as a tester's home and removes it. If Belmont adds another home of their own, move that moment (testers_start) first.
  - It cannot undo what a tester changes or deletes in Belmont's own property. Photos that testers uploaded stay in the storage, but no page shows them.
- Step 7 (guests) is done, approved and merged into main on 31 December 2026. Belmont tested it on a phone. Every test passed on the practice copy, and GitHub's automatic test was green just after the merge. After the merge, the main address was opened without a log in: the first page, log in, areas, list and home pages worked, with the new photos. The full-screen photos and the logged-in pages were not opened there.
  - Pages: app/(public)/(menu) and app/(public)/homes/[id]/photos. The frame is VisitorArea in components/area.tsx.
  - lib/public-homes.ts reads the list as a stranger. lib/find-homes.ts groups, filters, sorts and counts, also in the browser. lib/areas.ts has our areas and their neighbours. lib/last-list.ts lets Back keep the filters.
  - The filters live in the address (/homes?area=Goba&type=house). homes-list.tsx keeps what it wrote until the address answers.
  - The log in page has three layouts: phone, "wide" and "tall" (custom variants in app/globals.css). "short" is for very short phones.
  - The migration near_this_home is on the real project too, and the version of the app that was online before still works with it.
  - Goba House, Kijitonyama Apartment, the ticks and the photos of Temeke Rooms are on the real project. A fingerprint of everything else, also Belmont's own property and the log ins, was the same before and after.
  - Tegeta House has a wide banner photo on a computer, for guests and the owner (lib/wide-photo.ts).
  - The top menu of a guest on a computer has no Account. That is `only: "bottom"` in components/area.tsx.
- Testers open https://rental-app-neon-eta.vercel.app/log-in, the main address. On 30 December 2026 it opened without a Vercel log in. The cloud environment "rental-app" may open that address, so a session can check it. Preview links stay blocked there.
- GitHub's automatic test works again since 31 December 2026. It was green for the merge of step 7 (commit 0f79621). Before that its runs only waited for a free GitHub computer, for about a day. Do not change the workflow for that. Check the newest run before each merge.

## Running the tests

- npm test: the rent calculation, the payment form, profit and costs, the connection address, removing hidden photo data, the property form and the edit forms.
- npm run test:browser: every browser check, in about 12 minutes. Checks of movement and time run one after another at the end. It needs Docker, psql and Playwright, which a Claude cloud session has. PARTS="login screens" runs only those parts (pieces, login, screens, widths, owner, payments, lost, money, edit, desk, tenant, theme, opening, timing, movement, guests, free, visits, own-name, extra-fields, new-passwords, lock, contracts, signing, same-moment, moved-out, staying, widths-visits, widths-signing, widths-moved-out, widths-staying). THEME=dark PARTS="payments" takes the payment pictures in dark. widths.mjs opens every page at 8 widths in light and dark: add each new page to its list. The pages of staying and leaving are in widths-staying.mjs. The pages of step 8 are in widths-visits.mjs, with one request in every state (visit-states.mjs). Pictures and logs go in test-results.
- npm run test:visits: visits and applications in the database, with two taps, two phones and two owners at the same moment. npm run test:put-back: the "Put sample data back" command.
- tests/rules.sql and tests/privacy.test.ts: the database rules, as described in step 3.

## Step 9, part 4: staying or leaving (on main)

- The migration is supabase/migrations/20270101170557_staying_or_leaving.sql. Every change is listed in docs/last-reply.md. The list of the 21 changes is in docs/last-reply.md of commit 48060b7.
- **The real database is changed** (1 January 2027, with Belmont's yes). Before and after: 57 tables compared, and all records are the same: 15 accounts and log ins (also the 7 locked ones), 8 properties with Belmont's own, 21 units, 12 tenancies, 12 contracts, 48 payments. The only new table, stay_answers, is empty. All 7 groups of rules (functions, tables, columns, constraints, indexes, triggers, access rules) are the same as on the practice copy.
- The app that is online kept working: 7 kinds of guest pages, "Ask to visit" (opened, not sent), the private pages ask for a log in, and a made-up log in gets the normal message. The code of part 4, built on our own computer against the real database, opens the same guest pages. Nobody logged in, because we have no passwords.
- **Reading the day:** 2 to 3 milliseconds inside Supabase. From Vercel in Frankfurt such a small question takes about 20 to 35 milliseconds in all. The app asks it next to its other questions. No page that is made during the build shows a day.
- **Merged into main** (1 January 2027). Belmont tested part 4 on a phone and it works. After the merge GitHub's tests were green, and the main address was opened without a log in: the first page, areas, list, 3 home pages, "Ask to visit" (not sent) and log in. /owner and /tenant ask for a log in. The database was not changed by the merge, and its day was 2026-12-29.
- **Not part of the phone test:** the guest's "Ask to visit" on Mbezi House while Asha is leaving. The automatic tests cover it on the practice copy: a guest asks, Asha stays, and the guest reads "The tenant is staying" (tests/browser/staying.mjs, tests/staying.sql and tests/visits.sh).
- The live app reads the day from the database, in about 22 milliseconds (the middle of 130 requests in Supabase's log).
- No page uses DEMO_TODAY any more. Belmont got the steps to remove it in Vercel. Leaving it there does no harm.
- Belmont must replace the saved "Put sample data back" query: the new one also removes the answers and puts the day back. "Change the day" (supabase/change-the-day.sql) is a new query.
- Belmont's rent rules are in PROJECT.md ("Part 4, staying or leaving"). They stand in lib/rent.ts and lib/staying.ts, and again in the database: private.full_until, leaving_on, latest_last_day and stay_or_leave. tests/stay-sums.mjs compares them in 800 made-up stays, also with payments that wait and a "date paid" that does not fit the order.
- stay_answers keeps every answer as a new line, and the highest number is the newest. full_rent is decided when the answer is saved. After an undo of "Moved out" the old answers do not count (after_move_out).
- Paying after "I am leaving": each answer keeps the payments that were already sent (sent_before). Only a payment that is not in that list came after the answer. private.leaving_on and stayOf decide with it, never with the "date paid" or a clock. meansStaying and lostIfConfirmed in lib/staying.ts give the question in the payment form and the warning on the leave page. sendPayment asks again on the server.
- Two different ends: "paid until" is the end of the whole periods that are paid (full_until). The end of the last full month that is really paid (private.paid_until, realUntil in the app) protects the tenant against "Moved out" and can be chosen as the last day.
- Words: isLate and allSent in lib/home-words.ts decide if something is pink. payBy is there only on the 3 days to pay.
- Pages: components/my-stay.tsx (the first card on My rent), app/tenant/leave, components/owner-stay.tsx (the first page of the owner), owner/tenants/[id]/stay.tsx. The server function is app/tenant/stay-actions.ts.
- Tests: tests/staying.sql, tests/stay-sums.mjs, tests/staying.test.ts, and staying and widths-staying in the browser checks. tests/browser/stay-scenes.mjs makes every situation, also for the pictures.

## Step 9, part 3: moved out (on main)

- The migration is supabase/migrations/20270101095310_moved_out.sql, with 20 changes (listed in docs/last-reply.md of commit "Step 9, part 3: the reply, the pictures and the notes").
- **The real database is changed** (1 January 2027, with Belmont's yes). Before and after: 24 fingerprints of all records are the same: 15 accounts and log ins, 8 properties with Belmont's own, 14 tenancies, 15 contracts, 45 payments. Every rule is the same as on the practice copy. The app that is online kept working.
- The Security Advisor of Supabase names our own functions (on purpose: each checks who asks) and "leaked password protection", which is off. Look at it again in step 11.
- Times in the demo: private.app_time() is the day of the demo with the real clock, so a later moment can look earlier. Never order by it. move_outs has a number for that, and undone_at is never earlier than marked_at.
- Pages: owner/tenants/[id] (both for someone who lives there and someone who left), its moved-out and old-rent pages, and the question on the first page (components/moved-out-question.tsx). The forms are components/moved-out-forms.tsx, the server functions app/owner/moved-out-actions.ts and the rules lib/moved-out.ts.
- Old rent: the page makes the id of the next record from the tenancy and the number of records. So two phones that record the same money at once save it only once.
- Tests: tests/moved-out.sql, tests/sums.mjs (the database against lib/rent.ts), tests/moved-out.test.ts, and moved-out and widths-moved-out in the browser checks.
- Belmont must replace the saved "Put sample data back" query with the new one. The old one stops with an error and changes nothing as soon as someone was marked "Moved out" (tried on the practice copy).
- Belmont tested all 8 steps on an Android phone and said yes to the merge (1 January 2027).

## Next

1. Step 9, in four parts. Belmont's answers are in PROJECT.md, "Contracts and moving out", with what to show before each part. The pictures are in docs/step-9, and the plan itself is docs/last-reply.md in commit "Plan step 9". All four parts are merged. **Part 4, staying or leaving, is done and on main. Step 9 is finished.** See "Step 9, part 4". See "Step 9, part 3". See "Step 9, part 2". Ask again before each change in the real database.
   - **The real database is changed** (31 December 2026, migration 20261231210123, with Belmont's yes). Before and after: 23 fingerprints of all records are the same, 15 accounts, 12 tenancies and 12 contracts, all signed by both. All rules are the same as on the practice copy. The app that was online kept working.
   - **The plan of part 3 is docs/last-reply.md** (commit "Plan step 9, part 3"), with 8 pictures, 17 database changes and 7 questions. When building the sample data for question 1: give Salma's payments their own insert, because the SAMPLE numbers of the others are counted in order.
   - Belmont tests on a phone only, and wants as few Supabase commands as possible in each test.
   - On the real project all 6 active and all 6 moved out tenancies have one contract, signed by both (checked on 31 December 2026, after "Put sample data back"). Checked again just before the merge of part 2.
2. **Swahili and English. Part 1, the new account page with privacy and safety, is approved and on main (2 January 2027).** See "Account page, privacy and safety". **Part 2, the two languages, is approved and on main too (2 January 2027).** See "Swahili and English, part 2". **"Prime Haven" is approved and on main too.** See "Prime Haven". **"Movement on the guest pages" is approved and on main too.** See the top of this file. **Next: 11, which Belmont's next message changes. Wait for it.** Then 12.
3. Before testing log in on the main address, change the Site URL in Supabase to the main address and add its /new-password page to the redirect URLs.
4. The first testers are Belmont's family. Before anyone outside the family gets the link, remind Belmont of the list "Before sharing outside the family" in PLAN.md.

## Prime Haven (on main)

- Belmont did the phone test and approved it on 2 January 2027. Merge commit 38ca457, and pull request 2 ended as merged.
- After the merge the live address was checked as a guest, in Swahili and in English: 11 pages open with the new name, the old name is on none of them, the home screen name is Prime Haven, and the browser blocks nothing of ours. The pages behind the log in were not opened there.
- Part 1: 15 Swahili sentences corrected, and number 828 in English too. A correction can be corrected again, so "You can do it once" was not true.
- Part 2: the name stands only in lib/app-name.ts (appName). Pages, tab titles, the home screen name, the receipt text, the printed contract and the Privacy and Terms pages use it.
- logo-light.svg and logo-dark.svg are the export from Figma (30:46 and 30:59), not changed. No page shows them now: the pages use the mark with the name as text next to it. The mark and the app icons did not change.
- Tests: tests/app-name.test.ts (the old name is in no file of the app, the name stands in one place) and every "widths" part (the old name is nowhere on the page, the tab title has the name), in both languages.
- Not changed: the GitHub name, the Vercel address, the Supabase project, the database, the email addresses.
- Known: a phone that already has the app on its home screen can keep the old name under the icon. Remove the icon and add it again.
- Pull request 2 was opened on 2 January 2027 from Belmont's GitHub account, not by Claude. An app called Strix Security Review checks it and found nothing.

## Swahili and English, part 2 (on main)

- Belmont did both phone tests and approved both rounds on 2 January 2027. Merge commit af6fd52. Round 1 had no corrections, round 2 had 11, and they are all in.
- After the merge the live address was checked as a guest, with a phone in Swahili and a phone in English: 11 pages open in the right language, all photos show, the language button is remembered, the browser blocks nothing of ours, and /owner and /tenant ask for a log in. The pages behind the log in were not opened on the live address, because Claude has no passwords for it. Belmont tested them on the preview.

- Round 1 is built and approved: the switch, and every guest, log in and tenant page, Account, Your details, Help, the Privacy policy, the Terms of use and the error pages.
- Round 2 is built and approved: every page of the owner. Its sentences are in the files that begin with "owner" in lib/sentences.
- The sentences are in lib/sentences/en and lib/sentences/sw, in the same files. lib/speak.ts puts a list and the dates of that language together. A page on the server uses getWords() (lib/get-words.ts), a component in the browser uses useWords() (components/language.tsx). Functions in lib take the words as their last parameter, and use English without it.
- The choice is the cookie "language" (app/choose-language.ts). Only the server reads it. Without it the phone's Accept-Language decides (lib/language.ts).
- Rooms in Swahili have one form for one room and another for more: "hakijalipiwa" and "havijalipiwa" (moneyWhy in lib/sentences/sw/ownermoney.ts). A test in tests/sentences.test.ts watches Belmont's words.
- Bold words inside a sentence are written **like this** in the lists, and components/bold.tsx shows them.
- An owner can type "Chumba 2". It is saved as "Room 2" (savedRoomName in lib/visits.ts), so each person reads it in their own language.
- Lists for the owner (reasons, types of cost, ways of paying) keep their English value in the database. Only the words on the page change.
- docs/swahili-words.md: numbers 1 to 878 are round 1 and stay as they are. Round 2 starts at 879. tests/word-list.ts has both parts.
- To correct a word: change it in lib/sentences/sw, then npm run words, which writes docs/swahili-words.md again. The numbers can move when a sentence is added, so do all corrections of one message before running it. The questions at the top of that list are in tests/word-list.ts.
- Words of ours that the database keeps are translated on the page: roomName, reasonWords, outReasonWords, photoWords and the methods of paying. What the owner typed after a reason stays as it is.
- Tests: tests/sentences.test.ts (both lists are complete, the numbered list is new), tests/browser/language.mjs (first visit, remember, typed text, no internet), and "sw-" in front of the "widths" parts (English words on a Swahili page, cut off words). tests/browser/swahili.mjs does the last two.
- Known: the password email from Supabase is in English. The calendar of a date field follows the phone, not the app. The owner has no small button next to the moon, only the row on the account page.

## Account page, privacy and safety (part 1 of "Swahili and English", on main)

- Belmont tested it on a phone on the preview and said yes on 2 January 2027. Merge commit 9cca9c8.
- After the merge the live address was checked as a guest: 11 pages open, all photos show, the theme works, the browser blocks nothing of ours, and /owner and /tenant ask for a log in.
- Chrome showed "Dangerous site" on the preview on 2 January 2027, probably a false alarm. PLAN.md, "Before the first tester", says what to check.

- No database change, no new package.
- lib/sentences.ts has all new sentences in one place. components/with-links.tsx draws a whole sentence with links in it.
- components/account.tsx is the account page and "Your details". components/help-page.tsx and components/rules-page.tsx draw Help and the two texts. New pages: owner/account/details, owner/account/help, tenant/account/details, tenant/account/help, account/help, privacy and terms.
- components/top-row.tsx is the first row of a page: Back and the light or dark button. A page without Back uses PageTitle with "top". A photo at the top uses PhotoTop. Every new page needs one of these, and every-width.mjs checks that there is exactly one button.
- lib/theme.ts saves a choice only when it differs from the phone.
- proxy.ts now runs for every page and makes the code (nonce) for its scripts. So every page is drawn on the server for each visit, also /forgot-password and /new-password, which were ready-made files before.
- lib/page-rules.ts is the Content-Security-Policy. When something new must load from another address, add it there, and to the Privacy policy.
- The server refuses an application of a new account without terms: true. Nothing is saved about the tick yet.
- Every browser part is green on the final code (1 January 2027). On the practice copy the phone test in docs/last-reply.md works, without the home screen step.
- Not tested on the preview, because Vercel's log in comes first: log in, receipt photos, printing and the theme under the security list. Belmont's phone test covered them, and it worked.
- Tests: tests/page-rules.test.ts, tests/browser/rules.mjs and the new checks in every-width.mjs and theme.mjs.

## Step 9, part 1 (reading contracts, on main)

- Owner: owner/contracts (the list) and owner/contracts/[id]. Tenant: tenant/contract (how long it runs) and tenant/contract/[id]. Both sides see the same document, components/contract.tsx.
- lib/contracts.ts reads them, lib/contract-words.ts writes the words and sorts the list (tests/contracts.test.ts). components/my-top.tsx is the photo at the top of My rent and Contract.
- **The database rules did not change.** The names, the area and the 9 rules in both languages are now in contracts.terms, so far only in the sample data (seed.sql and put-sample-data-back.sql). A test compares both files with the table in PROJECT.md. The page never shows a text that was not saved with the contract: an older one shows its main facts and a line that says so.
- On the real project the contracts get their text when Belmont runs the new put-sample-data-back.sql. Its result has one new number, contracts_on_other_homes.
- Printing is window.print() with a print style in app/globals.css: one white A4 page, without menu or buttons. Checked as a PDF in Chromium, and by Belmont on an Android phone. Not yet on an iPhone. Developers report that on some versions of iOS 27 it does nothing in an app on the home screen, without an error. components/print-button.tsx notices that no print screen opened and shows a short help with a link to copy.
- tests/browser/contracts.mjs checks all of this.

## Step 9, part 2 (sign first, then pay, on main)

- **One tenancy, several versions of the contract.** contracts.version, and tenancies.contract_version is the newest. tenancies.signed_at is the moment of the second signature: until then nothing counts, no rent and no payment. tenancies.cancelled_by says who cancelled, and move_out_reason why.
- **Four questions of the database do everything:** accept_application (also writes version 1), sign_contract, change_contract and cancel_tenancy. Each does its work all at once or not at all, and answers with one word when someone else was faster. Nobody can write contracts or signatures directly.
- lib/signing.ts: who signs next, what can be cancelled, and the words for the one who was too late. lib/my-contract.ts: what the tenant sees. app/contract-actions.ts: the server side for both.
- Owner: the page of the application shows the state (you sign, the tenant signs, not signed in time, signed by both, cancelled). owner/contracts/[id] signs, owner/contracts/[id]/change makes a new version, owner/tenants/[id]/cancel cancels. owner/tenants/[id] opens only after both have signed.
- Tenant: app/tenant/before.tsx is My rent until the first payment. tenant/contract/[id] signs and shows what is different. tenant/cancel is "Cancel your contract", and before signing "I do not want this home".
- lib/homes.ts: a unit has a tenant (signed by both), or someone coming (accepted, not signed by both), or nobody. Someone coming is not rented and not empty.
- **The old app with the new database** keeps working. It has no Sign button, so someone who is accepted between the database change and the merge can pay only after the merge.
- **After a yes, every page takes the day and the rent from the tenancy or the newest contract, never from the application.** The application keeps what the person asked for. When they are different, the owner's page says so in one line. When the owner changed a contract, did not sign the new one, and someone cancelled, the tenant finds the old one only under "Older versions".
- supabase/daudi-password.sql makes a password for Daudi, who has none in the sample data. Only Belmont runs it. tests/browser/new-passwords.mjs tries it.
- put-sample-data-back.sql did not have to change. tests/put-back.sh now also tries it with changed, half signed and signed contracts.
- Tests: tests/signing.test.ts, tests/visits.sql and visits.sh (the database, also two people at once), tests/browser/signing.mjs, same-moment.mjs and widths-signing.mjs. visit-states.mjs has signStates(), one room in every step.
- Two new Swahili lines wait for someone who speaks it very well: "Mkataba umefutwa, [date]" (cancelled) and "Mkataba huu umebadilishwa, hautumiki tena" (changed, no longer counts).

## Security step (merged on 31 December 2026)

Asked for by Belmont on 31 December 2026, before the first tester. Only the pages "Forgot password" and "New password" changed.

- tests/browser/extra-fields.mjs sends forbidden fields (role, owner, user id, status, price and more) to every form, every file address, every table and every database function, also as the wrong person. Each form is sent clean and with extras on fresh data, and both must save the same. **A new form, table or writable column makes it fail until it is added there.** It found no gap. It was proved by breaking three rules on purpose.
- .github/workflows/packages.yml looks for unsafe packages on every push, and every Monday.
- supabase/new-tester-passwords.sql: Belmont runs it in the SQL Editor after a tester. It makes 7 new passwords, shows them once and logs everyone out. Tested by tests/browser/new-passwords.mjs. Never run it for Belmont.
- **Found:** Supabase lets anyone who is logged in change the password of that account without the old one, by writing to Supabase directly. Our app has no such button. The settings "Secure password change" and "Require current password" do not stop a tester: the first skips someone who logged in less than 24 hours ago, and testers know the password. An email change waits for a yes from both addresses, if "Secure email change" is on in Supabase. We have not looked at that setting on the real project.
- After a log out everywhere, our app is closed at once. Someone who kept the log in ticket and writes to Supabase directly can still read and write as that person until the ticket ends, at most 1 hour.
- **The lock is built** (Belmont's yes, 31 December 2026): supabase/migrations/20261231150502_shared_log_ins.sql. private.shared_log_ins holds the 7 log ins, and a trigger on auth.users refuses a new password, email, phone or note when Supabase's log in service asks for it. So it also stops a reset link and Supabase's own screens. A normal log in changes other columns and works. SQL that Belmont runs in the SQL Editor still works.
- **"Forgot password"** on a locked log in: the new password page says that several testers use this log in, and to ask the person who gave it. Before the link is opened, everyone sees the same line about test log ins, so it never tells which emails have an account. Only Amina's email is real. The other 6 end in example.com, so their link reaches nobody.
- **Belmont's commands,** all in the SQL Editor. They work while the lock is on. Never run them for Belmont:
  - supabase/new-tester-passwords.sql: after each tester.
  - supabase/change-amina-email.sql: another email for Amina. Belmont types it in the SQL Editor only.
  - supabase/remove-lock.sql: takes the lock off, after the testing. First run new-tester-passwords.sql.
  - supabase/put-sample-data-back.sql also works with the lock on.
- tests/browser/lock.mjs tests all of this, and tests/put-back.sh runs with the lock on. A new practice copy has no people when the migrations run, so it starts without a lock, and the tests switch it on and off.
- **The real database is changed** (31 December 2026, with Belmont's yes). Just before and just after, 29 comparisons were the same: Belmont's own property with its rooms, photo and map link, all 16 accounts (the 15 first ones and one from Belmont's own test of applying), every log in, who is logged in, and all other tables, rules and functions. The lock is the same as on the practice copy, and all 7 log ins are in it. Changing a locked password there was not tried, because we have no password, and Belmont's commands were not run there.

## Step 8 (visits, applications and invites)

Built on 31 December 2026 from the approved pictures (docs/step-8) and the decisions in PROJECT.md, "Visits and applications". The pictures of the real pages are in the Git history: docs/pictures in commit e4cf3e8.

**The real database is changed** (31 December 2026, with Belmont's yes). The migration is supabase/migrations/20261231125602_visits_and_applications.sql, with the number that the real project gave it. Just before and just after, 21 comparisons were the same: Belmont's own property with its rooms, photos and map link, all 15 accounts, all log ins and every other table. All rules and functions are the same as on the practice copy. The app online (main) still works with it: the first page, areas, list, 3 home pages and the log in page were opened, and a wrong log in gave the normal message. A log in with a real password was not tried, because we never have the testers' passwords.

**Phone test:** Belmont tested step 8 on a phone on the preview. Log in and applying worked there, so the secret key is set for previews. Everything worked, except one bug: someone who was logged in as a tenant could ask to visit under another name. It is fixed:
- "Ask to visit" shows the name and phone number of the account. The server reads them there again (phoneOrAdd in lib/person.ts) and ignores what was sent. An account without a phone number is asked only for that, and keeps it.
- components/your-account.tsx has "Not you? Log out". It logs out and opens the same page again, on Ask to visit, Apply, an invite link and "You already have a home here".
- Apply and invites already used the name of the account. Now a phone number that is sent along is ignored too, when the account has one.
- When Supabase does not say who is logged in, nothing is sent, so nobody can slip through with another name.
- The database did not change. tests/browser/own-name.mjs tests it.

**Decided:** Belmont's own property stays on the public list. This is Belmont's final decision (31 December 2026): they know that people with the link can see it and ask to visit. Never ask to switch it off, and never remind Belmont about it. It is not a condition for the merge.

**Approved and merged** on 31 December 2026. Belmont tested the fix as Peter on the preview.

**Still to do by Belmont:** replace the saved "Put sample data back" query with the one on main, https://github.com/de-hacker369/rental-app/blob/main/supabase/put-sample-data-back.sql, and run it when the tests are finished. It removes the test accounts.

**Where things are:**
- The database does every answer in one function: ask_visit, answer_visit, reserve_account, send_application, accept_application, decline_application, cancel_move_in, make_invite. read_visit and read_invite open one link. Each gives back a short word, such as "done", "taken" or "late". lib/visits.ts has the types, the checks and all WhatsApp messages.
- Guests: app/(public)/(menu)/homes/[id]/visit, visit/[token] (with again and apply), join/[token]. apply-form.tsx and apply-actions.ts serve both visits and invites. lib/remembered.ts keeps the links on this phone.
- Someone who applied: app/tenant/applied.tsx. lib/applicant.ts says if they have a home, and the menu follows that.
- The owner: app/owner/requests (lib/requests.ts), components/invite-card.tsx on an empty home, and "Cancel this move-in" on the request and on the tenant's page.
- private.settings holds the day of the app. Since part 4 of step 9 it is the only place. tests/app-day.test.ts checks that.
- A cancelled move-in ends the day before it starts, so it owes nothing. Every list leaves it out (isCancelled in lib/tenancies.ts).

**Good to know:**
- The links are made on the phone, and only a scrambled form is saved. So a lost answer can be sent again with the same link, and nobody can show a link a second time.
- The demo day stands still, so the 30 days of the map never pass in the demo. The tests move the day.
- The limits (5 requests a day for a phone number, 20 for a connection) and the end of an invite use real time.
- A home-screen app and the browser on an iPhone do not share what they remember. A visit asked in one is not remembered in the other. The private link works in both.

**The sample data:** seed.sql did not have to change. put-sample-data-back.sql did, so Belmont must replace the saved query.

**How we work here, in short:**
- Real project: practice copy first, then apply_migration, then give the migration file the number that the real project gave it. Take a fingerprint of everything else before and after. Never touch the 7 log ins or Belmont's own property.
- Pictures before building: draw them with our own components on a page that is never committed, with sample data.
- A cloud session starts empty, so npm run test:browser starts Docker and the practice copy itself. Run a few parts at a time, such as PARTS="login screens". `npx supabase@3.8.0 db reset --local` puts the practice copy back.
- A session can open the main address, but not preview links. It can see that a preview exists (Vercel's log in comes first), but only when that address is allowed in the environment. To check the code of a preview, build it here with the real project's address and publishable key, without the secret key, and open only guest pages.

## Before real users

Belmont decided on 31 December 2026 that these come later, not before the first tester. Everything in this list is free, unless it says a cost.

**Backup (plan, nothing is built).** Supabase's free plan makes no daily backups. Check the free limits again before building.
1. A second, private repository, only for backups. Never this public one.
2. Each night a GitHub job copies the database there with `supabase db dump`: roles, tables and rules, and the data with the log ins. It connects through Supabase's session pooler, because GitHub cannot use the direct address on the free plan.
3. The copy is encrypted (unreadable without a password) before it is saved. Belmont keeps that password in a password manager. Without it nobody can open the copy.
4. Copies stay for 30 days, then the oldest goes away.
5. Put one copy back on the practice copy to prove that it works, and again every month.
6. The photos and receipts are not in that copy. They need a second part.
7. Belmont makes the private repository and types the database password there as a GitHub secret. Never in chat.

**One missing browser protection.** The Content-Security-Policy is built (lib/page-rules.ts).
- Permissions-Policy: switches off the microphone, the location and other things that we never use. One line in next.config.ts. Check that taking a receipt photo still works.

**Safer accounts.**
- The old password or an email code before a password change. Supabase has both as a setting: "Require current password" and "Secure password change". The second one does not ask someone who logged in less than 24 hours ago, so choose the first or build the code ourselves. A reset link must still work without the old password.
- A yes from both the old and the new email address. In Supabase: "Secure email change". We have not looked at how it stands on the real project.
- A warning email when a password or an email changes. Supabase can send both ("Password changed" and "Email address changed" under the email templates). It needs our own email service first, see below.
- A second code at log in for owners, from an app on the phone. Supabase has it (MFA with an authenticator app). It needs our own pages, a rule in the database that asks for the second code, and a way back in for someone who loses the phone.
- Take the lock off the testers' log ins (supabase/remove-lock.sql) and remove the sample people, when the testing is over.

**"Delete my account" (rules decided by Belmont on 31 December 2026, nothing is built).**
- For tenants, landlords and people who only applied.
- First the password, then "Are you sure?". After that there are 30 days to change your mind.
- A tenant must have moved out. A landlord cannot have tenants living in the homes.
- What stays: payments, contracts, receipts and the name on the contract.
- What goes: the password and the settings, and the email and phone number after the 30 days. If rent is still owed, the email and phone number go when it is settled.
- The privacy notice says this in simple Swahili and English. A lawyer decides how many years the records stay.

**A small history of important changes** (added 1 January 2027, nothing is built): who changed the rent price, the home details or the phone number, from what to what, and when.

**The rest.**
- Turn off the demo day, in one place: empty app_day in the table private.settings (`update private.settings set app_day = null`, in a new migration). Empty means the real day in Dar es Salaam, for the app and the database together. No page reads DEMO_TODAY any more.
- Choose an email service, because Supabase's free one only reaches Belmont. Figures checked on 29 December 2026, check them again before choosing:
  - Resend: free for 3,000 emails a month and 100 a day. It needs our own domain (a web address we own) before it can write to other people.
  - Brevo: free for 300 emails a day, with a "Sent with Brevo" mark. Our own domain is recommended.
  - A domain is a yearly cost, often about $10 to $15. Suggestion: buy one domain and use Resend.
- Add an "are you human" check to log in and forgot password. Supabase supports Cloudflare Turnstile. It also covers someone who skips our app and asks Supabase directly, where our own limits do not count.
- Send each visitor's real connection address to Supabase (the Sb-Forwarded-For header), so its limits work per person. Today all visitors share the address of Vercel's server. It must be turned on in Supabase under Authentication > Rate Limits, and it needs the secret key, so it changes the rule that the key is only used to count log in tries. Ask Belmont first.

## Known problems

- The wide photo of the Tegeta house is 1536 x 864 points, so on a computer screen bigger than that it is a little soft. Belmont agreed for the demo.
- In the demo, a room added later says "Added 29 December 2026", because the app never shows a day after the demo date.
- The Money page counts rent paid for 3, 6 or 12 months in its own months. "Leave early" is tested in the calculation, but the button for it comes in step 9.
- While the log in circle grows (0.4 seconds), the browser does not take taps. The page underneath is already loaded.
- Our house photos are small (810 and 580 points wide), so on very sharp phone screens the log in photo is a little soft. Bigger photos would fix it.
- Not drawn in Figma: the owner's Rent list, the "Sign" button, the "See receipt photo" link, the payments of one tenant, the correction page and every computer layout. See PROJECT.md.
- Vercel is connected (free plan). The main address shows the main branch and is public. Each other branch gets its own preview link.
- New sign-ups are turned off in Supabase. They stay off (Belmont, 31 December 2026). Our own server makes an account for someone with an accepted visit or an invite.
- The email address of someone who applies is not checked, because Supabase's free emails reach only Belmont. With a wrong email, "Forgot password" cannot help them.
- The first signature locks a contract. If the other side then wants a change, step 9 needs a way to start a new contract.
- Supabase's free email service only sends to members of the Supabase team (Belmont's own email), only a few an hour, and does not let us change the wording of the emails.
- Counting wrong passwords inside Supabase needs a paid plan, so the app counts them itself. Someone who guesses on purpose can lock another person out for up to an hour. The reset link still works then.
- Supabase's security check also warns about 10 functions of step 8 that people can call (2 of them without a log in: read_visit and read_invite). That is on purpose: each one checks who is asking or the secret code first. It gives one other warning: leaked password protection is off. It needs the paid plan. We ask for at least 10 characters instead. It also notes that private.login_tries has no rules. That is on purpose: nobody may read it.
- Preview links on Vercel ask for a Vercel log in by default, so for now only Belmont can open them. A reset link opened inside Gmail meets that page first and may lose its tokens. Turn the Vercel log in off for previews while testing, or test on the main address.
- An owner who skips our app and sends a photo straight to Supabase's storage with their own log in can still store hidden data in their own photo. Our app never does this.
- Two phones that edit the same home at the same time: the last one that saves wins.
- The app shows 29 December 2026 as today, but the day an answer or correction was saved is the real day. So "Confirmed on" can be later than the demo date.
- The owner cannot open the payments of a tenant who left and owes nothing, and cannot record old rent for them yet. Both belong to step 9.
- Not tested in Safari (iPhone) yet, and not with photos in Apple's HEIC format. The form asks for JPG, PNG or WebP, and an iPhone normally changes HEIC to JPG when it sends a photo to a website.
