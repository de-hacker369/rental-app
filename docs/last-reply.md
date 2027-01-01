# Part 4, the fix: paying after "I am leaving"

You were right, and both cases were real. I repeated them on the practice copy first, and got the same answers as you. Now they are fixed there. Nothing is merged, and your real database is not changed.

The preview does not work with part 4 yet, because it uses the real database. Please wait with the phone test until after the change.

## 1. What was wrong, and what happens now

| | Before | Now |
|---|---|---|
| **A.** Asha leaves on 31 May, and pays 3,600,000 on 25 May. Amina confirms it | Still leaving, still on the public list, and "Moved out" on 31 May worked | Asha stays. The home leaves the list at once. "Moved out" on 31 May is refused |
| **B.** Rehema's 450,000 waits, and Rehema chooses 31 December. Amina confirms it | Nobody told Rehema that this money can be lost | Rehema still leaves, but the page and "Are you sure?" say first: TZS 450,000 is not refunded |

**How the app knows what came first:** each answer now keeps a list of the payments that were already sent at that moment. A payment that is not in the list came later. The "date paid" and the clock are not used for this any more.

**Your six rules**

| Your rule | What the app does |
|---|---|
| 1. Sent after the answer, and a full period past the last day | Means "I am staying", with any "date paid" |
| 2. The question | Your words, with "Yes, I am staying" and "Cancel". The server asks it too, for someone with an old page open |
| 3. It counts when the owner confirms | While it waits, "Moved out" is blocked. After "Not received" the old last day counts again |
| 4. Late, and only paying what is owed | Still leaving, and no question |
| 5. Already waiting | They can leave, with the warning |
| 6. The same rules in both places | Compared in 800 made-up stays |

## 2. The real pages

Real pages on the practice copy, with sample people. Phone: light left, dark right. Computer: light above, dark below. The 24 pictures of the other pages are in [my last reply](https://github.com/de-hacker369/rental-app/blob/174587a6dfc43db5ba63d030fd72ec6aaebb1f12/docs/last-reply.md).

**1. The new question, before the payment is sent**

Asha leaves on 31 May and pays for 6 more months. Cancel sends nothing, and what was typed stays in the form.

![Phone](pictures/01-question-phone.jpg)
![Computer](pictures/01-question-computer.jpg)

**2. The new warning, for a payment that already waits**

Rehema's 450,000 waits, and Rehema chooses 31 December.

![Phone](pictures/02-warning-page-phone.jpg)
![Computer](pictures/02-warning-page-computer.jpg)

**3. The same warning in "Are you sure?"**

![Phone](pictures/03-warning-sure-phone.jpg)
![Computer](pictures/03-warning-sure-computer.jpg)

**4. Rehema's page after it**

The warning stays until Amina answers.

![Phone](pictures/04-rehema-rent-phone.jpg)
![Computer](pictures/04-rehema-rent-computer.jpg)

**5. Asha's page after "Yes, I am staying"**

The last day still counts until Amina confirms the payment.

![Phone](pictures/05-asha-rent-phone.jpg)
![Computer](pictures/05-asha-rent-computer.jpg)

**6. Amina, before the answer (I added this)**

Amina reads that confirming means that Asha stays.

![Phone](pictures/06-amina-phone.jpg)
![Computer](pictures/06-amina-computer.jpg)

**7. Paying more than is owed, but not a full period (I added this)**

Juma owes 350,000 until the last day, and types 700,000. That is not a full period, so it does not mean staying. The form says what is not refunded.

![Phone](pictures/07-too-much-phone.jpg)
![Computer](pictures/07-too-much-computer.jpg)

**Small things that I decided**

- The title above the question is "Before you send it".
- After the last day has passed, the question says "your last day was 28 February 2027" instead of "you leave on".
- If Asha says yes, and then chooses a last day again while the payment waits, the newest answer counts. Asha is leaving, and gets the warning.
- If Amina later corrects that payment to 0, the last day counts again, because the money never came.

## 3. Test results

All of it ran on the practice copy, after the fix.

| What | Result |
|---|---|
| Your case A and your case B, step by step | Right now, also in the database |
| Paying before, on and after the last day | Right, also when the typed "date paid" does not fit the real order |
| A payment that waits, then "Confirm" or "Not received" | Right. "Not received" brings the old last day back |
| The app and the database, compared | The same in 800 made-up stays with 9,600 steps |
| Asha pays and Amina marks "Moved out" at the same moment | Only one wins, and the other reads what happened. Both orders, and exactly together |
| Amina confirms and marks "Moved out" at the same moment, and Asha pays while the last day changes | Right in both orders |
| A "yes" that is missing, or extra fields sent straight to the server | Nothing is saved |
| Browser checks | All 28 parts green, at all 8 widths, in light and dark |
| Database rules | 826 checks, 0 failed |
| "Put sample data back" and "Change the day" | Green |
| The app that is online now, with the new database | Works. The only difference is rule 4 in the sample contracts, which has the new words |

One of my new tests was wrong at first: it also counted an older payment of the same amount. I fixed the test, and ran all of it again.

**Not tested:** a real phone and WhatsApp. That is your phone test.

## 4. What changes in the real database

There are still 21 changes. Your fix needs no extra one, because nothing of part 4 is in the real database yet. Four of the 21 are different now, and they are marked **fixed**. No existing rent, payment, contract or account changes, and your own property does not change.

**New (10)**

| | What | Why |
|---|---|---|
| 1 | A table "stay answers" (**fixed**) | Keeps each answer: staying or leaving, the last day, and for which paid time. Now also which payments were already sent at that moment |
| 2 | A rule for who reads it | Only that tenant and that owner |
| 3 | A guard on it | An answer is never changed or deleted. A new answer is a new line |
| 4 | A calculation of the chosen last day (**fixed**) | All rules use the same day. Now it uses the order of saving, and a full period past that day |
| 5 | A list of rooms that a guest can ask for | Empty, or the tenant is leaving |
| 6 | The action "staying or leaving" (**fixed**) | Checks the day, and takes the home off the list when someone stays, all or nothing |
| 7 | A function that gives the app its day, and only the day | One place for the day |
| 8 | A calculation of the end of the whole periods that are paid | A part does not count there |
| 9 | A calculation of the latest day that a tenant may choose | Your rules, also for someone who goes past the screen |
| 10 | When the owner confirms a payment that means "I am staying" (**fixed**), the home leaves the public list and guests get the kind answer | Before, it worked only after the last day had passed |

**Changed (11)**

| | What | Why |
|---|---|---|
| 11 | The guard on tenancies | "Moved out" inside the paid time is possible only when the tenant chose to leave, and never before that day |
| 12 | The action "Moved out" | The same rule, with a clear message |
| 13 | The action "Undo moved out" | The old answer does not count after an undo |
| 14 | The guard on homes | A home whose tenant is leaving can be on the public list. "Free from" follows the last day |
| 15 | The calculation of the first free day | Uses the chosen last day |
| 16 | The action "Ask to visit" | Also for a home whose tenant is leaving |
| 17 | What a guest reads through the private link | The same, and the kind answer |
| 18 | The action "Apply" | The same, with a move-in day after the last day |
| 19 | What someone who applied reads | Knows these homes too |
| 20 | The action "Accept" | Still only for an empty home. People who can still get another room stay open |
| 21 | The contract rules | The new rule 4, only for contracts made after the change |

**Closed: nothing.**

**After the change**

- Replace your saved "Put sample data back" with the new one. I send you the link then. The old one stops with an error, and changes nothing, as soon as a tenant has given an answer. I tried it.
- Until the merge, the main address still believes that it is 29 December 2026.
- After the merge, the setting DEMO_TODAY in Vercel is not used any more. I will tell you when you can remove it.

## 5. Your phone test, after the change

**3 runs in Supabase:** "Put sample data back" before, "Change the day" in the middle, and "Put sample data back" at the end. You log in as Amina, Baraka, Rehema and Asha. If you lost their passwords, run the password command once.

I did the whole test myself before this fix. After it I did steps 5, 10, 11 and 13 again, the ones that the fix touches. They work.

| | Who | What you do | What you must see |
|---|---|---|---|
| | You | Run "Put sample data back" | The date is 2026-12-29 |
| 1 | Amina | First page, "See the message" at "Time to meet Baraka" | The message names no day to leave, because the month ends in 2 days |
| 2 | Baraka | "I want to leave". Try 15 January 2027, then 31 December 2026 | First: "Rent is paid 3 months each time." Then: TZS 150,000 to pay. Save it |
| 3 | Baraka | "I am staying", yes. Then "I want to leave" again, 31 December | TZS 450,000 again. The second time it stays 450,000. Do not save |
| 4 | Baraka | "Add a payment", type 150,000 | "After it you still owe TZS 300,000". Do not send |
| 5 | **New:** Rehema | "I want to leave", 31 December 2026, then the button. At "Are you sure?" tap Cancel | TZS 450,000 is not refunded if Amina confirms it |
| 6 | Amina, then Rehema | Amina: Rehema's payment, "Not received". Rehema: "I am staying" | Amina first reads "No answer yet", then: Rehema told you: "I am staying" |
| 7 | Asha | Contract, "I want to leave", 28 February 2027 | TZS 1,800,000 is not refunded, then "Are you sure?" |
| 8 | Amina, then a guest in a private tab | Amina: "Find a new tenant", "Find a new tenant now". Guest: Mbezi House, "Ask to visit", send it, keep the page open | Free from 1 March 2027 |
| 9 | Asha | "I am staying", yes. Then open the guest's page again | "The tenant is staying". Mbezi House is not on the list any more |
| 10 | Asha | "I want to leave", 31 January 2027, save | TZS 2,400,000 is not refunded |
| 11 | **New:** Asha | "Change the day", type 1 June 2027, tap "Pay the next 6 months". Type the reference TEST, tap "Send to the owner", then Cancel | "You told Amina that you leave on 31 January 2027. This pays for the time after that day. Are you staying?" After Cancel nothing is sent |
| | You | Run "Change the day". The date in it is already right | "The app now thinks that it is 2 February 2027" |
| 12 | Amina | First page, then Rent | 4 tenants owe 2,400,000. Juma: "pay by 3 February", not pink |
| 13 | Amina | "Asha moved out", 31 January, "The tenant chose to leave" | It works, although Asha paid until 31 May |
| | You | Run "Put sample data back" | The date is 2026-12-29 again |

The day changes for everyone who uses the preview, so do this when nobody else is testing.

## 6. My question

May I change your real Supabase database for part 4 of step 9, with these 21 changes?
