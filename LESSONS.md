# Lessons

Short notes on what went wrong and how it was fixed. Newest first.

- 30 December 2026: the fake data file could not start over any more, because a newer table (photo_folders) was missing from its first line. After adding a table, run the seed twice on the practice copy.
- 30 December 2026: the database stopped our first change of Juma's dates, because Salim still lived there on those days. Change the tenant who left first. Everything went back by itself, because it was one transaction (all or nothing).
- 30 December 2026: a longer dashboard moved the Confirm button below the screen, and an old check pressed at a place that was not visible. Browser checks must scroll to a button before they press it by its place.
- 30 December 2026: rent spread by days gives endless decimals. lib/money.ts counts in whole parts of a shilling, a number that 28, 29, 30 and 31 all divide, so totals are exact.
- 30 December 2026: a second try with changed details said "Sent" while the old details were saved. The code only checked that the payment's id existed. Belmont found it. Now it compares every detail, and the tests lose the answer on purpose and then change each detail.
- 29 December 2026: a test for payments could not log in, because the log in checks give Rehema a new password. A test that needs one person now sets that password itself, and tests that run together use other people.
- 29 December 2026: a test that adds a tenancy took the home off the public list and did not put it back, so another test counted wrong. Put back everything a test changes, also what the database changed by itself.
- 29 December 2026: "one waiting payment" alone did not stop a second phone from sending the same payment after the owner had answered. The database now also refuses the same reference twice.
- 29 December 2026: a tenant who moves in later and has not paid crashed the page. The code said "this is never empty" (paidUntil!) where it could be. We removed every such mark and test a tenant who starts in the future, with and without a waiting payment.
- 29 December 2026: a page that must stay closed was decided while building and not on each visit, so it was closed for the tests too. Read something from the visit first (searchParams), then check the setting.
- 29 December 2026: the grey loading shapes made the log in circle open on an empty page when the database was slow. The old tests only slowed the internet. NotDuringLogIn in components/ball-waits.tsx now keeps the ball turning, and a test slows the database.
- 29 December 2026: browser tests that ran together disturbed each other. One changed Rehema's password while another logged in as Rehema, and one added a home while another counted homes. Tests that run at the same time now use different people, and tests that count run alone.
- 29 December 2026: tests that looked for words at once failed, because grey shapes come first now. Wait for the words, then check.
- 29 December 2026: our "no sideways scroll" check could not fail on a phone, because the browser makes its own width grow when a page is too wide. The check now compares with the width we asked for.
- 29 December 2026: the practice database could not start, because another program was using its port. Its ports are now 24321 to 24324, outside the range a computer hands out by chance.
- 29 December 2026: tablets and Chrome's "Desktop site" got a stretched phone page, because we tested phones and big computers but not the sizes between them.
- 29 December 2026: the preview said Ready but every page showed Vercel's 404. Adding the region to vercel.json had removed "framework": "nextjs", so Vercel did not serve our pages. tests/vercel.test.ts now fails if that line goes. "Ready" only means the build finished, not that the pages open. After each push, someone must open the preview link, and we never say it works before that.
- 29 December 2026: the log in circle did not play at first. React only moves an item inside a button if the next page has a partner with the same name, and it leaves the page itself out unless it has its own transition name. We read React's code instead of guessing.
- 29 December 2026: with five test browsers at once, movements were missed or too slow. Checks of movement now run alone.
- 29 December 2026: after log in, the page opened twice, because Next.js and our own code both moved to it. A browser test that failed only sometimes showed it. Now there is one move.
- 29 December 2026: a server redirect ended the form's code early, so the reset tokens stayed in the browser's memory after saving. The server now sends an answer, and the page forgets the tokens before it moves on.
- 29 December 2026: Supabase's normal reset link only opens in the browser that asked for it. The implicit flow, for the reset email only, works anywhere.
- 29 December 2026: timing tests are wrong while other tests keep the computer busy. They now run alone, at the end.
- 29 December 2026: browser checks failed after a new build because an old test server was still running and mixed old pages with new files. Start the server with node, keep its process id, and check that the port is free before testing.
- 29 December 2026: one teal cannot do every job in the dark theme. Buttons, words, menu highlights and the month strip now have their own colour names, so each one stays readable.
- 29 December 2026: the browser's own tick box turns brownish grey in the dark theme. We draw our own.
- 29 December 2026: Supabase's old habit is to open every new table to visitors. The first migration turns that off, so a new table stays closed until we open it on purpose.
- 29 December 2026: hiding a home from a tenant who moved out would also hide its name on old receipts. The home and room names are now copied into the tenancy when it starts.
- 29 December 2026: the rules were tried on a practice database first, then compared with the real one to check that both are the same. The tests were also checked by breaking 9 rules on purpose.
- 29 December 2026: the rent calculation first added a correction to the old payment, so 450,000 corrected to 400,000 would have counted as 850,000. A correction now replaces the old payment, and tests check it.
- 29 December 2026: a phone's time zone can move a date by one day. Rent dates are plain text such as 2026-12-29 and are counted in UTC. The tests run in four time zones to prove it.
- 29 December 2026: Vercel guesses the type of app from the main branch, and main had only notes, so previews could have failed. vercel.json now says it is a Next.js app.
- 29 December 2026: icons from Figma could not be downloaded because www.figma.com was blocked. Belmont allowed it in the environment settings.
- 29 December 2026: Playwright, the browser test tool, works here from JavaScript but not from Python. Write browser checks in JavaScript.
- 29 December 2026: the first plan kept the Google Maps link in the same table as the public house details, so a visitor could have read it. Private details now have their own table.
