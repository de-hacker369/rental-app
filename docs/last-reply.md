# Step 9 is done and on main

Part 4, staying or leaving, is merged. With it, all four parts of step 9 are on the live app: https://rental-app-neon-eta.vercel.app

## 1. What I checked

| | Result |
|---|---|
| The branch before the merge | Still at 7fc32ad, with everything from main, and GitHub's tests green |
| The day in the real database | 2026-12-29. I only looked |
| The merge | A merge commit, 94b8d76. No squash, no force push, and no branch deleted |
| The files on main | Exactly the same as the branch you tested |
| GitHub's tests on main, and Vercel | Green |
| The live app | The first page, areas, list, 3 home pages and log in open without errors |
| /owner and /tenant | Ask for a log in |
| The real database | I changed nothing |

The live app now reads its day from the database. That takes about 22 milliseconds.

**Not part of your phone test:** the guest's "Ask to visit" on Mbezi House, while Asha is leaving. The automatic tests cover it on the practice copy: a guest asks, Asha stays, and the guest reads "The tenant is staying".

## 2. Remove DEMO_TODAY in Vercel

No page uses it any more. Leaving it there does no harm, so there is no hurry.

1. Open vercel.com in your phone's browser and log in.
2. Tap the project rental-app.
3. Open the menu and tap "Environment Variables". If you do not see it, look under "Settings".
4. Find DEMO_TODAY in the list. If it is not there, you are done.
5. Tap the three dots next to it, then the choice to remove or delete it, and confirm.

Remove only DEMO_TODAY. The other names, such as SUPABASE_SECRET_KEY, must stay, or nobody can log in. You do not need to build the app again.

## 3. Next

Swahili and English. I have not started it, and I wait for your message with the full list.
