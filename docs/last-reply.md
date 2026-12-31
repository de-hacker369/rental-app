# Step 9, part 2 is ready on the practice copy: sign first, then pay

It is built, tested and pushed to my branch. It is **not merged**, and your real database is **not changed**.

**You cannot test it on your phone yet.** The preview uses your real database, and the new pages need the new database first. So the order is the same as in step 8: your yes to the database, then your phone test, then your yes to the merge.

## 1. Your six points

1. **Waiting for a signature:** the home is not rented and not empty. It stays off the public list, and nobody else can be accepted for it.
2. **Amina changes the contract:** Daudi can't sign the old one from that moment, and sees "Amina is changing the contract" without a Sign button.
3. **"Not received":** it does not count as paid, so both can cancel again until and on the start day. The cancel pages say so.
4. **The new sentence** about Swahili and English is in.
5. **"I do not want this home"** works before Daudi signs, with a reason, also before Amina signed and also after the start day.
6. **Two people at the same moment:** exactly one wins, every time. See part 3.

## 2. The real pages

These are photos of the working app with sample data. Phone: light on the left, dark on the right. Computer: light above, dark below.

### The normal way

**1. Amina accepted Daudi**

The contract is ready. Amina signs first.

![Phone](pictures/01-accepted-phone.jpg)
![Computer](pictures/01-accepted-computer.jpg)

**2. Daudi waits for Amina**

Daudi sees whose turn it is, and that nothing is owed yet. The new words are here: "It is in Swahili. You can read it in English too."

![Phone](pictures/02-waits-phone.jpg)
![Computer](pictures/02-waits-computer.jpg)

**3. All your homes**

"5 of 8 rented, 2 empty, 1 waiting for a signature". Tegeta House is off the public list, and nobody else can be accepted for it.

![Phone](pictures/03-homes-phone.jpg)
![Computer](pictures/03-homes-computer.jpg)

**4. Amina reads and signs**

A box asks "Are you sure?" first.

![Phone](pictures/04-owner-signs-phone.jpg)
![Computer](pictures/04-owner-signs-computer.jpg)

**5. Amina signed, now Daudi**

Each button has its own rule under it: change until Daudi signs, cancel also after that.

![Phone](pictures/06-owner-signed-phone.jpg)
![Computer](pictures/06-owner-signed-computer.jpg)

**6. Daudi can read and sign**

![Phone](pictures/07-read-and-sign-phone.jpg)
![Computer](pictures/07-read-and-sign-computer.jpg)

**7. Daudi signs**

![Phone](pictures/09-tenant-signs-phone.jpg)
![Computer](pictures/09-tenant-signs-computer.jpg)

**8. Daudi can pay**

Only now. The database refuses a payment before this.

![Phone](pictures/12-pay-phone.jpg)
![Computer](pictures/12-pay-computer.jpg)

**9. What Amina sees after both signed**

![Phone](pictures/13-both-signed-phone.jpg)
![Computer](pictures/13-both-signed-computer.jpg)

### Amina changes the contract

**10. Change the contract**

Start day, rent and months. The old contract cannot be signed from that moment.

![Phone](pictures/08-change-phone.jpg)
![Computer](pictures/08-change-computer.jpg)

**11. "Amina is changing the contract"**

No Sign button. The red line shows only when Daudi tapped Sign at that same moment.

![Phone](pictures/10-changing-phone.jpg)
![Computer](pictures/10-changing-computer.jpg)

**12. Daudi sees what is different**

After Amina signed the new one.

![Phone](pictures/11-changed-phone.jpg)
![Computer](pictures/11-changed-computer.jpg)

### Cancelling

**13. "I do not want this home"**

Before Daudi signs, always with a reason. Also when Amina has not signed yet, and also after the start day.

![Phone](pictures/05-no-thanks-phone.jpg)
![Computer](pictures/05-no-thanks-computer.jpg)

**14. Daudi cancels a signed contract**

New words: "A payment marked 'Not received' does not count."

![Phone](pictures/14-tenant-cancels-phone.jpg)
![Computer](pictures/14-tenant-cancels-computer.jpg)

**15. Amina cancels a signed contract**

![Phone](pictures/15-owner-cancels-phone.jpg)
![Computer](pictures/15-owner-cancels-computer.jpg)

**16. Daudi after cancelling**

The contract stays readable, with "cancelled" on top.

![Phone](pictures/16-cancelled-phone.jpg)
![Computer](pictures/16-cancelled-computer.jpg)

**17. Amina sees that Daudi cancelled, and why**

![Phone](pictures/17-tenant-cancelled-phone.jpg)
![Computer](pictures/17-tenant-cancelled-computer.jpg)

### Not signed in time

**18. Amina: Daudi did not sign in time**

![Phone](pictures/18-late-phone.jpg)
![Computer](pictures/18-late-computer.jpg)

**19. Daudi: the start day has passed**

![Phone](pictures/19-tenant-late-phone.jpg)
![Computer](pictures/19-tenant-late-computer.jpg)

## 3. Test results

**Two people at the same moment.** I tried each pair in both orders, and also with both taps really together.

| | The first one wins, and the other reads |
|---|---|
| Daudi signs first, Amina changes | Amina: "Not changed. Daudi just signed this contract, so it stays as it is." |
| Amina changes first, Daudi signs | Daudi: "Not signed. Amina just changed the contract." |
| Daudi signs first, Amina cancels | Amina: "Not cancelled. Daudi just signed, so the contract counts now. You can still cancel it below." |
| Amina cancels first, Daudi signs | Daudi: "Not signed. This was just cancelled, and you owe nothing." |
| Daudi pays first, Amina cancels | Amina: "Not cancelled. Daudi just sent a payment. Answer it first." |
| Amina cancels first, Daudi pays | Daudi: "Not sent. This home was cancelled a moment ago, and you owe nothing. If you already paid, ask the owner to give it back." |

**Everything else**

- **All browser checks pass**, more than 19,000 in 26 parts, at all 8 widths, in light and dark. Some parts failed in the first full run. Most were old checks that did not know the new order. I corrected those and ran these parts again.
- **One real mistake was found and fixed:** on a phone, the help under "Print or save as PDF" made the contract page too wide.
- **350 smaller tests and all database tests** pass, also with the second owner.
- **The app that is online now** also works with the new database. I ran its own checks for the owner, tenant, contracts, payments, visits and guest pages: no failures.
- **"Put sample data back" works without a change.** I said earlier that you must replace your saved query once more. That is not needed. I also tried it with changed, half signed and signed contracts.
- **Not tested:** a real phone and WhatsApp itself. That is your phone test.

## 4. What will change in the real database

A **database change** is one file that the database runs all at once, or not at all: [the file](https://github.com/de-hacker369/rental-app/blob/claude/gifted-johnson-g7rlin/supabase/migrations/20261231210123_sign_first.sql). It is the list of 15 that you saw, with three small additions, marked "added".

**New**

| | What |
|---|---|
| 1 | Contracts get a version number, and one tenancy can have more than one contract |
| 2 | Tenancies get "signed by both on" |
| 3 | Tenancies get "cancelled by": the owner or the tenant |
| 4 | Added: tenancies get the number of the newest contract. So Daudi's page knows that Amina is changing it, without showing the unsigned text |
| 5 | The 9 rules in both languages. The database writes each contract itself, with the names of that day |
| 6 | The action "Sign" |
| 7 | The action "Change the contract" |
| 8 | The action "Cancel", for both sides, with a reason. Added: it stops when the other one signed a moment ago, so nobody cancels a signed contract by accident |
| 9 | Added: signatures and cancels show the day of the app (29 December 2026 in the demo), not the real day |

**Changed**

| | What |
|---|---|
| 10 | "Accept" also makes contract version 1 |
| 11 | The old "Cancel this move-in" stops after both have signed. It is only for the app that is online now |
| 12 | Rent, start day and months can change only until both have signed, and only together with a new contract |
| 13 | "Moved out" is refused while a contract is not signed by both |
| 14 | Payments and receipt photos are refused until both have signed |
| 15 | A contract is never edited, also not before signing |
| 16 | The tenant's list of applications also says who cancelled, and why |

**Closed**

| | What |
|---|---|
| 17 | Owners can't write or edit a contract directly any more |
| 18 | Nobody can add a signature directly |
| 19 | A tenant can read a contract only after the owner signed it |

**Your records:** each contract gets the number 1, and each tenancy that is signed by both gets the day of its second signature. If someone who is accepted has no contract yet, the database makes one to sign. When I last counted, all 6 active tenancies had one, so this should make none. I count again just before. No rent, payment, account, log in or photo changes.

**When you say yes, I do this:**

1. Count again that every active tenancy has a contract. If not, I stop and tell you.
2. Write down your own property, all accounts and all log ins, before and after, and compare. If anything else is different, I stop and tell you.
3. Check the app that is online now, and send you the preview link and the phone test.

**One thing to know:** between the database change and the merge, the online app has no Sign button. Someone you accept there in that time can pay only after the merge.

## 5. Two new lines in Swahili

They stand on top of a contract that no longer counts. Please let someone who speaks Swahili very well read them:

- "Mkataba umefutwa, 29 Desemba 2026": the contract was cancelled, with the date.
- "Mkataba huu umebadilishwa, hautumiki tena": this contract was changed and no longer counts.

## 6. My question

May I change the real database for part 2? I do not merge before your second yes, after your phone test.
