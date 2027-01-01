# The plan: new account page, then Swahili and English

Nothing is built yet. I wait for your yes and your answers.

**Your real database does not change in part 1 or part 2.** No new package, and nothing that costs money.

## Part 1: account page, privacy and safety

- **Account page:** as in your pictures, for owner, tenant and guest. On a phone, "Edit" opens the page "Your details". On a tablet and a computer the form is on the page itself. The Language row comes in part 2.
- **Light or dark:** the button is at the top right of every page on a phone. "Same as my phone" and the "Light or dark" card go. One exception: a house photo on the full screen has no button, so the photo stays free.
- **Privacy policy and Terms of use:** two public pages that open in a new tab. What was typed in the sign up form stays.
- **Help:** short questions and answers, different for each person.
  - Guest: How do I visit a home? How do I apply?
  - Tenant: How do I pay? What does "to confirm" mean? When is my rent late? What if the owner did not get my payment? How do I tell the owner that I leave?
  - Owner: How do I confirm a payment? How do I correct a mistake? What do I do when a tenant moves out? How do I invite a tenant?
- **Delete account:** the words "Coming in version 2", and nothing to tap.
- **Log in page:** both links at the bottom. I test that it still fits on a small phone.
- **Sign up:** the new tick starts empty, and the server refuses an application without it. Someone who already has an account does not see it.
- **No outside scripts:** your exact words go in CLAUDE.md, with a test. A Content-Security-Policy is a list that tells the browser whose code may run. Ours allows only our own. On the preview, Vercel's own small toolbar may disappear. That is right, because it is a script from outside.

## Part 2: Swahili and English

- All sentences go in two lists, one for each language. When a sentence is missing in one list, the test fails.
- The phone remembers the choice. It belongs to the phone, not to the account, so nothing changes in the database.
- Many phones in Dar es Salaam are set to English. Then the app starts in English, so the language button must be easy to see.
- Some words are saved in the database in English, such as "Whole house", "Room 2" and "Rent was not paid". The app shows them in Swahili, and the database stays as it is. What a person typed is never translated.
- House names, areas, the slogan, and the contract text stay as they are. The page around the contract is translated.
- I build the guest and tenant pages first and give you a preview, so you can correct the Swahili early. Then the owner's pages. There is one merge, when everything is ready, so the live app is never half Swahili.

## The emails from Supabase

Supabase sends one email for us: the link for a new password. It is in English, and on our free email service we cannot change the words. That service also sends only to you.

- **Now:** you do nothing. The email stays English. Our pages before and after it are in both languages.
- **Before real users:** you choose an email service, and it probably needs our own web address, which costs money. You put its key in Supabase yourself, never in chat. I write one email with Swahili first and English below it.

## 30 words to correct

This is my own Swahili. No Swahili speaker has checked it, so please change what sounds wrong.

| | English | Swahili |
|---|---|---|
| 1 | Rent | Kodi |
| 2 | Owner | Mwenye nyumba |
| 3 | Tenant | Mpangaji |
| 4 | Home | Nyumba |
| 5 | Room | Chumba |
| 6 | Area | Eneo |
| 7 | Payment | Malipo |
| 8 | Receipt | Risiti |
| 9 | Reference number | Namba ya muamala |
| 10 | Paid until 31 May | Imelipwa hadi 31 Mei |
| 11 | Pay by 3 April | Mwisho wa kulipa: 3 Aprili |
| 12 | 3 days late | Imechelewa siku 3 |
| 13 | Owes 150,000 | Anadaiwa 150,000 |
| 14 | To confirm | Inasubiri kuthibitishwa |
| 15 | Confirm | Thibitisha |
| 16 | Not received | Haijapokelewa |
| 17 | Contract | Mkataba |
| 18 | Sign | Weka saini |
| 19 | Ask to visit | Omba kuiona nyumba |
| 20 | Application | Ombi la nyumba |
| 21 | Accept / Decline | Kubali / Kataa |
| 22 | Empty | Iko wazi |
| 23 | Move in | Kuhamia |
| 24 | Moved out | Amehama |
| 25 | I am staying | Ninaendelea kukaa |
| 26 | I want to leave | Nataka kuhama |
| 27 | Cost / Profit | Gharama / Faida |
| 28 | Account | Akaunti |
| 29 | Log in / Log out | Ingia / Toka |
| 30 | Password | Neno la siri |

## My questions

If you agree with everything I recommend, write "yes to all" and your corrections to the 30 words.

**For part 1**

1. **The line under "Privacy policy" and "Terms of use".** Your picture says "Draft. A lawyer checks it before real users." I recommend "Sample. No lawyer has checked this text.", because you asked for that and it is clearer. Yes?
2. **More text in the Privacy policy.** Your picture leaves out a few true things. I recommend adding these:
   - A guest who asks to visit gives a name and phone number, and that owner sees them.
   - We count log in tries and visit requests in a scrambled form, to stop misuse.
   - Your phone remembers the private links of your visits.
   - Two companies keep the app running: Supabase, which stores the data in Germany, and Vercel.
3. **A Back button on those two pages.** It is not in your picture, but the app on the home screen has no back button of its own. Yes?
4. **A guest on a computer** has no Account page in the menu, so nothing leads to Help. I recommend a small line at the bottom of the guest pages, only on a computer: Help, Privacy policy, Terms of use. Yes?
5. **Should the app save that someone ticked "I agree"?** I recommend: not now, because the text is only a sample. Real users will need it, with the date and the version of the text. That is a small database change, and I would put it under "Before real users".

**For part 2**

6. **The language button on the log in page and the guest pages.** I recommend a small button next to the moon with the name of the other language: "Kiswahili" when the app is in English, and "English" when it is in Swahili. One tap changes it. Yes?
7. **The time of a visit.** 10:00 is "saa 4" in Swahili, so a mistake is easy. I recommend showing both: "saa 4 asubuhi (10:00)", "saa 8 mchana (14:00)", "saa 10 jioni (16:00)". Yes?
8. **The ready WhatsApp messages from the owner to a tenant or guest.** I recommend the language that the owner uses in the app. The owner can still change the words in WhatsApp. Yes?

After your yes I build part 1 only. Then you get the preview and a phone test.
