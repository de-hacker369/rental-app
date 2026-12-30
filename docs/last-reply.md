Part 2 of "Computer design", the tenant pages, is built and pushed, but **not merged**. All tests pass here. **GitHub's automatic test has still never started**, so it has not passed or failed.

**Preview:** https://rental-app-git-claude-computer-design-noob-f6e0.vercel.app/log-in

Vercel says the build finished, but I can't open the preview from here. The pictures are in `docs/pictures`.

## Do this first: don't share Amina's log in yet
Amina's log in also opens **your own property**. A tester could change it or delete it. Amina's account page also shows **your real email address**. My plan below fixes both.

## What is new
- **My rent:** 12 months of the contract, the 3 payment steps, or "Add a payment". Late rent is pink, with the days late.
- **My home:** photo, facts, map, and the owner's name with Call and WhatsApp. On a phone it opens from "My rent". A tenant who moved out gets no phone number and no map, not even hidden in the page.
- **Your 4 fixes from part 1** are done.
- **Home screen:** the app opens full screen, and every page is in the menu or has its own way back. The receipt photo now opens inside the app. If you added the app to your phone before, remove it and add it again.
- **Your own property:** I did not touch it. The file with the sample data now refuses to run where a property like yours exists.

Two small differences from your pictures: the app never writes "her" or "his", and reading the whole contract says "coming soon".

## Please try on your phone
1. Log in as Rehema. You should see the 3 steps, if the payment still waits.
2. Tap "See my home", then "Open the map" and "WhatsApp". The number is a sample, so don't send or call.
3. Add the app to your home screen, open it there, and try the same links and a receipt photo.

## What I tested
- **Every old and new check**, in light and dark, at the 8 widths, with 0, 1, 5 and 50 tenants on the practice copy only.
- **What failed on the way:** some old checks looked for old words or found a title twice. I corrected those checks. I also fixed "Share the place", because its name disappeared for screen readers.

## What I could not test
- The live preview
- A real phone, iPhone Safari, and the app opened from a real home screen
- Real calls, WhatsApp and Google Maps. I only checked that the links are right.
- A screen reader (it reads the page aloud for blind people)

## My plan for the testers (nothing is built yet)
**1. Your own log in.** You make a new owner account with your email, and I move only your property to it. Its details, rooms and photos stay the same. Amina gets a sample email again. Then testers never see your property as an owner.

**2. Passwords for Baraka, Asha and Juma.** Amina and Rehema already have one. Change those two if you use them anywhere else.
1. Open Supabase on your phone, then your project, then **SQL Editor**, and start a new query.
2. Paste the text below. Replace PASSWORD1, PASSWORD2 and PASSWORD3 with 3 different passwords of at least 10 letters and numbers.
3. Tap **Run**. You should see 3 names. If a name is missing, that password is too short.
4. Delete the saved query, because it contains the passwords.

```sql
update auth.users u
set encrypted_password = extensions.crypt(t.pass, extensions.gen_salt('bf'))
from (values
  ('Baraka (sample)', 'PASSWORD1'),
  ('Asha (sample)', 'PASSWORD2'),
  ('Juma (sample)', 'PASSWORD3')
) as t(person, pass)
join public.profiles p on p.name = t.person
where u.id = p.id and length(t.pass) >= 10
returning p.name;
```

I tried it on the practice copy, and all three could log in. The log in emails are in Supabase under **Authentication**, then **Users**.

**3. Putting the sample data back.** I write one command that you run in the SQL Editor after each tester:
- It works only on the sample homes and people, and on what testers added to Amina's account.
- It never touches emails, passwords or your property.
- It compares your property before and after. If anything is different, it cancels everything.
- I test it on the practice copy first, with a made-up property in the place of yours.

Let one tester finish before the next one starts, because they all share the same data. Testers should use the main address after the merge, because preview links ask for a Vercel log in.

**4. Mikocheni Apartment.** I suggest taking it off the public list on the real project, so visitors see only one owner's homes. Keep the home and the second owner, because the tests that keep owners apart need them. Your own property would then have its own owner account too, but visitors would not notice.

## Questions for you
1. Do you approve part 2, so I can merge both parts into main, even if GitHub's test has still never run?
2. Do you say yes to moving your property to your own new log in, and giving Amina a sample email again?
3. Do you say yes to building the command that puts the sample data back, as planned above?
4. Do you say yes to taking Mikocheni Apartment off the public list on the real project?
