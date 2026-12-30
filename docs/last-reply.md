Both parts of "Computer design" are merged into main, and the second owner is gone from the real project. The command that puts the sample data back is ready for you, but **I did not run it on the real project**. Step 7 is only a plan.

## The link for your testers
**https://rental-app-neon-eta.vercel.app/log-in**

I opened it without any log in, like a stranger would. It shows your app with the new design, and **no Vercel log in**. You approved a small setting that lets me open this address. I did not log in with your testers' accounts.

## What I did
- **GitHub's test:** it has still never run. That is written in HANDOFF.md.
- **Real project:** I removed only the second owner's account, Mikocheni Apartment and its one cost. I compared everything else before and after, and all of it is the same: your property, the other homes, the payments, and all emails and passwords.
- **Notes:** the 5 log ins stay for your testers, Amina is the only owner, and PLAN.md has the reminder for before you share the app outside your family.

## Putting the sample data back
**Set it up once:**
1. Open this page and copy the whole text with the copy button above it: https://github.com/de-hacker369/rental-app/blob/claude/sample-data-back/supabase/put-sample-data-back.sql
2. In Supabase, open your project, then **SQL Editor**, and start a new query.
3. Paste the text and name the query "Put sample data back". It has no passwords in it, so you can keep it.

**After each tester:**
1. Open that query and tap **Run**. If Supabase warns that the query deletes things, that is right: confirm it.
2. Read the answer. It should say "Done. The sample data is back", with **4** sample homes, **1** payment to confirm, **1** home of your own and **5** log ins.
3. If you see an error instead, nothing was changed. Send me its words.

I tested it on the practice copy with a made-up home in place of yours. The sample data came back exactly. When I made the command try to change that home or a password, it cancelled everything.

**Two things to know:**
- **Tell your family not to edit or delete your own property.** Amina's log in can do both, and the command can't bring it back. Keep your photos on your phone.
- **Tell me before you add another home of your own.** The command removes every home added to Amina's account after 1:00 at night on 31 December, Tanzanian time, because it takes it for a tester's home.

## My plan for step 7, the visitor pages
1. **Welcome page:** your wide Tegeta photo, the title, one line, the search and "Find a home". A small card shows one real free home. On a phone it stays as in Figma.
2. **Homes to rent:** cards with the rent and the full amount to move in, sorting, and all your filters. Rooms with the same price, size and payment months show as one card, such as "9 rooms free, 125,000 each".
3. **Home details:** photos, facts, the rent and the area. The map and the phone number are not there, not even hidden in the page.
4. **Photos:** full screen, with swiping, and buttons for the keyboard.
5. **For Amina and the tenants:** "See the public list" for the owner, and the tenants' "Homes" button opens the real list.

**Hidden for now:** "List your home", "I own property" and "How it works". I also suggest hiding "I have an invite link" until invites work, and writing "Asking to visit: coming soon" on each home.

**Tests:** all 8 widths, light and dark, 0, 1 and 50 free homes on the practice copy, and that a visitor can't get private details from the database. It needs no new package, no money and, as far as I can see, no database change.

Your pictures don't show home details on a computer. I will design it in the same style and show you before you approve the step.

## Questions for you
1. **Should strangers see your own property in step 7?** Its 9 rooms are switched on for the public list, so anyone with the link would see its photos and prices. I suggest switching them off until you really want visitors: open the property, then switch off "Show on the public list" for each room. Your family still sees it with Amina's log in.
2. **Is the full amount to move in only the rent, for example 3 x 500,000?** Or do you also ask for a deposit or another fee? I suggest only the rent for now.
3. **Without your property, only Tegeta House is on the list, so there is little to filter. Is that fine for now?** I suggest yes. More sample homes would change the dashboard and Money figures you approved.
4. **Do you say yes to building step 7 with this plan?**
5. **May I merge the "put sample data back" file into main?** It changes nothing in the app.
