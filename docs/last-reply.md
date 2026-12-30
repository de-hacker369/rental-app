Step 7, the guest pages, is built and pushed, but **not merged**. All tests pass here. GitHub's automatic test has still never started, so it has not passed or failed.

**Preview:** https://rental-app-git-claude-step-7-guests-noob-f6e0.vercel.app

Vercel says the build finished, but I can't open the preview from here. The pictures are above and in `docs/pictures`.

## First: 2 passwords and 1 command
**Joseph and Salma have no password yet**, so nobody can log in as them.

1. In Supabase, open **SQL Editor** and start a new query.
2. Paste this, and put your own passwords in place of PASSWORD1 and PASSWORD2, with at least 10 characters each:

```sql
update auth.users u
set encrypted_password = extensions.crypt(t.pass, extensions.gen_salt('bf'))
from (values
  ('Joseph (sample)', 'PASSWORD1'),
  ('Salma (sample)', 'PASSWORD2')
) as t(person, pass)
join public.profiles p on p.name = t.person
where u.id = p.id and length(t.pass) >= 10
returning p.name;
```

3. Tap **Run**. You should see 2 names.
4. Delete the saved query, because it contains the passwords.

**Replace your "Put sample data back" query too.** Don't run the old one any more. Copy the whole new text from here: https://github.com/de-hacker369/rental-app/blob/claude/step-7-guests/supabase/put-sample-data-back.sql

After a run it should say **7** sample homes, **1** payment to confirm, **1** home of your own and **7** log ins (5 until you set the 2 passwords).

## What is new
- **First page:** opens without an account. If you are logged in, you go to your own pages.
- **Log in page:** "or", then "Continue as guest". Computers and tall screens have the new design. The phone page and the ball stay.
- **Where do you want to live?** Areas with free homes, how many, and the price. If an area has nothing free, the page shows areas close to it.
- **Homes to rent:** all your filters, sorting, and the full amount to move in. The 3 free rooms in Temeke are one card.
- **Home page and photos:** facts, "Near this home" and full-screen photos. You had no picture of the home page for a computer, so I designed it: see picture 13.
- **Owner:** the area list, the 5 ticks, and "See the public list". For tenants, "Homes" opens the real list.

## On the real project
- I added Goba House, Kijitonyama Apartment, the photos of Temeke Rooms, the ticks and the small database change.
- Your own property, all log ins, tenants, payments and costs are exactly the same as before.
- **Until the merge, the main address shows the new homes without photos**, because the photo files come with this step.
- I made up the ticks, the water and security facts and the map points of the new homes, and that Salma moved in on 1 October 2026.

## Amina's figures
All Money totals are the same. These changed, counting only the sample homes:

| | Before | Now |
|---|---|---|
| Homes | 6, with 5 rented | 8, with 5 rented |
| Share rented | 83% | 62% |
| Empty homes | 1 | 3 |

On the Money page, Goba and Kijitonyama are in the lists with 0 profit and "Empty 1 month".

## Please try on your phone
1. Open the preview. Tap through to an area, then a home, then its photos.
2. Search for Sinza. It should say that nothing is free and show areas close to it.
3. Open the log in page and tap "Continue as guest".
4. Log in as Amina, edit Goba House, change a tick, and look at it as a guest.
5. Log in as Joseph, then as Salma. Joseph should see only Temeke Rooms, and Salma only Room 1.

## What I tested
- **Every old and new check**, at the 8 widths, in light and dark, with 0, 1 and 50 free homes on the practice copy.
- **Privacy:** guests get no map link, phone number, owner or tenant, on the pages or from the database. Amina and Joseph see nothing of each other.
- **The version that is online now** still works with the changed database.
- **What failed on the way:** two very quick taps on the filters lost the first one, and the log in page was too tall for very small phones. Both are fixed.

## What I could not test
- The live preview
- A real phone and iPhone Safari
- A screen reader (it reads the page aloud for blind people)

## Good to know
- After the merge, anyone with the link can see your own property on the public list, with its photos and prices.
- On computer screens wider than about 1,500 pixels, the big Tegeta photo is a little soft.

## Questions for you
1. Do you approve step 7, with my design of the home page for a computer, so I can merge it into main, even if GitHub's test has still never run?
2. The photo of Tegeta House is narrow, so on a computer half of its banner is blurred. Shall I use your wide Tegeta photo there? I suggest yes. It costs nothing.
