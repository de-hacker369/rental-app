Part 1 of "Computer design" is built and pushed, but **not merged**. All tests pass here. **GitHub's automatic test has still not started**, so it has not passed or failed.

**Preview:** https://rental-app-git-claude-computer-design-noob-f6e0.vercel.app/log-in

Vercel says the build finished, but I can't open the preview from here. The pictures are above and in docs/pictures.

## What is new
- **Computer:** the side menu, the bar on top with search and "New", and the new dashboard, Rent page and Money page. The other owner pages have the same menu and bar.
- **Bars** replace the profit lines, on the phone too. Tap a month to see each home.
- **Rent page:** "Coming next", and the "10 tenants need you" layout for more than 10 tenants.
- **New owner:** the page with "Add your first home" and 3 steps.
- **Phone menu:** a soft shape behind the open page for everyone, and the number of late tenants on the owner's "Rent".
- **Real project:** only the owner's name changed, to "Amina (sample)". The new Sinza photo is in the app and shows on the preview.

## One difference from your answer
The app does not store if a tenant is a man or a woman. So it writes "If the tenant stays" for everyone, also for Juma.

## Please try on your phone
1. Log in as the owner. "Rent" in the menu should show a pink 1.
2. Open the Profit card and tap November. The bar is amber, and you see each home below it.
3. Turn on "Desktop site" in Chrome. Type "baraka" in the search and open the result.
4. Tap the moon at the top, then tap "New".

## What I tested
- **Every old and new check**, in light and dark, at the 8 widths.
- **0, 1, 5 and 50 tenants**, on the practice copy only. The sample tenants are removed again.
- **The number on "Rent"** goes away as soon as the payment is confirmed.
- **The menu** never covers the last line of a page.
- **Privacy:** the second owner and a tenant get no names from your search.
- **What failed on the way:** with 50 tenants, names were squeezed into very narrow columns at 980 px. I fixed it and added a check for it. Several old checks also had to learn the new layout.

## What I could not test
- The live preview
- A real phone and iPhone Safari
- A screen reader (it reads the page aloud for blind people)

## Questions for you
1. Do you approve part 1, so I can start part 2, the tenant pages, on the same branch?
2. Shall I merge part 1 into main now, or wait and merge both parts together? I suggest together, because GitHub's test may have run by then.
