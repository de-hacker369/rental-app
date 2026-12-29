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

## Next

1. Step 2: tell Belmont the plan and the test package first, and wait for his yes.

## Known problems

- Belmont wants icon and page loading rules in CLAUDE.md and PLAN.md. The message with those rules never arrived, so ask him to send them again.
- Open questions about moved out and the Money page are listed in PROJECT.md. The first one is needed in step 2.
- Not drawn in Figma: the owner's Rent list, the "Sign" button, the "See receipt photo" link and every computer layout. See PROJECT.md.
- Vercel is connected (free plan). The main address shows the main branch and is public. Each other branch gets its own preview link.
- The Supabase project does not exist yet. Ask Belmont before creating it.
- Preview links on Vercel ask for a Vercel log in by default, so for now only Belmont can open them.
- Not tested in Safari (iPhone) yet.
- The back and plus buttons on the test page do nothing. The real screens use them later.
