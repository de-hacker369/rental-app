# Handoff

Updated 29 December 2026.

## Done

- The plan and the Figma design (36 screens) are agreed.
- The sample photos are in public/photos.
- Belmont's design changes and the owner's Rent list are written in CLAUDE.md, PROJECT.md and PLAN.md.
- Step 1 is built on the branch claude/youthful-hypatia-yaiquj and tested in Chromium. It is not merged into main.
  - Colours are in app/globals.css, fonts in app/layout.tsx, shared pieces in components.
  - The test page is app/page.tsx. Its form only pretends to send (app/demo-form.tsx).

## Next

1. Connect the repository to Belmont's free Vercel account and give him the preview link.
2. Belmont tries it on his phone and approves step 1. Then merge the branch into main and mark step 1 as done in PLAN.md.
3. Step 2, only after he says to start.

## Known problems

- Not drawn in Figma: the owner's Rent list, the "Sign" button, the "See receipt photo" link and every computer layout. See PROJECT.md.
- The Vercel and Supabase projects do not exist yet. Ask Belmont before creating Supabase.
- Preview links on Vercel ask for a Vercel log in by default, so for now only Belmont can open them.
- Not tested in Safari or on a real phone yet.
- The back and plus buttons on the test page do nothing. The real screens use them later.
