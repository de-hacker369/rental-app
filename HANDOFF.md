# Handoff

Updated 29 December 2026.

## Done

- The plan and the Figma design (36 screens) are agreed.
- The sample photos are in public/photos.
- Belmont's design changes and the owner's Rent list are written in CLAUDE.md, PROJECT.md and PLAN.md.
- Step 1 is done and merged into main. It was tested in Chromium, and Belmont tested it on his phone and approved it on 29 December 2026.
  - Colours are in app/globals.css, fonts in app/layout.tsx, shared pieces in components.
  - The test page is app/page.tsx. Its form only pretends to send (app/demo-form.tsx).

- Moved out (step 9) and the Money page (step 10) are in the plan. The full check is now step 11 and going public is step 12.
- Step 2 is done, approved and merged into main. The calculation is lib/rent.ts and its tests are tests/rent.test.ts (npm test).
- Step 3 is done, approved and merged into main.
  - The Supabase project is "rental-app" in Frankfurt, on the free plan. Its tables and rules are in supabase/migrations and the fake data is in supabase/seed.sql. Running the seed again starts the fake data afresh.
  - tests/rules.sql tries to break every rule. It ends with an error on purpose: the error is the report, and it undoes everything. Run it on a practice Postgres or in Supabase's SQL editor.
  - tests/privacy.test.ts logs in to the real project. It is skipped unless .env.local has the names in .env.example. In a Claude cloud session, run it with NODE_USE_ENV_PROXY=1.
  - The fake people have no passwords now. For a test, set a temporary one, then remove it and end the sessions.

- Step 4, part 1 (light and dark theme) is built on the branch claude/step-4-login and waits for Belmont's yes.
  - Colours are in app/globals.css, the no-flash script in lib/theme.ts and the switch in components/theme-switch.tsx.
  - Use the colour names (bg-card, text-accent, text-soft) and not bg-white, so a screen works in both themes. Use Paper for contracts: it stays white.

## Next

1. Belmont says yes to the theme, and to the plan for step 4, part 2 (log in, forgot password, account page). Do not build part 2 before that.

## Known problems

- Not drawn in Figma: the owner's Rent list, the "Sign" button, the "See receipt photo" link and every computer layout. See PROJECT.md.
- Vercel is connected (free plan). The main address shows the main branch and is public. Each other branch gets its own preview link.
- New sign-ups are turned off in Supabase. Turn them on again in step 8.
- The owner cannot make a new tenancy yet, and visitors cannot send a viewing or an application. The server does this in steps 8 and 9.
- The first signature locks a contract. If the other side then wants a change, step 9 needs a way to start a new contract.
- Supabase's free email service only sends to members of the Supabase team (Belmont's own email), only a few an hour, and does not let us change the wording of the emails.
- Counting wrong passwords inside Supabase needs a paid plan, so the app must limit log in attempts itself.
- Step 9: the database does not allow "Moved out" to be undone yet, and an owner can still write contract terms that differ from the tenancy. Both rules need a migration.
- Supabase's security check gives one warning: leaked password protection is off. It needs the paid plan. In step 4, ask for longer passwords instead.
- Preview links on Vercel ask for a Vercel log in by default, so for now only Belmont can open them.
- Not tested in Safari (iPhone) yet.
- The back and plus buttons on the test page do nothing. The real screens use them later.
