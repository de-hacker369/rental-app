# Step 9, part 3: moved out

Part 3 works on the practice copy (a separate test database with only fake people). It is not merged, and your real database is not changed.

## 1. Your four additions

1. **Undo after old rent:** Amina and Baraka both read: paid until 31 December 2026, owes TZS 300,000, and "paid TZS 150,000 of the TZS 450,000 for 1 December 2026 to 28 February 2027". It is step 4 of your phone test.
2. **The phone number:** a tenant who left sees it while undo is possible, and as long as rent is owed. Never the map.
3. **Old rent:** a part is fine. 0 is refused, and so is more than what is owed.
4. **Accepted visits:** after an undo, a visit you already accepted for that day or later also reads "The tenant is staying". You get a list of these people, with a ready WhatsApp message for each.

When another room in the same building is still free, their visit or application stays open.

## 2. The real pages

Fake people only. Phone: light left, dark right. Computer: light above, dark below.

**1. Baraka owes rent**

"Remind on WhatsApp" has a ready message. "Baraka moved out" is at the bottom.

![Phone](pictures/01-late-tenant-phone.jpg)
![Computer](pictures/01-late-tenant-computer.jpg)

**2. Joseph's first page asks about Salma**

Only after the contract and the paid time have both ended.

![Phone](pictures/02-question-phone.jpg)
![Computer](pictures/02-question-computer.jpg)

**3. The day and the reason**

The day is empty at first. What Baraka still owes changes with the day you choose.

![Phone](pictures/03-form-phone.jpg)
![Computer](pictures/03-form-computer.jpg)

**4. Are you sure?**

![Phone](pictures/04-are-you-sure-phone.jpg)
![Computer](pictures/04-are-you-sure-computer.jpg)

**5. A payment waits, so answer it first**

![Phone](pictures/05-first-answer-phone.jpg)
![Computer](pictures/05-first-answer-computer.jpg)

**6. Amina, after "Moved out"**

![Phone](pictures/06-owner-after-phone.jpg)
![Computer](pictures/06-owner-after-computer.jpg)

**7. Baraka, after "Moved out"**

With the button to ask Amina.

![Phone](pictures/07-tenant-after-phone.jpg)
![Computer](pictures/07-tenant-after-computer.jpg)

**8. Old rent, also in parts**

The page counts what is left.

![Phone](pictures/08-old-rent-phone.jpg)
![Computer](pictures/08-old-rent-computer.jpg)

**9. Baraka's old home: the number, never the map**

![Phone](pictures/09-tenant-home-phone.jpg)
![Computer](pictures/09-tenant-home-computer.jpg)

**10. Undo asks first, and says what is owed again**

![Phone](pictures/10-undo-phone.jpg)
![Computer](pictures/10-undo-computer.jpg)

**11. Amina after the undo: your point 1**

Paid until 31 December, and 300,000 of the 3 months still owed.

![Phone](pictures/11-owner-undone-phone.jpg)
![Computer](pictures/11-owner-undone-computer.jpg)

**12. Baraka after the undo: the same numbers**

![Phone](pictures/12-tenant-undone-phone.jpg)
![Computer](pictures/12-tenant-undone-computer.jpg)

**13. A guest whose visit was already accepted: your point 4**

The map and the number are gone too.

![Phone](pictures/13-guest-phone.jpg)
![Computer](pictures/13-guest-computer.jpg)

**14. The paid time is protected**

![Phone](pictures/14-paid-time-phone.jpg)
![Computer](pictures/14-paid-time-computer.jpg)

## 3. Test results

**Your three extra tests**

| Test | Result |
|---|---|
| Undo on day 7 | Works |
| Undo on day 8 | Refused: "The 7 days to undo this are over." The same when midnight passes while the page is open |
| A new tenant accepted at the same moment as an undo | One wins, in both orders and exactly together. The other gets a clear message |
| Old rent on two phones at once, the same payment | Saved once |
| Old rent on two phones at once, different amounts | One is saved. The other phone reads what was saved, and that its own was not |

**Everything else**

- All browser checks pass, with every page at the 8 widths in light and dark. 357 smaller tests, 629 database checks and the build pass too.
- "Paid until" and "still owed" are now also calculated in the database. A test compared them with lib/rent.ts in 400 made-up cases: always the same.
- On 1 February 2027 the first page says "4 tenants owe 2,400,000" and asks about Juma. "Still living here" makes it ask again after 30 days, not after 29.
- Another owner, another tenant and a stranger can't use or read any of this.
- "Put sample data back" works, also twice in a row, and leaves other homes alone.
- **The app that is online now** also works with the new database.

**Mistakes the tests found, now fixed**

- The page after "Moved out" crashed.
- The question about Salma came one day too late.
- Two phones could save the same part of old rent in cash twice.

**Not tested:** a real phone, and WhatsApp itself. That is your phone test.

## 4. Exactly what will change in the real database

There are 20 changes. The plan had 17. The extra ones are marked "added", with the reason. No existing rent, payment, contract, account, log in, photo or home changes. The new table starts empty.

**New (10)**

| | What | Why |
|---|---|---|
| 1 | A table "move outs": day, reason, when it was marked, when it was undone | Both sides can see that it was undone |
| 2 | A rule for who reads it: only that owner and that tenant | Nobody else sees it, and nobody writes in it directly |
| 3 | A guard on it: never deleted, and undone only once | It is a record |
| 4 | A calculation of what is paid, and until when | Protects paid time |
| 5 | **Added:** a calculation of what someone who left still owes | Your points 2 and 3 |
| 6 | **Added:** one check for "can this still be undone?" | The button and the page then always give the same answer |
| 7 | The action "Moved out" | Checks the day, the reason, the paid time and waiting payments, all or nothing |
| 8 | The action "Undo" | Checks the 7 days and that nobody new has the home, takes it off the public list, and gives the kind answers |
| 9 | The action "Still living here" | Saves the day, so the app asks again after 30 days |
| 10 | A question "what can someone see after moving out?" | The phone number, only while undo is possible or rent is owed. In the plan this was a change to an old rule. A separate question is safer, because the old rule stays closed |

**Changed (7)**

| | What | Why |
|---|---|---|
| 11 | The guard on tenancies | Allows a real undo, and protects paid time |
| 12 | The guard on payments | Refuses a payment sent after "Moved out", and old rent that is more than what is owed |
| 13 | **Added:** the guard on answers | An accepted visit can be closed, only when the tenant stays (your point 4) |
| 14 | Visits: a new reason "the tenant is staying" | For the kind answer |
| 15 | Applications: the same new reason | The same |
| 16 | What a guest reads through the private link | Shows that answer |
| 17 | What someone who applied reads | Shows that answer |

**Closed (3)**

| | What | Why |
|---|---|---|
| 18 | The rule that lets owners change a tenancy directly | Only actions 7, 8 and 9 may do it |
| 19 | The right to write the move-out day, the reason and "still living here" directly | The same |
| 20 | The old action "Cancel this move-in" from step 8 | The app does not use it any more |

Before and after, I compare your own property, all accounts, all log ins and every record, and stop if anything else is different.

## 5. "Put sample data back" changes this time

- Until you say yes: keep using your saved query. The new one does not work yet.
- After the change: the saved one stops with an error as soon as someone was marked "Moved out", and then puts nothing back. Replace it with the new one. I send you the link at that moment.

## 6. Your phone test, for after the database change

**The preview can't show part 3 yet**, because it uses the real database. Please wait until I send you the link.

You need one command, "Put sample data back", once before and once after. You log in as Amina, Baraka and Joseph.

| | Who | What you do | What you must see |
|---|---|---|---|
| 1 | Amina | Rent, Baraka, "Baraka moved out", 28 December, "Rent was not paid" | Baraka still owes 150,000, and Room 2 is empty |
| 2 | Baraka | Log in | "You moved out on 28 December 2026", the reason, and "Ask Amina on WhatsApp" |
| 3 | Amina | "Record old rent", first 100,000, then 50,000 | First "Owes TZS 50,000", then "Nothing owed" |
| 4 | Amina | "Undo", "Yes, undo it" | Baraka lives there again, is paid until 31 December, and **still owes 300,000 of the 3 months** |
| 5 | Baraka | Load the page again | "Amina undid it on the same day", and the same 300,000 |
| 6 | Amina | Tap "Baraka moved out" again | Only from 31 December, because the paid time is protected |
| 7 | Amina | The same for Rehema | "First answer Rehema's payment" |
| 8 | Joseph | Log in, tap "Still living here" | The question about Salma goes away |

## 7. My question

May I change your real Supabase database for part 3 of step 9, with these 20 changes? I merge only after your phone test and a second yes.
