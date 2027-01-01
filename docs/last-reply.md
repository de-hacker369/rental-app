# Part 4 with your own rent rules: pictures, database changes and problems

Nothing is built, and your real database is not changed. Your 8 rules are in PROJECT.md. The payment plan with dates and the printed notice of 30 days are there under Later.

The 16 pictures that you approved are saved in docs/step-9, numbers 43 to 58.

## 1. The pictures

These are drawings, not the real app. Phone: light left, dark right. Computer: light above, dark below. I checked one phone size and one computer size. All 8 widths come when I build.

**1. Someone tries a day after the paid time**

Your rule 7, with a button to pay the next 3 months. The number comes from the contract.

![Phone](pictures/01-stay-longer-phone.jpg)
![Computer](pictures/01-stay-longer-computer.jpg)

**2. Leaving after the paid time (changed)**

21 February: Juma is 20 days late. 28 February is the latest day, and Juma pays one month.

![Phone](pictures/02-leave-late-phone.jpg)
![Computer](pictures/02-leave-late-computer.jpg)

**3. "Are you sure?" for that day (new words)**

It says that the day can only move earlier, and what happens if Juma stays.

![Phone](pictures/03-leave-late-sure-phone.jpg)
![Computer](pictures/03-leave-late-sure-computer.jpg)

**4. The 3 days to pay, for the tenant**

2 February. No pink. The months that are due have a teal line.

![Phone](pictures/04-three-days-tenant-phone.jpg)
![Computer](pictures/04-three-days-tenant-computer.jpg)

**5. The 3 days to pay, for the owner**

The same calm colour. The reminder is a light button, because nothing is late yet.

![Phone](pictures/05-three-days-owner-phone.jpg)
![Computer](pictures/05-three-days-owner-computer.jpg)

**6. No answer, and the paid time is over (changed)**

4 February, the fourth day. It says "3 days late", because you count from the due day, as now.

![Phone](pictures/06-late-no-answer-phone.jpg)
![Computer](pictures/06-late-no-answer-computer.jpg)

**7. "Time to meet Baraka" on the first page**

Baraka is 28 days late in the sample data today. So you will see this card at once, without changing the day.

![Phone](pictures/07-meet-first-page-phone.jpg)
![Computer](pictures/07-meet-first-page-computer.jpg)

**8. Time to meet more than one tenant**

21 February. Three big cards would fill the whole first page, so several people become one list. Rehema is not in it, because Rehema's payment waits for an answer.

![Phone](pictures/08-meet-several-phone.jpg)
![Computer](pictures/08-meet-several-computer.jpg)

**9. "Time to meet Juma" on the tenant's page**

With the ready message, and what each choice costs.

![Phone](pictures/09-meet-owner-phone.jpg)
![Computer](pictures/09-meet-owner-computer.jpg)

**10. What Juma sees**

Kind, and with the 30 days' notice, so nobody is afraid.

![Phone](pictures/10-meet-tenant-phone.jpg)
![Computer](pictures/10-meet-tenant-computer.jpg)

## 2. Problems that your rules cause

**Problem 1: paying month by month is still possible, by saying "I am leaving" again and again.**

- Juma is late, chooses 28 February and pays one month. The app says "Nothing owed".
- Juma does not leave. On 1 March the 3 months are owed again, as in your rule 4.
- Juma chooses 31 March and pays one month. And so on, every month.
- **My suggestion:** the smaller amount works only once for each unpaid period. The second time Juma can still say "I am leaving", but the 3 months stay owed while Juma lives there. After a real "Moved out", only the months that Juma started count, as today. So nobody pays for months after leaving.

**Problem 2: your rules do not say what happens on the first 3 days.**

- On 2 February the paid time is over, so rule 1 gives no day. The rent is not late yet, so rule 3 does not work either.
- **My suggestion:** the same as rule 3. Until 28 February at the latest, and Juma pays February.

**Problem 3: someone who paid a part can lose money.**

- Juma pays 2 of the 3 months, for February and March. On 21 February Juma wants to leave at the end of March. Your rule 3 allows only 28 February, so the 350,000 for March is lost.
- **My suggestion:** keep your rule, because a part must never buy extra time. But before a part is sent, the form says: "This is a part of the rent. You still owe TZS 350,000, and it does not let you stay longer." So nobody is surprised.

**Problem 4: the tenant paid in time, but the owner answers late.**

- Juma sends the money on 2 February. Amina answers on 10 February. Today the app would say "late" from 4 February, although Juma did everything right.
- **My suggestion:** while a payment for the whole amount waits for an answer, the app says "To confirm", not late, and there is no "Time to meet". If Amina taps "Not received", the days count from the due day again.

**Problem 5: "Paid until" and "late" can disagree.**

- Baraka pays 1 of 3 months. Today the app then says "Paid until 31 December" and 0 days late. Your rule 5 says 28 days late. Both on one page is confusing.
- **My suggestion:** "Paid until" moves only when the whole period is paid: "Paid until 30 November, 28 days late. Baraka paid 150,000 of the 450,000." This also changes the words that you approved in part 3, after an undo. The owner still can't mark "Moved out" inside a month that was really paid, unless the tenant chose to leave.

**Small things, no answer needed**

- **The end of a month:** someone who is late on 27 February can choose only 27 or 28 February. From 1 March it is 31 March, with one more month to pay. Nobody is made to leave.
- **After the last day:** the app cannot know if Juma left. The first page asks "Has Juma moved out?" and says that the 3 months are owed again if Juma still lives there.
- **"Still owed":** rent in the first 3 days counts in "Still owed" on your first page and in the number next to Rent, because you said that the amount does not change. Only its colour on the tenant's pages is calm.
- **Within the paid time** the last day can move earlier and later, until the end of the paid time. "Never later" is only for someone who leaves while the rent is due or late.
- **When Juma has chosen a last day,** "Time to meet Juma" goes away.
- **Old contracts** say "late from the first day". The app gives these tenants 3 days too. That is better for them, so it breaks nothing.

## 3. The new rule 4 in the contract

Only for new contracts, and for the sample contracts after "Put sample data back".

- **Swahili:** "Muda uliolipiwa ukiisha, mpangaji ana siku 3 za kulipa. Kuanzia siku ya nne kodi inahesabiwa kuwa imechelewa, na siku za kuchelewa zinahesabiwa kuanzia siku ya kwanza."
- **English:** "When the paid time ends, the tenant has 3 days to pay. From the fourth day the rent is late, and the days late are counted from the first day."

Please let someone who speaks Swahili very well read it. The other 8 rules do not change. Your rule 3, what someone pays who leaves while the rent is late, is not in the contract. I put it on the list for the lawyer.

## 4. Database changes

There were 17. **Three are added, so now there are 20.** None of them changes an existing rent, payment, contract or account, or your own property.

| | Added | Why |
|---|---|---|
| 18 | New: a calculation of the last day until which whole periods are paid | The database counts month by month today. Your rules 1 and 5 count whole periods |
| 19 | New: a calculation of the latest day that a tenant may choose | The end of the paid time, or the end of this rent month. So nobody can send a later day past the screen |
| 20 | Changed: the text of the contract rules | The new rule 4, only for contracts made after the change |

Three of the 17 do a little more than before:

| | What | Now also |
|---|---|---|
| 1 | The table "stay answers" | Keeps for which paid period the answer was, for problem 1 |
| 4 | The calculation of the chosen last day | Knows when the promise is over: the day has passed, or the tenant is staying |
| 6 | The action "staying or leaving" | Refuses a day after the latest day, and moving the day later when the rent is due or late |

**Not in the database:** the 3 days, the 20 days, the days late and the messages are in the app's own rent calculation, lib/rent.ts. I change that file and its tests first, because every page uses it. If I find one more change while I build, I mark it "added" and ask you first.

## 5. Your phone test later

Still 3 runs in Supabase. The later day becomes **2 February** instead of 1 February, so you also see "Pay by 3 February". "Time to meet Baraka" and leaving while the rent is late can be tested with Baraka at once, without changing the day.

## 6. My questions

1. The smaller amount only once for each unpaid period (problem 1)? I suggest yes. Without it, your rule "never month by month" does not hold.
2. On the first 3 days, the same as when the rent is late (problem 2)? I suggest yes.
3. A part never buys extra time, and the form says so before sending (problem 3)? I suggest yes.
4. Not late while a payment for the whole amount waits for the owner (problem 4)? I suggest yes.
5. "Paid until" moves only when the whole period is paid (problem 5)? I suggest yes.
6. Are the new words of rule 4 good?
7. Are the 10 pictures good?

You can write "yes to all", or only the numbers you want different.
