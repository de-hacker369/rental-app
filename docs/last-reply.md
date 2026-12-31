# Step 9, part 2: the real database is ready, and now your phone test

The real database is changed for part 2, exactly as in the list of 19. Nothing else changed. The wrong numbers on "Daudi is not coming" are fixed on the branch. Nothing is merged.

## 1. The real database, before and after

I counted first: all 6 active tenancies had a contract, signed by both. Then I made the change.

| | Before | After |
|---|---|---|
| Accounts | 15 | 15 |
| Log ins (email and password) | 15 | 15, all the same |
| Testers' log ins with the lock | 7 | 7 |
| Properties, yours too | 8 | 8, all the same |
| Tenancies | 12 (6 active, 6 moved out) | 12 (6 active, 6 moved out) |
| Contracts | 12 | 12, now each with the number 1 |
| Signatures | 24 | 24 |
| Tenancies with the day that both signed | not there yet | 12 of 12, each the right day |
| Payments | 44 | 44 |
| Costs | 34 | 34 |
| Visits and applications | 2 and 1 | 2 and 1 |
| Contracts that the database had to make | | 0 |

I did not only count. I compared every record with a **fingerprint**, a short code that changes when even one letter changes. All 23 codes are the same before and after: your own property, all accounts, all log ins and all other records.

The rules in the real database are now exactly the same as on the practice copy. The database file has its real number, 20261231210123.

## 2. The app that is online now

- 7 pages for guests open without errors.
- A made-up log in gets the normal "not right" message, and a stranger can't open a contract.
- I have no passwords, so I could not log in there. On the practice copy, the same version passed all its checks for the owner and the tenant with the new database.

## 3. The numbers on picture 17

Amina now sees 20 January and 480,000, from the newest contract. When these are different from the application, one line says so. On a computer, the box with the photo now says "Price now", because that is the price of the home for the next person.

![Phone](pictures/17-tenant-cancelled-phone.jpg)
![Computer](pictures/17-tenant-cancelled-computer.jpg)

**I found the same mistake in two other places, and fixed both:**

- **The list of older requests** said "Accepted, from" with the day of the application.
- **Daudi's page after cancelling:** if Amina changed the contract, did not sign the new one, and someone cancelled, Daudi saw the old contract as if that one was cancelled. Now it stands under "Older versions", with a line on it that says it was changed.

## 4. Your phone test

**The preview link:** https://rental-app-git-claude-gifted-johnson-g7rlin-noob-f6e0.vercel.app

I did these 12 steps myself on the practice copy, tap by tap, and they work.

**First, a password for Daudi.** Daudi never had one. Open [daudi-password.sql](https://github.com/de-hacker369/rental-app/blob/claude/gifted-johnson-g7rlin/supabase/daudi-password.sql), copy all of it, and run it in Supabase's SQL Editor. It shows Daudi's email and new password once. Do not send them to me. It changes no other log in.

**Two tabs:** Amina in a normal tab, Daudi in a private tab. Vercel asks for its own log in inside the private tab. Log in there with your Vercel account, and keep that tab open until the end.

Use only **Tegeta House**. Your numbers of homes can be different from the pictures.

| | Who | What you do | What you must see |
|---|---|---|---|
| 1 | Amina | Tap "Daudi wants to rent", then "Accept Daudi" | "Daudi has the home". In Homes: "1 waiting for a signature" |
| 2 | Daudi | Log in | "Amina signs the contract" comes first, and "You owe nothing until both of you signed" |
| 3 | Amina | Read and sign, then Sign | "Now it is Daudi's turn" |
| 4 | Daudi | Load the page again. Tap "Read and sign", but **do not sign yet** | The contract from 15 January, 500,000 |
| 5 | Amina | "Change the contract": start day 20 January 2027, rent 480,000. Do not sign yet | "Now you sign it again" |
| 6 | Daudi | On the page that is still open, tap Sign | "Not signed. Amina just changed the contract." and no Sign button |
| 7 | Amina | Read and sign the new one | "Now it is Daudi's turn" |
| 8 | Daudi | Open My rent, "Read and sign", then "Sign the new contract" | First what is different, then "Pay TZS 1,440,000" |
| 9 | Daudi | "Add a payment", with a made-up reference such as TEST12345 | "Your payment is on its way". On Contract there is no "Cancel the contract" now |
| 10 | Amina | On Homes, tap "Daudi paid 1,440,000", then "Not received", and choose a reason | "Payment not received" |
| 11 | Daudi | Contract, "Cancel the contract", type a reason, "Yes, cancel it" | "You cancelled, Daudi" |
| 12 | Amina | On Homes, tap "All requests", then "Show" under Answered, then Daudi | "Daudi is not coming", 20 January 2027 and TZS 480,000 |

**After the test:** run your saved "Put sample data back". It did not change. Daudi keeps the new password.

**Until the merge, please do not accept anyone in the online app.** It has no Sign button yet, so that person can pay only after the merge.

## 5. Test results

- All 26 parts of the browser checks pass, at all 8 widths, in light and dark. In the full run, one page load and two image warnings on the tenant's Contract page failed while the computer was busy. Both parts passed when I ran them again.
- New checks: the numbers after a change, a cancel while Amina is changing the contract, and the command for Daudi's password.
- GitHub's own tests are green, and the preview is built.
- Not tested: a real phone and WhatsApp itself.

## 6. All pages again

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

## 7. Two new lines in Swahili

They stand on top of a contract that no longer counts. Please let someone who speaks Swahili very well read them:

- "Mkataba umefutwa, 29 Desemba 2026": the contract was cancelled, with the date.
- "Mkataba huu umebadilishwa, hautumiki tena": this contract was changed and no longer counts.

## 8. My question

After your phone test: what did you see, and may I merge part 2 into main?
