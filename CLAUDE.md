# Rules for this project

Prime Haven ("Where Comfort Meets Home"), a rental app for a property owner and his tenants. Read PROJECT.md for what it does and PLAN.md for the next step. Belmont is learning, so explain each step in simple words and define a technical term the first time it appears. He has only a phone, so never ask him to use a PC. Give him a link he can open on his phone after each step.

At the end of each step, update HANDOFF.md (what is done, what is next, known problems) and LESSONS.md (what went wrong and how it was fixed). Read both at the start of a new session.

## Stack

Next.js (App Router, TypeScript), Tailwind CSS, Supabase (login, Postgres, file storage). Use current stable versions and read their current docs before setting up login. Use @supabase/ssr, not the old auth-helpers package.

## Folders

- app/(public): the pages for guests. (menu) has the first page, where, homes, homes/[id], account and its help. privacy and terms have no menu. Photos open without the menu. homes/[id]/visit asks to visit, visit/[token] is the private link with apply, join/[token] is an invite
- app/(login): log in, forgot password, new password
- app/owner: the owner's screens
- app/tenant: the tenant's screens
- components: shared pieces such as buttons, cards, the menu and the month strip
- lib: rent calculations, Supabase clients, input checks
- supabase/migrations: database changes, in order
- supabase/seed.sql: the fake data, for the practice copy
- supabase/put-sample-data-back.sql: puts the sample data back on the real project after a tester. Only Belmont runs it
- supabase/new-tester-passwords.sql: 7 new passwords for the testers and a log out on every phone. Only Belmont runs it
- supabase/daudi-password.sql: a password for Daudi, who has none in the sample data, to test signing. Only Belmont runs it
- supabase/change-amina-email.sql and supabase/remove-lock.sql: another email for Amina, and taking the lock off the testers' log ins. Only Belmont runs them
- supabase/change-the-day.sql: sets the day of the app, to try a later day. Only Belmont runs it
- tests: rent calculation and permission tests
- public/photos: sample house photos
- docs/computer-design: Belmont's pictures of the computer pages and the new phone pages. Their figures are examples
- docs/last-reply.md and docs/pictures: the last final reply and its pictures. At the end of every step, replace both and push them. Sample data only, no keys, passwords or email addresses, because this repository is public
- lib/app-name.ts: the name of the app, the only place in the code where it stands. Never write the name anywhere else: pages and sentences use appName. The two logo files have it too
- lib/sentences: every sentence, in English (en) and Swahili (sw)
- docs/swahili-words.md: every Swahili sentence next to the English one, with a number, for Belmont's corrections. Never change it by hand
- docs/account-page: the 5 pictures of the account page and the two texts, approved by Belmont, with the changes in PROJECT.md ("Account page, privacy and help")
- docs/step-10: the 4 pictures of the Money page, approved by Belmont
- docs/step-8: the pictures of visits and applications, approved by Belmont, with the fixes in PROJECT.md
- docs/step-9: the pictures of contracts and moving out, approved by Belmont, with the changes in PROJECT.md ("Contracts and moving out"). Picture 17 is not built
- public/brand: the logo and app icons from Figma. Never redraw or stretch them. Use components/logo.tsx, which shows the light or dark one
- app/pieces: every shared piece on one page, only for the browser checks

Create a folder only when a step needs it.

## Commands

- npm run dev starts the app
- npm test runs the tests
- npm run test:browser runs the browser checks (after every step). It starts a practice copy of Supabase and never touches the real project
- npm run test:put-back tries supabase/put-sample-data-back.sql on the practice copy. When seed.sql changes, change that file too: this test compares them
- npm run build checks that it builds
- npm run words writes the numbered list of all Swahili words again
- PARTS="sw-widths" npm run test:browser runs the check "widths" in Swahili. The same works for the other "widths" parts. It finds English words on a Swahili page and words that are cut off
- PARTS="extra-fields" npm run test:browser sends forbidden fields to every form and table. Add each new form, table and writable column to tests/browser/extra-fields.mjs
- GitHub looks for unsafe packages on every push (.github/workflows/packages.yml)
- GitHub runs npm test and npm run build on every push (.github/workflows/check.yml), without any key

## Design

Match the Figma file "Rental app - final glass": https://www.figma.com/design/AUWLaR0qpoaUVs264ILRZe

- Cinzel for big titles and house names only. Josefin Sans for everything else, including prices and dates.
- Main buttons #0F766E, dark menu bar #0B3B46, page #EEF5F6 with white cards, text #12363C, softer text #43626A.
- Pink #C2255C only for rent that is owed and for errors. The first 3 days after the paid time are calm, not pink: "Pay by 3 April". Light teal #7FE0D4 for "to confirm". Always show words with the colour.
- Amber only for losses and drops. Light: shape #C98300, text #8A5200, background #FDF1D8. Dark: shape and text #FFC04D, background #4A3D22. Always with a minus sign, an arrow or a word, never colour alone.
- Dark see-through glass, #082E3A at 65%, with blur and a thin white border. Use it only over photos: house cards, title cards and the welcome card. Light glass is for the visitor menu.
- Colour balance, about 60-30-10: 60% page and cards, 30% dark teal (menu and glass), 10% bright teal for main buttons, links and what is selected. At most one filled teal button in each card, except "Check it" in the list on the Rent page. Never use bright teal as a big background (the log in circle, under half a second, is the only exception). Pink is only for rent owed and errors.
- Never leave one word alone on the last line of a title. PageTitle does this, and npm run test:browser checks it.
- Log in page (Belmont's design, not Figma): one house photo fades into the page colour, then "Welcome back", one line, email, password, "Forgot password?" and Log in, without a card. It fits on a phone without scrolling. Never show a photo bigger than its real size on a computer.
- Payments, contracts, forms and receipts stay plain white.
- One warm title per screen, with exact details in small text below it.
- Do not use: seamless, effortless, unlock, next-level, em dashes, emojis or fake reviews.
- Buttons are at least 44 px high. White text on glass must stay readable over the brightest photo.
- It must also look good on a computer screen. Do not stretch the phone layout.
- Three layouts: phone, tablet from 600 px (cards in two columns where they fit, a wider bottom menu with the words next to the icons) and computer from 900 px. In Tailwind these are sm: and lg:.
- Test every page, also each new one, at 390, 600, 768, 900, 980, 1024, 1280 and 1440 px, in light and dark, with no sideways scrolling. Add new pages to tests/browser/widths.mjs.
- Figma has phone screens only. On a computer the owner and tenant get a dark menu at the side, visitors get a light menu at the top, and cards sit in columns. The owner's computer pages follow docs/computer-design: menu with the logo and groups, and a bar on top with search, theme and New.
- Form field borders are #688C91, darker than Figma, so they can be seen in sunlight.
- On the month strip, "to confirm" is light teal with a thin teal outline, so it does not look like "not due yet".
- Belmont approved these changes from Figma on 29 December 2026 (65% glass, darker field borders, the outline and the computer menus). Do not change them back to match Figma.

## Light and dark theme

Version 1, built at the start of step 4, before the real screens.

- The app follows the phone by itself, also when the phone changes while the app is open. There is no "Same as my phone" and no card for it.
- One button for light or dark at the top of every page (components/top-row.tsx, PageTitle "top" and PhotoTop). A tap wins and is remembered on that device. A tap that makes the app the same as the phone again forgets the choice, so it follows the phone again. Only the full-screen house photo has no button. npm run test:browser checks it on every page.
- Dark means deep teal backgrounds, not pure black. Same fonts, glass and layout. Text stays easy to read, and paid, owed and to confirm stay easy to tell apart.
- No flash of the wrong theme when a page opens.
- Contracts, printed pages and PDFs stay white.
- Show Belmont the test page in both themes and wait for his yes. After that, test every new screen in both.

## Dashboards

- 16 px between all cards on a page.
- Charts are our own SVG. No chart package and no animation package. They also work with a keyboard.
- Most important number first and biggest: rent collected this month, then what is still owed.
- Buttons go next to the thing they act on.
- Do not repeat a status that is the same on every row.
- Group payment lists by month.
- Always show words with the menu icons.

## Feedback in forms

From step 4:

- Check a field when the person leaves it, not on every letter. Clear an error as soon as it is fixed.
- Show a small teal tick when the format is right, or a short message that says how to fix it.
- Keep the main button active. If something is missing, tapping it shows what to fix.
- On log in and forgot password, never reveal whether an email has an account.
- The server checks everything again.
- A password has at least 10 characters.

## Button animations

Use only these five, the icons and loading below, the theme change, the log in button and the movement on the guest pages. Each one tells the user something, except that last group, which is only for a warm first look.

- Press down: every main button moves down slightly when tapped.
- Load to check: "Send to the owner", "Send request" and "Save property" show a spinner, then a tick. Show the tick only after the server says it saved. Block a second tap while it loads.
- Hold to confirm: the owner holds "Confirm" on a payment for about 1 second while the button fills. Letting go early cancels it. A normal tap, a keyboard press or a screen reader opens an "Are you sure?" box with Confirm and Cancel instead.
- "Send to [tenant]" (Not received) and "Save the correction", "Save cost" and "Save the changes" show the same spinner, then the next page opens.
- Copied: "Copy" on a private link changes to a tick and "Copied" for 2 seconds.
- Error shake: a short shake for a wrong password or a missing payment reference, always with a written message.

Icons that move:

- Show / hide password (step 4): the eye opens and closes.
- Receipt photo upload (step 6): the arrow moves up while it uploads, and stops when it finishes.
- Exact location (step 8): the pin drops once when it first appears.
- Draw our own in teal with CSS or SVG. Icons keep their written labels.

Theme change (step 4): the new theme spreads in a circle from the button, in about half a second. Use the browser's own View Transitions, with no package. If it is not supported, or reduce motion is on, switch at once.

Log in button (step 4), only on log in, with CSS and View Transitions and no package:

- On tap it shrinks into a teal ball with our spinner while the server checks.
- If it works, the ball grows into a circle that fills the screen and opens the owner's or tenant's page, in under half a second. It starts only when that page is ready, and never makes a ready page wait for anything else.
- If it fails, the ball turns back into the button, with our error shake and message.
- With reduce motion on, the button says "Logging in" and the page opens at once. If the browser does not support it, the page opens normally.

Movement on the guest pages (approved by Belmont on 2 January 2027, with these times and strengths. Do not change them without a yes). The script is components/movement.ts, the rules are at the end of app/globals.css:

- A house photo grows into the house page in 350 ms, and "Back" shrinks it again. It never makes anyone wait: when the house page is not ready, the grey shapes open at once without the movement.
- Cards appear softly while scrolling, 350 ms each. Only cards below the screen wait, and each card does it once. After "Back" the list stands at the same place, and no card appears again.
- A card lifts 6 px and its photo zooms 5% under the mouse, in 250 ms. On a phone or tablet, where there is no mouse, the card presses in softly on a tap, in 150 ms.
- The big photo of the first page and of each house page moves 70 steps when the page moves 100. Never an empty edge, and the words on it stay in their place.
- Every card shows when the script fails, in an old browser and on paper.
- Only on the guest pages, on phones, tablets and computers (Belmont's decision of 2 January 2027, before it was only a computer). Never on the owner's or tenant's pages.
- Smooth comes first. Measure each effect with a slowed-down processor, like a cheap Android phone.
- Short and soft: under half a second. Pages must not open slower.
- No extra packages.
- Nothing important is hidden behind the mouse.
- No movement for people who use "reduce motion". Everyone else sees it.

Page loading (from step 5): show soft grey shapes where the photos, cards and text will be. No full-screen spinner and no hourglass.

Rules:

- Keep press down, copied, error shake, the eye and the pin under 300 ms. Use CSS, with no animation package.
- When the phone is set to reduce motion, nothing moves. The words, icons, ticks and messages still change.
- Keep the teal style. Write our own versions, do not copy code from the video that gave us the idea.
- No hover-only effects, except the card on the guest pages above. No confetti, jelly or peel effects.

## Must follow

- Write the code ourselves. Do not use website generators (WeInc, B12) while building.
- Do one step of PLAN.md at a time, in the order written at the top of PLAN.md (step 10, "Edit property" and "Computer design" come before 7). Test it and show Belmont before starting the next.
- Commit to Git before each step.
- A database change must work with both the old and the new version of the app, because the online app is still the old one when the database changes. Add the new column first. Remove the old one only in a later update.
- Every sentence of a page stands in both lists: lib/sentences/en and lib/sentences/sw. Whole sentences, each in one place, never glued together from small pieces. After a change run npm run words, which writes docs/swahili-words.md again. npm test fails when a sentence is missing in one language or when that list is old.
- Use simple Swahili, as people in Dar es Salaam speak it, and the words in PROJECT.md ("Words for part 2"). Belmont corrects them by number. Never change a word that Belmont corrected.
- Build each step on a separate branch. Merge it into main only after Belmont approves the step.
- supabase/put-sample-data-back.sql may remove accounts, but only those made by applying for a sample home and with nothing that links them to another home. Never one of the 15 accounts that existed on 31 December 2026. It counts requests, applications and tenants on homes that are not sample homes, and changes nothing there.
- Belmont has a property of their own on the real project, next to the sample data. Never delete, change or copy it, also not when the sample data is put back, and never write its name, details or photos in this repository. A sample property has an id that starts with a0000000-0000-4000-8000. supabase/seed.sql refuses to run where any other property exists. Never run it on the real project.
- Belmont's own property stays on the public list. This is Belmont's final decision (31 December 2026): they know that people with the link can see it and ask to visit. Never ask to switch it off, and never remind Belmont about it.
- Someone who is logged in never types a name on a form for guests. The server takes the name and phone number from the account and ignores any others.
- On the real project the log ins of Amina, Rehema, Baraka, Asha, Juma, Joseph and Salma are for Belmont's testers. Never change or remove their passwords or emails. A lock in the database (private.shared_log_ins) stops the testers from doing it too. Never take it off for Belmont. Do every test on the practice copy.
- There are two sample owners: Amina, and Joseph with only Temeke Rooms and his tenant Salma. They never see each other's homes, tenants or money. Guests see the free homes of both. A third owner, with Mikocheni Apartment, exists only on the practice copy, for the tests.
- lib/public-homes.ts is the only place that reads the list for guests. It always asks as a stranger, so a map link, a phone number, an owner or a tenant can never come along.
- Areas come from our own list in lib/areas.ts. No map service.
- Keep new words short, like on a real website. Do not explain what a button already says.
- Never write a step number of PLAN.md inside the app. Testers do not know our steps. Write "Coming soon". Only "Delete account" says "Coming in version 2", with Belmont's yes. npm run test:browser checks it.
- The app can be added to the home screen, where it has no address bar and no back button. So every page is in the menu or has its own way back, and a private file opens on a page inside the app, not in a new tab. Only the Privacy policy and the Terms of use open in a new tab, without a Back button: the phone's own back button brings people back, and the logo opens the first page. npm run test:browser checks it.
- This repository is public for now, so everything committed can be read by anyone. Belmont will make it private before production.
- "Make sure no tracking pixels, analytics or third-party scripts load until the user clicks Accept on my cookie banner." The app has no trackers, so there is no banner. lib/page-rules.ts tells the browser to block every script from another website (a Content-Security-Policy), and npm run test:browser fails when a page asks anything from one.
- Every sentence about our app in the Privacy policy must be true. When the app keeps or shows something new, change both files lib/sentences/en/account.ts and lib/sentences/sw/account.ts, and the list in PROJECT.md ("Privacy policy, sentence by sentence").
- Fake data only. No real names, phone numbers, TINs or ID numbers.
- Turn on row level security for every table, and test it with the second owner.
- Row level security hides whole rows, not single columns. Keep private details in their own table, as PROJECT.md shows.
- Files need access rules too. Receipt photos go in a private storage bucket that only that tenant and owner can open. House photos can be public.
- Limit how often a visitor can send a viewing request, an application or a log in attempt.
- Check permissions on the server and in the database, not only by hiding buttons.
- Keep keys in .env.local, or in Vercel's settings for the online preview, and never commit them or ask Belmont to paste a secret key in chat. Never use the Supabase secret key in browser code. It has three jobs, all on the server: counting log in tries (lib/login-limits.ts), saving a visit request with its limits, and making the account of someone who applies with an accepted visit or a working invite (both in lib/secret-jobs.ts). Give it no other job without Belmont's yes. Normal sign-up stays off.
- Store money as whole shillings. The demo date is 29 December 2026.
- Never delete a confirmed payment or edit a signed contract.
- Dates follow the day of the app, also in the database: private.settings holds it, private.today() reads it, and lib/today.ts asks the database for it. There is no second place. Never use now() for a day that the app shows. The end of an invite and the limits use real time.
- An application is accepted only through accept_application in the database: tenancy, contract, public list and the other applications together, all or nothing. Nobody can set "accepted" directly. Declining, answering a visit and cancelling a move-in also have their own function.
- One person gets one home. One accepted visit or one invite makes at most one account and one application, and trying again after a stop halfway must work.
- Contracts and signatures are written only by accept_application, change_contract, sign_contract and cancel_tenancy in the database. Nobody writes them directly. A tenancy that is not signed by both counts nowhere as rented or as empty: it is "waiting for a signature".
- tenancies has one link to profiles (the tenant). A second one breaks every page that reads "tenant:profiles (name)".
- "Went to someone else" only when it is true. "Visit" and the date, never "Saw the house".
- Keep these in the database, not only on the screen: a tenancy's rent, start date and months per payment change only until both have signed, only together with a new version of the contract, and never after that; a sent payment's amount, date and reference never change; each payment record is corrected at most once, by the owner, with a reason.
- Never delete a payment, contract or tenancy because an account, property or unit is deleted. Refuse the delete.
- The role (owner or tenant) is set only by the server. Never trust a role sent by the person signing up.
- "Moved out" always asks "Are you sure?". The owner can undo it for 7 days, only if the home has no new tenant, and both sides can see that it was undone.
- The rent, dates and names in a contract always match the tenancy.
- "Moved out", undo and "Still living here" are written only by mark_moved_out, undo_moved_out and still_living_here in the database. Nobody writes them directly. A tenant who left gets the owner's phone number only from after_moving_out, and never the map. The database counts "paid until" and "still owed" too: when lib/rent.ts changes, change those as well. npm run test:visits compares them.
- "I am staying", "I want to leave" and the last day are written only by stay_or_leave in the database. What came first, an answer or a payment, is decided by the list in stay_answers.sent_before, never by the "date paid" or a clock. Belmont's rent rules are in PROJECT.md ("Part 4, staying or leaving"). They stand in lib/rent.ts and lib/staying.ts, and again in the database: change both, and run npm run test:visits, which compares them.
- Never end a tenancy automatically. Only the owner does it, with a date and a reason that the tenant can see.
- Costs and profit are for the owner only. Block tenants and visitors in the database, not only on the screen.
- The owner never sees or sets a tenant's password.
- Step 10 follows the 4 pictures in docs/step-10, approved by Belmont on 30 December 2026, and the Money page rules in PROJECT.md. The numbers in the pictures are older than the figures in PROJECT.md. The figures come only from lib/money.ts, which counts payments through lib/rent.ts.
- The moved out screens are not in Figma. Show Belmont a picture of each and wait for his yes before building it.
- "Not received" always needs a reason, and the tenant must see it.
- Store only hashes of invite links and private viewing links. A private link opens one request and nothing else.
- Never send the Google Maps link or the owner's phone number to a visitor whose viewing has not been accepted. Leave them out of the data, not only off the screen.
- The app is in Swahili and English. The contract keeps its own text. Names, areas, the slogan and what a person typed are never translated. English words of ours that the database keeps, such as "Whole house", are translated on the page, and the database stays as it is.
- On a first visit the app follows the language of the phone: Swahili or English. A tap wins and is remembered on that phone, in the cookie "language", which the server reads, so no page opens in the wrong language first. The small button next to the moon is only on the guest and log in pages. Everyone has the Language row on the account page. Changing the language never loses what someone typed.
- A page on the server takes its words from getWords(), a component in the browser from useWords(). A function in lib takes them as its last parameter, and without them it speaks English: never forget them on a page.
- A room "Room 2" stays "Room 2" in the database, also when an owner types "Chumba 2" (savedRoomName). roomName shows it in the language of the reader.
- No saved homes, hearts or favourites. They are for version 2.
- Maps are plain Google Maps links. Do not add a paid maps API.
- Never build automatic door locking for late rent.
- Label the contract as a sample until a lawyer has checked it.

## Suggest ideas

You are not limited to the plan. If you see a better way, a mistake, a risk or a good idea, tell Belmont, even if it goes against these files. For each one, say in simple words:

- what you suggest and why
- what it costs in time or money
- whether to do it now or later, and which you recommend

Do not build it until he says yes. If he says later, add it to the Later list in PROJECT.md.

## Ask first

Before installing a package that is not in the stack, deleting files, spending money, publishing, creating a paid service, or adding a feature that is not in version 1. New ideas go in the Later list in PROJECT.md.

When a decision changes, update PROJECT.md.
