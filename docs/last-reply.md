# Part 4, staying or leaving: it works on the practice copy

It is built with your 8 rules and your answers. It is not merged, and your real database is not changed. The preview does not work with part 4 yet, because it uses the real database. Please wait with the phone test until after step 4 below.

**What happens next**

1. You read this page and look at the pictures.
2. You say yes or no to the change in the real database (part 4 of this page).
3. I compare everything before and after, and stop if anything else is different.
4. I send you the preview link, and you do the phone test (part 5).
5. I merge only after your second yes.

## 1. Your points, and where you see them

| Your point | What the app does now |
|---|---|
| Paid time is protected | Someone who paid February and March can choose 31 March. One day later is refused |
| The day moves only earlier | A new part does not move it. The database checks it too |
| The smaller amount only once | The second time, the full 3 months stay owed until the tenant has moved out, and the form says so |
| A part never stops the days late | Juma pays 2 of 3 months and is still 20 days late |
| The form says what is still owed | "This is a part of the rent. After it you still owe TZS 700,000. The days late do not stop until all of it is paid." |
| Time to meet, near the end of a month | With less than 7 days left, the message asks only for a meeting and names no day to leave |
| The whole amount waits for an answer | "To confirm", not late, and "Time to meet" is gone. After "Not received" it is back |

## 2. The real pages

These are pictures of the real app on the practice copy, with sample people. Phone: light left, dark right. Computer: light above, dark below.

### Staying or leaving

**1. The question, one month before the paid time ends**

![Phone](pictures/01-question-phone.jpg)
![Computer](pictures/01-question-computer.jpg)

**2. After "I am staying"**

![Phone](pictures/02-staying-phone.jpg)
![Computer](pictures/02-staying-computer.jpg)

**3. Amina reads the answer (the small line is new)**

I found this while I did your phone test myself: the question went away, but nothing told Amina the answer. Now it says: Juma told you: "I am staying".

![Phone](pictures/03-staying-owner-phone.jpg)
![Computer](pictures/03-staying-owner-computer.jpg)

**4. No answer yet**

![Phone](pictures/04-no-answer-phone.jpg)
![Computer](pictures/04-no-answer-computer.jpg)

**5. "Are you sure?" for leaving**

![Phone](pictures/05-sure-phone.jpg)
![Computer](pictures/05-sure-computer.jpg)

**6. After "I am leaving"**

![Phone](pictures/06-leaving-phone.jpg)
![Computer](pictures/06-leaving-computer.jpg)

**7. Amina's first page**

![Phone](pictures/07-first-leaves-phone.jpg)
![Computer](pictures/07-first-leaves-computer.jpg)

**8. The home is on the public list, and Asha still lives there**

![Phone](pictures/08-listed-phone.jpg)
![Computer](pictures/08-listed-computer.jpg)

**9. Someone applies before Asha has left**

![Phone](pictures/09-application-phone.jpg)
![Computer](pictures/09-application-computer.jpg)

**10. Asha stays after all**

![Phone](pictures/10-first-stays-phone.jpg)
![Computer](pictures/10-first-stays-computer.jpg)

**11. The chosen last day has passed**

![Phone](pictures/11-first-last-day-phone.jpg)
![Computer](pictures/11-first-last-day-computer.jpg)

### Your rent rules

**12. The 3 days to pay, for the tenant**

![Phone](pictures/12-due-phone.jpg)
![Computer](pictures/12-due-computer.jpg)

**13. The 3 days to pay, for the owner**

![Phone](pictures/13-due-owner-phone.jpg)
![Computer](pictures/13-due-owner-computer.jpg)

**14. A day that is too late**

![Phone](pictures/14-too-late-phone.jpg)
![Computer](pictures/14-too-late-computer.jpg)

**15. Leaving while the rent is late**

![Phone](pictures/15-leave-filled-phone.jpg)
![Computer](pictures/15-leave-filled-computer.jpg)

**16. "Are you sure?" for that day**

![Phone](pictures/16-sure-late-phone.jpg)
![Computer](pictures/16-sure-late-computer.jpg)

**17. After it: one month to pay**

![Phone](pictures/17-late-leaving-phone.jpg)
![Computer](pictures/17-late-leaving-computer.jpg)

**18. Paying a part: what is still owed**

![Phone](pictures/18-part-filled-phone.jpg)
![Computer](pictures/18-part-filled-computer.jpg)

**19. Two months of three are paid: still late, and the paid months are protected**

![Phone](pictures/19-part-phone.jpg)
![Computer](pictures/19-part-computer.jpg)

### Time to meet

**20. One tenant, on the first page**

![Phone](pictures/20-meet-one-phone.jpg)
![Computer](pictures/20-meet-one-computer.jpg)

**21. Near the end of a month: the message names no day to leave**

![Phone](pictures/21-meet-baraka-phone.jpg)
![Computer](pictures/21-meet-baraka-computer.jpg)

**22. Seven days or more left: the message names the day**

![Phone](pictures/22-meet-owner-phone.jpg)
![Computer](pictures/22-meet-owner-computer.jpg)

**23. More than one tenant**

![Phone](pictures/23-meet-many-phone.jpg)
![Computer](pictures/23-meet-many-computer.jpg)

**24. What the tenant sees**

![Phone](pictures/24-meet-phone.jpg)
![Computer](pictures/24-meet-computer.jpg)

## 3. Test results

Everything passes at the end. All of it ran on the practice copy.

| You asked for | Result |
|---|---|
| Your rules in lib/rent.ts and in the database, compared | The same in 600 made-up stays with 5,400 steps, and in 400 cases from part 3 |
| "I am leaving" twice in the same unpaid period | The second time the 3 months stay owed |
| A part of 1 and of 2 months | Still late. The latest days are 28 February and 31 March |
| Day 1, 3, 4, 19 and 20 after the paid time | Day 1 and 3: calm, "Pay by". Day 4 and 19: late. "Time to meet" comes when the page says "20 days late" |
| "Not received" after day 4 | Late again, counted from the due day |
| A contract that starts in the middle of a month | Right |
| A last day on 29, 30 and 31 | Right, also in February |
| A day that is too late, sent straight to the database | Refused, nothing saved |
| "I am staying" and "Moved out" at the same moment | One wins, the other gets a clear message. Both orders tested |
| A guest applies while the day changes | No mix of old and new day. Both orders tested |
| The app that is online now, with the new database | Works. I ran its own browser checks against it. The only difference is rule 4 in the sample contracts, which has the new words |

**All checks together**

- Browser: 30 parts, all green. The new pages were checked at all 8 widths, in light and dark.
- After that run I added the small line of picture 3, and a check in which a guest sends the real visit form for a home that someone still lives in. I then repeated the two parts with these pages: 122 and 5,220 checks, 0 failures.
- Database: 768 checks of the rules, and all tests with two people at the same moment.
- "Put sample data back" and "Change the day": all green.
- **Reading the day from the database** takes about 2 thousandths of a second on the practice copy. On the real one the distance adds some time. I measure it after the change.

**Mistakes that I found and fixed**

- Opening "You leave on" showed an error page.
- When only a part was waiting, the first page said "Time to meet Juma", but Juma's page had no message to send.
- Amina could not read the answer "I am staying" (picture 3).

**Not tested:** a real phone and WhatsApp. That is your phone test.

## 4. What changes in the real database

There are 21 changes: the 20 that you know, and 1 that is added. No existing rent, payment, contract or account changes, and your own property does not change.

**New (10)**

| | What | Why |
|---|---|---|
| 1 | A table "stay answers" | Keeps each answer: staying or leaving, the last day, and for which paid time |
| 2 | A rule for who reads it | Only that tenant and that owner |
| 3 | A guard on it | An answer is never changed or deleted. A new answer is a new line |
| 4 | A calculation of the chosen last day | All rules use the same day |
| 5 | A list of rooms that a guest can ask for | Empty, or the tenant is leaving |
| 6 | The action "staying or leaving" | Checks the day, and takes the home off the list when someone stays, all or nothing |
| 7 | A function that gives the app its day, and only the day | One place for the day |
| 8 | A calculation of the end of the whole periods that are paid | A part does not count there |
| 9 | A calculation of the latest day that a tenant may choose | Your rules, also for someone who goes past the screen |
| 10 | **Added:** when the owner confirms rent for a later time, and the chosen last day has passed, it counts as "I am staying" | Someone who pays for a later time still lives there. Without it, the home would stay on the public list |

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

I did all these steps myself on the practice copy, and they work.

| | Who | What you do | What you must see |
|---|---|---|---|
| | You | Run "Put sample data back" | The date is 2026-12-29 |
| 1 | Amina | First page, "See the message" at "Time to meet Baraka" | The message names no day to leave, because the month ends in 2 days |
| 2 | Baraka | "I want to leave". Try 15 January 2027, then 31 December 2026 | First: "Rent is paid 3 months each time." Then: TZS 150,000 to pay. Save it |
| 3 | Baraka | "I am staying", yes. Then "I want to leave" again, 31 December | TZS 450,000 again. The second time it stays 450,000. Do not save |
| 4 | Baraka | "Add a payment", type 150,000 | "After it you still owe TZS 300,000". Do not send |
| 5 | Amina, then Rehema | Amina: Rehema's payment, "Not received". Rehema: "I am staying" | Amina first reads "No answer yet", then: Rehema told you: "I am staying" |
| 6 | Asha | Contract, "I want to leave", 28 February 2027 | TZS 1,800,000 is not refunded, then "Are you sure?" |
| 7 | Amina, then a guest in a private tab | Amina: "Find a new tenant", "Find a new tenant now". Guest: Mbezi House, "Ask to visit", send it, keep the page open | Free from 1 March 2027 |
| 8 | Asha | "I am staying", yes. Then open the guest's page again | "The tenant is staying". Mbezi House is not on the list any more |
| 9 | Asha | "I want to leave", 31 January 2027, save | TZS 2,400,000 is not refunded |
| | You | Run "Change the day". The date in it is already right | "The app now thinks that it is 2 February 2027" |
| 10 | Amina | First page, then Rent | 4 tenants owe 2,400,000. Juma: "pay by 3 February", not pink |
| 11 | Amina | "Asha moved out", 31 January, "The tenant chose to leave" | It works, although Asha paid until 31 May |
| | You | Run "Put sample data back" | The date is 2026-12-29 again |

The day changes for everyone who uses the preview, so do this when nobody else is testing.

## 6. My question

May I change your real Supabase database for part 4 of step 9, with these 21 changes?
