# Part 3 is online, and the plan for part 4: staying or leaving

Part 3 is merged. Part 4 is only a plan: nothing is built, and your real database is not changed.

## 1. Part 3 is on the main address

- GitHub's tests on main are green, and https://rental-app-neon-eta.vercel.app has the new version.
- The pages for guests open without errors. A made-up log in gets the normal "not right" message. Without a log in, nobody can open an owner's or a tenant's page.
- I have no passwords, so I could not look inside. Please log in once as Amina.
- Your decisions about the paid plans are in PROJECT.md, under Later. Nothing of it is built.

## 2. What part 4 does

- The tenant says "I am staying" or "I want to leave", and chooses the last day.
- The owner sees the answer, or "No answer yet".
- The owner can look for a new tenant while the old one still lives there. Accepting someone waits until "Moved out".
- The whole app reads its day from one place, the database.

## 3. The pictures

These are drawings, not the real app. Phone: light left, dark right. Computer: light above, dark below. The number in brackets is the picture that you approved before. I checked them at one phone size and one computer size. All 8 widths come when I build.

**1. The question on My rent (27, now with today's design)**

It appears one month before the paid time ends, only when no payment waits for an answer. The tenant is asked once for each paid time.

![Phone](pictures/01-question-phone.jpg)
![Computer](pictures/01-question-computer.jpg)

**2. After "I am staying" (new)**

No "Are you sure?" here, because nothing is lost. The tenant can still choose "I want to leave".

![Phone](pictures/17-you-are-staying-phone.jpg)
![Computer](pictures/17-you-are-staying-computer.jpg)

**3. "I want to leave" on the Contract page (3, same as approved)**

This button is always there, so a tenant does not need to wait for the question.

![Phone](pictures/02-want-to-leave-phone.jpg)
![Computer](pictures/02-want-to-leave-computer.jpg)

**4. Choosing the last day (28, same as approved)**

The field is empty at first. The picture shows it filled in.

![Phone](pictures/03-last-day-phone.jpg)
![Computer](pictures/03-last-day-computer.jpg)

**5. "Are you sure?" for leaving (new, you asked for it)**

It repeats the day and the money that is lost, because a wrong day costs real money.

![Phone](pictures/04-leave-sure-phone.jpg)
![Computer](pictures/04-leave-sure-computer.jpg)

**6. After "I am leaving" (29, same as approved)**

After the last day has passed it says "Your last day was 28 February 2027", with the same two buttons.

![Phone](pictures/05-leaving-phone.jpg)
![Computer](pictures/05-leaving-computer.jpg)

**7. "Are you sure?" when someone changes back to staying (new)**

See question 4.

![Phone](pictures/06-stay-sure-phone.jpg)
![Computer](pictures/06-stay-sure-computer.jpg)

**8. Leaving after the paid time (new)**

Juma paid until 31 January and wants to leave on 28 February. Juma owes one month, not three. See question 2.

![Phone](pictures/07-still-pay-phone.jpg)
![Computer](pictures/07-still-pay-computer.jpg)

**9. Amina sees it on the first page (new)**

This card stays until the home is on the public list, or until Asha has moved out.

![Phone](pictures/08-owner-first-page-phone.jpg)
![Computer](pictures/08-owner-first-page-computer.jpg)

**10. Find a new tenant (30, changed)**

The button "Asha moved out" is gone. It comes only from the chosen last day.

![Phone](pictures/09-find-new-phone.jpg)
![Computer](pictures/09-find-new-computer.jpg)

**11. On the public list (31, changed)**

The same change.

![Phone](pictures/10-listed-phone.jpg)
![Computer](pictures/10-listed-computer.jpg)

**12. What a guest sees (new day, same page)**

"Free from 1 March 2027". The guest does not read who lives there or why.

![Phone](pictures/11-guest-phone.jpg)
![Computer](pictures/11-guest-computer.jpg)

**13. A visit while someone still lives there (new)**

A reminder to ask Asha first. There is no automatic message to Asha.

![Phone](pictures/12-visit-phone.jpg)
![Computer](pictures/12-visit-computer.jpg)

**14. An application while someone still lives there (new)**

There is no Accept button yet. Amina can tell Grace to wait, or decline.

![Phone](pictures/13-application-phone.jpg)
![Computer](pictures/13-application-computer.jpg)

**15. Asha changed back to staying (new)**

"See who to tell" opens the requests, with a ready WhatsApp message for each guest.

![Phone](pictures/18-asha-stays-phone.jpg)
![Computer](pictures/18-asha-stays-computer.jpg)

**16. No answer yet (32, same as approved)**

With a ready WhatsApp message.

![Phone](pictures/14-no-answer-phone.jpg)
![Computer](pictures/14-no-answer-computer.jpg)

**17. No answer, and the paid time is over (new)**

It is late rent from the first day. "Juma moved out" is possible now.

![Phone](pictures/15-paid-time-over-phone.jpg)
![Computer](pictures/15-paid-time-over-computer.jpg)

**18. The chosen last day has passed (new)**

Today the app would stay silent until 30 November, when Asha's contract ends. See question 3.

![Phone](pictures/16-last-day-over-phone.jpg)
![Computer](pictures/16-last-day-over-computer.jpg)

## 4. When the tenant changes their mind, or does not answer

**Changes the day**
- The tenant can change it until the owner marks "Moved out".
- "Free from" on the public list changes too. Amina sees the new day on the first page.
- Guests who asked already stay in the list. Amina gets a ready message with the new day.

**Changes from leaving to staying**
- The home leaves the public list at once.
- Open visits and applications read "The tenant is staying". Visits that were accepted for a later day read it too. If another room in that building is free, they stay open.
- Amina gets a ready WhatsApp message for each guest.
- This is possible until "Moved out". After that, only Amina can undo it, for 7 days, as in part 3. After an undo the old answer no longer counts, and the tenant can choose again.

**Changes from staying to leaving**
- Always possible, with "I want to leave".

**Does not answer at all**
- Nothing happens by itself. The app never ends a tenancy.
- Amina sees "No answer yet" and can ask on WhatsApp.
- After the paid time it is late rent from the first day, as you decided. Amina can send a reminder.
- When the contract has ended too, the first page asks "Has Juma moved out?", as in part 3.

**Two people at the same moment**, for example Asha taps "I am staying" while Amina taps "Asha moved out": one wins, and the other reads what happened.

## 5. Every change in the real database

There are 17 in this plan. No existing rent, payment, contract, account or photo changes. Your own property stays as it is. If I find that one more is needed while I build, I mark it "added" and ask you first, as before.

**New (7)**

| | What | Why |
|---|---|---|
| 1 | A table "stay answers": staying or leaving, the last day, and when it was answered | Both sides can see what was said and when |
| 2 | A rule for who reads it: only that tenant and that owner | Nobody else sees it |
| 3 | A guard on it: an answer is never changed or deleted. A new answer is a new line | It is a record |
| 4 | A calculation of the chosen last day | Every rule below uses the same day |
| 5 | A list of rooms that a guest can ask for: empty, or the tenant is leaving | Visits and applications can start early |
| 6 | The action "staying or leaving", only for the tenant who lives there | Checks the day, and takes the home off the list when someone stays, all or nothing |
| 7 | A function that gives the app its day, and only the day | The app and the database can never disagree about today |

**Changed (10)**

| | What | Why |
|---|---|---|
| 8 | The guard on tenancies | "Moved out" inside the paid time becomes possible, but only when the tenant chose to leave, and never before that day |
| 9 | The action "Moved out" | The same rule, with a clear message |
| 10 | The guard on homes | Today a home with a tenant cannot be on the public list. Now it can, if the tenant is leaving. "Free from" then follows the last day and cannot be typed by hand |
| 11 | The calculation of the first free day | Uses the chosen last day |
| 12 | The action "Ask to visit" | Accepts a home whose tenant is leaving |
| 13 | What a guest reads through the private link | The same, and the kind answer |
| 14 | The action "Apply" | The same, with a move-in day after the last day |
| 15 | The action "Accept" | Still only for an empty home. It must not decline people who can still get a room whose tenant is leaving |
| 16 | The action "Undo moved out" | The same, and the old answer no longer counts |
| 17 | What someone who applied reads | Knows the homes whose tenant is leaving |

**Closed: nothing.** I will test that the app that is online now keeps working with all 17, before I ask for your yes to change the real database.

**Not in the database, but important:** the app's own rent calculation must also know the last day. Otherwise someone who leaves would be asked for months after leaving.

## 6. One day for the whole app

**Today** the day is written in two places: a setting in Vercel (DEMO_TODAY) and the database. If you change only one, they disagree.

**After part 4**
- The app asks the database for the day, once for each page, together with the other questions. So pages should not open slower. I measure this.
- The setting in Vercel is not used any more.
- If the database does not answer, the page shows an error. It never guesses a day.
- Before real users there is one place to empty, not two.

**How you try a later day**

1. In Supabase you save one new short query, "Change the day".
2. At the top is one date. You type 2027-02-01 and tap Run. It shows the new day.
3. "Put sample data back" sets the day back to 29 December 2026. You need no extra command for that.

- "Change the day" refuses when the app uses the real day. So nobody can use it by mistake after real users come.
- The day changes for everyone, also for your testers. Do it when nobody else is testing.
- Until I merge part 4, the main address still believes it is 29 December. So use only the preview for this test.

## 7. Your phone test

You save two queries: the new "Put sample data back" and "Change the day". You run Supabase **3 times**: once before the test, once in the middle and once at the end. You log in as Amina, Rehema and Asha. If you lost their passwords, run the password command once more.

| | Who | What you do | What you must see |
|---|---|---|---|
| | You | Run "Put sample data back" | |
| 1 | Amina | Rehema's payment: "Not received" | On Rehema's page: "Is Rehema staying? No answer yet" |
| 2 | Rehema | Log in, tap "I am staying" | "Saved". Amina sees that Rehema is staying |
| 3 | Asha | Contract, "I want to leave", 28 February 2027 | TZS 1,800,000 is not refunded, then "Are you sure?" |
| 4 | Amina | First page, "Find a new tenant", then "Find a new tenant now" | No "Asha moved out" button yet |
| 5 | Guest, private tab | Mbezi House, "Ask to visit", send it, keep the private link open | "Free from 1 March 2027" |
| 6 | Asha | "I am staying", yes | The guest's private link says that the tenant is staying, and Mbezi House is not on the list |
| 7 | Asha | "I want to leave" again, 31 January 2027 | TZS 2,400,000 is not refunded |
| | You | Run "Change the day" with 2027-02-01 | |
| 8 | Amina | First page | 4 tenants owe 2,400,000. "Has Asha moved out?" and "Has Juma moved out?" |
| 9 | Amina | "Asha moved out", 31 January | It works, although Asha paid until 31 May |
| | You | Run "Put sample data back" | The day is 29 December 2026 again |

I calculated the 2,400,000 with the app's own rent rules and the sample data.

## 8. My questions

**1. May the owner mark "Moved out" when a late tenant chose a day far away?** I suggest yes, but only when the paid time is over and rent is owed. Your rule says "never before the chosen last day". A tenant who does not pay could choose a day 10 months away, leave, and block the home for 10 months. This changes your rule a little, so I need your clear yes.

**2. Does someone who leaves after the paid time pay only until the last day?** I suggest yes, for each month that they start. Juma stays until 28 February: 350,000, not 1,050,000 for three months. Asking for months after leaving is not fair, and it makes "Still owed" wrong.

**3. May the first page also ask "Has Asha moved out?" when the chosen last day has passed?** I suggest yes. Today it asks only when the contract and the paid time have both ended. For Asha that is 9 months too late.

**4. "Are you sure?" also when someone changes from leaving to staying?** I suggest yes, because guests get an answer at once. For a first "I am staying" I suggest no, because nothing is lost.

**5. May the last day be at most 12 months away?** I suggest yes. It stops typing mistakes in the year.

**6. The last day moves later, and someone applied for an earlier move-in day. What then?** I suggest: the application stays open, and Amina gets a ready message. Closing it by itself could lose a good tenant.

**7. A separate query "Change the day"?** I suggest yes. A date inside "Put sample data back" would also delete what you are testing each time.

**8. Are the 18 pictures good?**

You can write "yes to all", or only the numbers you want different.

After your yes I build part 4 on the practice copy only. I ask again before I change the real database, and again before the merge.
