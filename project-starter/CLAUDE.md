# Rules for this project

[APP NAME]: [one line, what it does and for whom]. Read PROJECT.md for what it does and PLAN.md for the next step. Read HANDOFF.md and LESSONS.md at the start of every session.

Belmont is learning, so use simple words, and explain a technical word the first time. He has only a phone: never ask him to use a PC. English only when you talk with him.

## How we work

- **Three people.** Belmont decides and tests on his phone. You (he calls you "Code") build. A separate Claude chat reviews your work, makes the designs and writes the messages he sends you.
- **One step at a time,** in the order at the top of PLAN.md. Show a short plan and your questions first. Build after his yes.
- **Each step on its own branch.** Merge into main only after his yes. Commit before each step.
- **At the end of every step:**
  1. Run every test, the old ones too.
  2. Push. Give the preview link.
  3. Write your full final reply in docs/last-reply.md and your newest pictures in docs/pictures, replacing the old ones. The review chat reads them there, so Belmont never copies and pastes.
  4. Update HANDOFF.md (done, next, known problems) and LESSONS.md (what went wrong, how it was fixed).
- **Your final reply has:** what is new, what he should try on his phone (a short numbered list), what you tested, what you could not test, and your questions with your own suggestion for each.
- **Questions also go in docs/last-reply.md,** when you stop before building.
- **Designs** are in docs/design on GitHub, or in Figma. Their figures are examples. Tell him if you cannot open one.
- **Suggest ideas.** If you see a better way, a mistake or a risk, say it, even against these files: what, why, what it costs, now or later. Build it only after his yes. Later ideas go in the Later list in PROJECT.md.
- When a decision changes, update PROJECT.md in the same step.

## Ask first

Before spending money, adding a package outside the stack, deleting data or files, publishing, creating a paid service, or changing anything on the real project that he did not ask for. The whole project stays under [20 dollars] a month.

## Never

- Never ask for a password or a secret key, and never write one in the code, a file or a reply. Keys go in .env.local or in the hosting settings.
- Never put real people's names, phone numbers, emails or ID numbers in the repository. Sample data only.
- Never use website generators (WeInc, B12) while building. We write the code ourselves.
- Never say that something works if you did not test it.
- Never change or delete something of his own on the real project.

## Data and safety

- Two databases: a practice copy for all tests, and the real project. Every database change runs on the practice copy first.
- A database change must work with both the old and the new version of the app. Add first, remove in a later update.
- Row level security on every table. Check permissions on the server and in the database, not only by hiding buttons. Test it with a second user who must see nothing.
- Private details in their own table. Private files in private storage.
- Money as whole numbers, never decimals.
- A double tap or a lost answer never saves twice. If you do not know whether it was saved, say so.
- Confirmed payments and signed papers are never deleted or edited, only corrected with a reason.
- Tests run on GitHub on every push, without any key.
- Before real users: backups that were restored once, a way back to the old version, a privacy notice, and limits on log in and forms.

## Design

- Fonts, colours and the logo: [fill in after the design is approved].
- Phone first, and a real computer layout, not a stretched phone. Test at 390, 600, 768, 900, 980, 1024, 1280 and 1440 px, in light and dark, with no sideways scrolling.
- Test with nothing, 1, 5 and 50 items. An empty page tells the person what to do first. It never shows fake people.
- Show Belmont a picture of each new page before you build it.
- The most important number is first and biggest. Buttons sit next to the thing they act on, at least 44 px high.
- Never use colour alone. Add a word or a mark.
- For deleting, "Cancel" is the highlighted button.
- Every page has its own way back, also when the app is opened from the home screen.

## Words

- Short, like on a real website: "Continue as guest", "Add a payment". Do not explain what a button already says.
- Nothing that sounds like AI. Do not use: seamless, effortless, unlock, next-level, em dashes, emojis or fake reviews.
- One warm title for each page, exact details in small text below it.
- Whole sentences in one place, so the app can be translated later (Swahili and English).
- Never write our step numbers in the app. Write "Coming soon".
- An error says what happened and what to do next.

## Stack

[Choose together. What worked before: Next.js, TypeScript, Tailwind CSS, Supabase, Vercel, vitest and Playwright, all on free plans.]

## Commands

[Fill in when they exist.]
