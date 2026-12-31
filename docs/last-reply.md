# Part 1 is online, and the pictures for part 2

Part 1 is merged and works on the main address: https://rental-app-neon-eta.vercel.app

Part 2 is **not built**, and your real database is **not changed**. The pictures below are drawings.

## 1. Part 1

- **The new words:** the tenant's Contract page now says "Contract ends in 9 months". The others are "Contract ends in 33 days", "Contract ends today", "Contract starts on 15 January 2027" and "Contract has ended". I checked each one at all 8 widths, in light and dark.
- **The merge:** all browser checks passed first, and GitHub's own tests are green.
- **The main address:** 7 pages for guests open without errors. A stranger who opens a contract page goes to Log in. A made-up log in gets the normal "not right" message. I have no passwords, so please look at Contracts there once as Amina.
- **The old "Coming soon" file** is deleted.

## 2. The four pictures

On a phone: light on the left, dark on the right.

### Daudi waits for Amina to sign (new)

Daudi sees whose turn it is, and that nothing is owed yet.

![Phone](pictures/33-waits-for-amina-phone.jpg)
![Computer, light](pictures/33-waits-for-amina-computer-light.jpg)
![Computer, dark](pictures/33-waits-for-amina-computer-dark.jpg)

### Daudi cancels a signed contract (new)

The page says the last day first. After a tap on "Cancel the contract", the app asks "Are you sure?".

![Phone](pictures/34-tenant-cancels-phone.jpg)
![Computer, light](pictures/34-tenant-cancels-computer-light.jpg)
![Computer, dark](pictures/34-tenant-cancels-computer-dark.jpg)

### Picture 8 again: Amina signed

The wrong sentence is gone. Each button now has its own rule under it: change until Daudi signs, cancel also after that.

![Phone](pictures/08-owner-signed-phone.jpg)
![Computer, light](pictures/08-owner-signed-computer-light.jpg)
![Computer, dark](pictures/08-owner-signed-computer-dark.jpg)

### Picture 12 again: Daudi did not sign in time

The old picture still asked Daudi to sign. That is not possible any more after the start day, so the main button is now "Make a new contract". Tegeta House also does not count as rented here ("5 of 8 rented"), because unsigned means not counted anywhere.

![Phone](pictures/12-not-signed-in-time-phone.jpg)
![Computer, light](pictures/12-not-signed-in-time-computer-light.jpg)
![Computer, dark](pictures/12-not-signed-in-time-computer-dark.jpg)

## 3. One tenancy with several contract versions

A **tenancy** is the record that says "Daudi rents Tegeta House". A **contract** is the paper that belongs to it.

**I suggest: keep one tenancy, and make a new version of the contract for each change.** Version 1, version 2, and so on. Only the newest one can be signed. The old ones stay on record.

Why this is the simplest:

- **It is what really happens.** A new paper does not make a new tenant.
- **The home is never free by accident.** With a new tenancy for each change, the old one must be cancelled first. Then Tegeta House is free for a moment, and Daudi's page and Amina's lists show a cancelled move-in that nobody cancelled.
- **It is safer when two people tap at the same moment.** Daudi signs one exact version. If Amina made a new one a second before, the database refuses the old one.
- **Everything stays together:** the application, the contracts and later the payments.

**What it costs:** today a tenancy's rent, start day and months per payment can never change. That rule becomes: they can change only until both have signed, and only together with a new contract version. After both have signed, they never change, as today.

## 4. Every change in the real database

**New**

| | What | Why |
|---|---|---|
| 1 | A version number on each contract, and more than one contract for a tenancy | Changes before signing |
| 2 | "Signed by both on" on each tenancy | One clear answer to: does rent count, and can the tenant pay? |
| 3 | "Cancelled by" on each tenancy | The other side sees who cancelled. The reason already has a place |
| 4 | The 9 rules in both languages, kept in the database | The database writes the contract itself, so nobody can send another text |
| 5 | The action "Sign" | Checks the order (owner first), the newest version, and that the start day has not passed |
| 6 | The action "Change the contract" | Makes a new version. Only the owner, only until the tenant signs, with a start day from today on |
| 7 | The action "Cancel" for both sides, with a reason | Your rule 9: until and on the start day, nothing paid, no payment waiting. Before both have signed, the owner can also cancel after the start day |

**Changed**

| | What | Why |
|---|---|---|
| 8 | "Accept" also makes contract version 1 | Tenancy, contract, public list and the other applications: all or nothing |
| 9 | Today's "Cancel this move-in" stops working after both have signed | It has no reason. It stays only until the new app is online, and a later update removes it |
| 10 | The rule that protects a tenancy | See part 3. "Moved out" is also refused while it is not signed |
| 11 | The rule for payments | A tenant can pay only after both have signed |
| 12 | The rule that protects a contract | A contract is never edited, signed or not. A change is always a new version |

**Closed**

| | What | Why |
|---|---|---|
| 13 | Owners can no longer write or edit a contract directly | Your point 10. Only actions 6 and 8 can |
| 14 | Nobody can add a signature directly | Someone technical could skip the checks of action 5 |
| 15 | A tenant can read a contract only after the owner signed it | See question 4 |

**What happens to the records you have:** I looked at your real database, reading only and counting only. All 6 active and all 6 moved out tenancies have one contract, signed by both. Each contract gets the number 1, and each tenancy gets the day of the second signature. Nothing else changes: no rent, payment, account, log in or photo. I compare your own property and all accounts before and after, and stop if anything else is different.

**The app that is online now** keeps working with the new database. One thing to know: if an owner accepts someone after the database change and before the merge, that person cannot pay until the merge, because the old app has no "Sign" button.

**Your command "Put sample data back"** gets a new version too, so you replace your saved query once more.

I have not tried these changes yet. That is part of building part 2, on the practice copy. If the list changes while I build, I tell you before I ask for the real database.

## 5. Questions

1. **Are the four pictures good?**
2. **One tenancy with several versions?** I suggest yes, for the reasons in part 3.
3. **Can Daudi also say no before signing?** Your rule covers a signed contract. But one person gets one home. So if Daudi does not want Tegeta House any more, Daudi cannot apply for another home until Amina cancels. I suggest yes: the same cancel page, with a small link "I do not want this home". It costs almost nothing.
4. **Does Daudi read the contract only after Amina signed it?** I suggest yes. Then Daudi never reads a text that Amina is still changing.
5. **Does Amina always give a reason when cancelling, also before Daudi signed?** I suggest yes. It is one simple rule, and Daudi is never left without an answer.
6. **May I build part 2 on the practice copy?** I ask again before I change the real database. The preview uses the real database, so your phone test comes after that change, like in step 8.

You can write "yes to all", or only the numbers you want different.
