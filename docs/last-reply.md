# Part 2 is online, and the plan for part 3: moved out

Part 2 is merged. Part 3 is only a plan: nothing is built, and your real database is not changed.

## 1. Part 2 is on the main address

- https://rental-app-neon-eta.vercel.app has the new version. GitHub's tests are green.
- 7 pages for guests open without errors. A made-up log in gets the normal "not right" message. Without a log in, nobody can open a contract, change one or cancel one.
- Just before the merge I looked in the real database: all 6 active tenancies have a contract, and nobody waits for a signature.
- I have no passwords, so I could not look inside as Amina there.

## 2. "Delete my account"

Your rules are in PROJECT.md and HANDOFF.md, under "Before real users". Nothing is built.

## 3. What part 3 does

- The owner marks "Moved out" with a day and a reason, and can undo it for 7 days.
- The owner records old rent that someone pays after leaving.
- When a contract has ended, the first page asks "Has ... moved out?"
- "Remind on WhatsApp" for late rent.

**What part 3 cannot do yet:** a tenant who leaves before the paid time ends. That needs "I want to leave", which is part 4.

## 4. What changes from the approved pictures

Pictures 18, 20, 23 and 25 stay as you approved them. These are drawings, not the real app. Phone: light left, dark right. Computer: light above, dark below.

**1. The day is empty at first (changes 19)**

The owner chooses it. Picture 19 filled it in. One wrong day can cost a tenant a whole month: if Juma left on 31 January and the page says 1 February, Juma owes 350,000 more.

![Phone](pictures/01-day-phone.jpg)
![Computer](pictures/01-day-computer.jpg)

**2. A payment waits for an answer (new)**

This is your rule: answer the payment first.

![Phone](pictures/02-payment-first-phone.jpg)
![Computer](pictures/02-payment-first-computer.jpg)

**3. The paid time has not ended (changes 22)**

The WhatsApp message about "I want to leave" is gone, because that button comes in part 4. The message comes back then. It also says "from 31 May", not "after 31 May", because the last paid day itself is allowed.

![Phone](pictures/03-paid-time-phone.jpg)
![Computer](pictures/03-paid-time-computer.jpg)

**4. After saving (changes 21)**

New words: after an undo, the room leaves the public list again. Everything else is the same.

![Phone](pictures/04-undo-phone.jpg)
![Computer](pictures/04-undo-computer.jpg)

**5. What Amina sees after an undo (new)**

The owner reads the same news as the tenant. Only the tenant's page was drawn before.

![Phone](pictures/05-undone-phone.jpg)
![Computer](pictures/05-undone-computer.jpg)

**6. What Baraka sees after moving out (changes 24)**

Picture 24 said "Talk to Amina", but Amina's number is hidden from that moment. So there is a WhatsApp button now. See question 3.

![Phone](pictures/06-tenant-moved-out-phone.jpg)
![Computer](pictures/06-tenant-moved-out-computer.jpg)

**7. "Has Salma moved out?" on Joseph's first page (new sample)**

This is how you can test the question without changing the day. See question 1. The other cards stay under it.

![Phone](pictures/07-question-phone.jpg)
![Computer](pictures/07-question-computer.jpg)

**8. The same question on 1 February (changes 26)**

Now 4 tenants owe 2,400,000, the same as lib/rent.ts.

![Phone](pictures/08-question-february-phone.jpg)
![Computer](pictures/08-question-february-computer.jpg)

### Small things without a picture

- When two phones do something at the same moment, one wins and the other reads what happened. For example: Baraka sends a payment while Amina taps "Moved out".
- Undo is refused when the home has a new tenant, or when the person already has another home.
- After an undo, guests who asked for that home get a kind answer: "The tenant is staying."
- "Amina undid it" stays on My rent for 30 days, and always on the contract page.
- The contract page of someone who left gets a link to all their payments. Today you can't open them when nothing is owed.

## 5. Every change in the real database

There are 17. No rent, payment, contract, account or photo changes. Your own property has no tenants, so nothing there is touched.

**New (7)**

| | What | Why |
|---|---|---|
| 1 | A table "move outs": day, reason, when it was marked, when it was undone | Both sides can see that it was undone |
| 2 | A rule for who reads it: only that owner and that tenant | Nobody else sees it, and nobody writes in it directly |
| 3 | A guard on it: never deleted, and undone only once | It is a record |
| 4 | A calculation of "paid until" | The database can protect paid time by itself. A test compares it with the app |
| 5 | The action "Moved out" | Checks the day, the reason, the paid time and waiting payments, all or nothing |
| 6 | The action "Undo" | Checks the 7 days and that nobody new has the home, and takes it off the public list |
| 7 | The action "Still living here" | Saves the day, so the app asks again after 30 days |

**Changed (7)**

| | What | Why |
|---|---|---|
| 8 | The guard on tenancies | Today it refuses every undo, and it allows "Moved out" inside paid time |
| 9 | The guard on payments | Refuses a payment that arrives just after "Moved out", and old rent that is more than what is owed |
| 10 | Visits: a new reason "the tenant is staying" | For the kind answer after an undo |
| 11 | Applications: the same new reason | The same |
| 12 | What a guest reads through the private link | Shows that answer |
| 13 | What someone who applied reads | Shows that answer |
| 14 | Who sees the owner's phone number | Also a tenant who left, while undo is possible (question 3) |

**Closed (3)**

| | What | Why |
|---|---|---|
| 15 | The rule that lets owners change a tenancy directly | Only actions 5, 6 and 7 may do it |
| 16 | The right to write the move-out day, the reason and "still living here" directly | The same |
| 17 | The old action "Cancel this move-in" from step 8 | The app does not use it any more |

The app that is online now keeps working with all 17, because it uses none of the things I close. I will test that before I ask for your yes to change the real database.

## 6. Your phone test, with one command

You need **one** Supabase command: "Put sample data back". You run it once before the test, and once after it. I send you the new version, because question 1 changes it. You log in as Amina, Baraka and Joseph, with the passwords from the last time you ran the password command. If you don't have them any more, run that command once too.

| | Who | What you do | What you must see |
|---|---|---|---|
| 1 | Amina | Rent, Baraka, "Baraka moved out", 28 December, "Rent was not paid" | Baraka still owes 150,000, and Room 2 is empty |
| 2 | Baraka | Log in | "You moved out on 28 December 2026", and the reason |
| 3 | Amina | "Record old rent", 150,000 | Nothing owed |
| 4 | Amina | "Undo" | Baraka lives there again, and is paid until 31 December |
| 5 | Baraka | Load the page again | "Amina undid it" |
| 6 | Amina | Try "Baraka moved out" again | Only from 31 December, because the paid time is protected |
| 7 | Amina | The same for Rehema | "First answer Rehema's payment" |
| 8 | Joseph | Log in, tap "Still living here" | The question about Salma goes away |

I test the things you can't see on a phone: the end of the 7 days, 30 days later, 1 February, and two people at the same moment.

## 7. My questions

You can write "yes to all", or only the numbers you want different.

**1. May I change Salma in the sample data, so you can test "Has Salma moved out?" without changing the day?**
I suggest yes. Salma's contract would run from 29 December 2025 to 28 December 2026, so it ended yesterday, and Salma owes 300,000 since today. Joseph's figures change. Amina's stay the same. Without this, you need two more commands: one to change the day, and one to put it back.

**2. May the app keep its day as it is now, and move "the day comes only from the database" to part 4?**
I suggest yes. You decided it for part 3, but with question 1 you don't need it for this test. It touches almost every page, so part 3 is smaller and safer without it.

**3. May a tenant who left still see the owner's phone number while undo is possible?**
I suggest yes, only the number and not the map. Your rule today hides it at once. But if "Moved out" was a mistake, the tenant must be able to reach the owner.

**4. May the 7 days follow the day of the app?**
I suggest yes. Before, I told you real time. That was wrong: the page would say "until 5 January 2027", while the app stopped it on another day. In the demo the day stands still, so undo stays open there. For real users it is the same as real time.

**5. May the app ask "Has ... moved out?" only when both the contract and the paid time have ended?**
I suggest yes. Someone who paid for more months is staying, and "Moved out" would be refused anyway.

**6. May old rent never be more than what is still owed?**
I suggest yes. It stops typing mistakes, such as 1,500,000 instead of 150,000.

**7. Are the 8 pictures good, and may I build part 3 on the practice copy?**
I ask you again before I change the real database, and again before the merge.
