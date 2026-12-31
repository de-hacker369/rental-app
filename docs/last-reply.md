# Step 9: contracts and moving out. The plan, my questions and the pictures

**Nothing is built, and nothing is changed in your real database.** Your app is the same as before. I wait for your answers.

To answer, write "yes to all", or only the numbers you want different, such as "1: the tenant first" or "8: yes".

**Also done:** "Movement on the guest pages" is in [PLAN.md](../PLAN.md), after "Swahili and English" and before step 11, with your four effects and five rules. The animation rules in [CLAUDE.md](../CLAUDE.md) are updated. It is not built, and you see a preview first.

## The plan in four parts

You test each part on your phone before I start the next one. Parts 2, 3 and 4 each need a change in the real database. I ask for your yes each time, and I compare your own property and all accounts before and after.

| Part | What it does | What you can test |
|---|---|---|
| **1. Read contracts** | A list for the owner, the contract in Swahili, the tenant's own page, print or save as PDF. | Open Rehema's contract as Amina and as Rehema. Print it from your phone. |
| **2. Sign first, then pay** | Accepting makes the contract. The owner signs, the tenant signs, and then the tenant can pay. Change, cancel and remind. | Accept someone, sign on both sides, and see that paying only opens after that. |
| **3. Moved out** | The day, the reason, undo for 7 days, old rent, "Has Juma moved out?" and "Remind on WhatsApp" for late rent. | Mark Baraka as moved out, look as Baraka, then undo it. |
| **4. Staying or leaving** | "I want to leave", "Are you staying or leaving?" and "Find a new tenant now". | Leave as Asha, then look for a new tenant as Amina. |

Part 1 comes first because the contracts of the sample tenants already exist. So you can check the words and the printing before anyone signs anything new.

## Your five questions

### What if someone never signs?
Nothing closes by itself. The contract stays under "Waiting for a signature". The owner can send a reminder on WhatsApp, or tap "Cancel this move-in". Then the home is free again.

**I found a problem here.** With today's rules, the rent starts on the move-in day, also when nobody signed. Daudi would then "owe" 1,500,000 for a home they never took, and the owner could not cancel any more. See question 4 for the fix, and picture 12.

### What if the terms must change after the first signature?
As long as the tenant has not signed, the owner taps "Change the contract". This makes a new contract, and both sign the new one. The old one stays on record, and both can read it. The tenant sees exactly what is different. See pictures 13 and 14, and question 5.

### Can the owner still cancel after one or both have signed?
- **After one signature:** yes.
- **After both signatures:** yes, until and on the move-in day, if nothing was paid and no payment is waiting. The owner must then write a reason, and the tenant sees it.
- **After a payment:** no. Then only "Moved out" ends it.

See pictures 15 and 16, and question 6.

### What happens to tenants who already pay without this new order?
Nothing stops for them. "Sign first, then pay" is only for people who are accepted after part 2 is online. The sample tenants already have a contract signed by both. Someone accepted between step 8 and part 2 has no contract yet. That person can keep paying, and the owner gets a button "Make the contract". On the real project there was one like that when I last counted, from your own test. See picture 17 and question 7.

### How does "Put sample data back" change?
- It also puts back the contracts, signatures, answers about leaving and "Moved out" of the sample homes. The sample contracts get the full Swahili text.
- It still never touches your own property. The result will also show how many contracts are on homes that are not sample homes. It only counts them.
- You replace your saved query after each part. I send you the link each time. I will also test that an old saved query stops safely and changes nothing.

## My questions

### 1. Who signs first?
**I suggest:** the owner, right after "Accept".

**Why:** then the tenant can read, sign and pay in one go. If the tenant signs first, they must wait for the owner before they can pay. It also means the tenant never signs something that the owner still wants to change.

### 2. What counts as a signature?
**I suggest:** the person is logged in, taps "Sign" and says yes to "Are you sure?". The app keeps the name, the day, the time and the exact text that was signed. Nobody can change it after that.

**Why:** it is simple on a phone, and drawing a name with a finger proves nothing more. **Not perfect:** someone who has your phone or your log in can sign for you. The lawyer must say if this is enough in Tanzania.

### 3. Are these words right for the contract?
**I suggest:** eight short rules. They are the rules you already decided, plus rule 6.

| | Swahili, in the contract | In English |
|---|---|---|
| 1 | Kodi hulipwa mapema, kwa miezi 3 kila mara. | Rent is paid in advance, 3 months each time. |
| 2 | Muda uliolipiwa unalindwa. Mwenye nyumba hawezi kumtoa mpangaji kabla muda huo haujaisha. | Paid time is protected. The owner cannot make the tenant leave before it ends. |
| 3 | Mpangaji anaweza kuondoka mapema. Kodi iliyolipwa hairudishwi. | The tenant can leave early. Paid rent is not refunded. |
| 4 | Muda uliolipiwa ukiisha bila malipo mapya, kodi imechelewa kuanzia siku ya kwanza. | When the paid time ends without a new payment, rent is late from the first day. |
| 5 | Kodi ikichelewa, mwenye nyumba hutoa notisi ya maandishi ya siku 30. | If rent is late, the owner gives 30 days' written notice. |
| 6 | Mwenye nyumba hawezi kumfungia mpangaji nje wala kuondoa vitu vyake. | The owner cannot lock the tenant out or remove their things. |
| 7 | Mkataba ukiisha na mpangaji akiendelea kuishi hapo, masharti haya yanaendelea. | If the contract ends and the tenant still lives there, these rules continue. |
| 8 | Mabadiliko yoyote yanahitaji mkataba mpya uliosainiwa na pande zote mbili. | Any change needs a new contract, signed by both. |

**Why:** short rules are easy to read before signing. The app shows the English next to it, but only the Swahili counts. **Please let someone who speaks Swahili very well read them.** I leave out the TIN (tax number) that is in Figma, because the app does not ask for one. The contract says "Mfano wa mkataba, haujakaguliwa kisheria" (a sample, not checked by a lawyer) until a lawyer has checked it.

### 4. When does rent start counting for someone who has not signed?
**I suggest:** only after both have signed. From then it counts from the start day in the contract. Until both have signed, the owner can cancel, also after the move-in day.

**Why:** nobody should owe rent for a contract they never agreed to, and a home should never be stuck.

### 5. What can the owner change, and until when?
**I suggest:** the start day, the rent and how often it is paid. Only until the tenant signs. After both have signed, nothing changes any more.

**Why:** a signed contract must stay as it is, that is your own rule. If something is still wrong after both signed and nothing was paid, the owner cancels and sends an invite link.

### 6. May the owner cancel after both have signed?
**I suggest:** yes, but only until the move-in day, only if nothing was paid, and always with a reason.

**Why:** sometimes a person signs and never comes. Without this, the home stays blocked. **The risk:** a contract signed by both may be binding by law. So the page says "Talk to Daudi first", and the lawyer must check this rule.

### 7. Must tenants without a contract get one?
**I suggest:** the owner decides, with the button "Make the contract". Paying stays open, also when nobody has signed.

**Why:** it would be unfair to stop someone who already lives there and pays.

### 8. Can the owner accept a new tenant while the old one still lives there?
**I suggest:** no. The home can be on the public list with "Free from 1 March 2027". Guests can ask to visit and apply. The owner can accept someone after tapping "Moved out".

**Why:** if Asha stays longer than planned, two people would have the same home. **The price of this:** the new person waits a little longer for the answer.

### 9. How early must a tenant say that they are leaving?
**I suggest:** no fixed time. They choose any day from today, and they can change their mind until the owner taps "Moved out".

**Why:** rent that is already paid is not refunded, so the owner loses nothing. If the last day is after the paid time, the tenant still owes the months until then. The lawyer can tell you if a fixed notice time is needed.

### 10. How does the PDF work?
**I suggest:** the button opens the print screen of the phone itself. There you print, or save as PDF.

**Why:** it is free and needs no extra package. **Not sure yet:** I cannot test this on a real iPhone or Android phone. That is why it is in part 1. If it does not work on your phone, I show you another way first.

### 11. How can you test days that are still far away?
The app thinks it is 29 December 2026. But "Has Juma moved out?" comes on 1 February 2027, and "Are you staying or leaving?" comes one month before the paid time ends.

**I suggest:** in part 3, the app reads its day from one place, the database. Then you change the day with one ready command from your phone, and put it back after your test.

**Why:** today the day is kept in two places, and one of them is in Vercel. This is free. It also makes "Before real users" easier, because there is only one day to empty. While you test, every tester sees the other day too, so do it when nobody else is testing.

## Smaller things I will do, unless you say no

- "Moved out" has four reasons to choose from. With "Another reason" the owner writes it. The tenant always sees the day and the reason.
- The 7 days for "Undo" count in real time, because the day of the demo does not move.
- An undo takes the home off the public list again. Both sides keep seeing that it was undone, and when.
- "Moved out" is only a record that someone has left. The page says so. It never gives the right to put someone out.
- Before a visit to a home where someone still lives, the app reminds the owner to ask that tenant first.
- The owner can open the payments of someone who left, and record old rent for them.

## For the lawyer

I tried to read the two law texts myself, the Electronic Transactions Act 2015 and Government Notice 427 of 2024. Those websites are closed for me, so I could not check them. Please ask the lawyer:

- Is tapping "Sign" in an app enough for a rental contract?
- Must our contract look like the form in Government Notice 427 of 2024?
- Who pays the stamp duty (a tax on contracts), and when? [An article in The Citizen](https://www.thecitizen.co.tz/tanzania/magazines/is-your-rental-agreement-stamped--2604110) speaks of 1% of the yearly rent, and says the tenant pays if the contract does not say who does. I have not checked this in the law. The contract could say who pays.

## The pictures

These are drawings, made with our real buttons, colours and cards, and with sample people. The contract stays white in the dark theme, as you decided. I checked them at one phone size and one computer size. All 8 sizes come when I build.

Each phone picture shows light on the left and dark on the right. The dark computer picture opens with a tap, to save your mobile data. Tap a picture to make it bigger.

### Part 1: read contracts

**1. Your contracts (owner)**<br>Contracts that wait for a signature come first, then the one that ends soon.

<img src="pictures/01-list-phone.jpg" width="520" alt="Your contracts (owner), on a phone, light and dark">

<img src="pictures/01-list-computer-light.jpg" alt="Your contracts (owner), on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/01-list-computer-dark.jpg" alt="Your contracts (owner), on a computer, dark">

</details>

**2. The contract**<br>The owner and the tenant see the same copy. On a phone, the English opens with a tap.

<img src="pictures/02-contract-phone.jpg" width="520" alt="The contract, on a phone, light and dark">

<img src="pictures/02-contract-computer-light.jpg" alt="The contract, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/02-contract-computer-dark.jpg" alt="The contract, on a computer, dark">

</details>

**3. My contract (tenant)**<br>"I want to leave" comes in part 4.

<img src="pictures/03-my-contract-phone.jpg" width="520" alt="My contract (tenant), on a phone, light and dark">

<img src="pictures/03-my-contract-computer-light.jpg" alt="My contract (tenant), on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/03-my-contract-computer-dark.jpg" alt="My contract (tenant), on a computer, dark">

</details>

**4. On paper, or as a PDF**<br>This is the same in both themes.

<img src="pictures/04-print.jpg" width="420" alt="The contract on paper">

### Part 2: sign first, then pay

**5. The owner accepted Daudi**<br>This page exists already. The steps are new.

<img src="pictures/05-accepted-phone.jpg" width="520" alt="The owner accepted Daudi, on a phone, light and dark">

<img src="pictures/05-accepted-computer-light.jpg" alt="The owner accepted Daudi, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/05-accepted-computer-dark.jpg" alt="The owner accepted Daudi, on a computer, dark">

</details>

**6. The owner reads and signs**<br>The app fills in the names, days and rent. Nobody types them.

<img src="pictures/06-owner-signs-phone.jpg" width="520" alt="The owner reads and signs, on a phone, light and dark">

<img src="pictures/06-owner-signs-computer-light.jpg" alt="The owner reads and signs, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/06-owner-signs-computer-dark.jpg" alt="The owner reads and signs, on a computer, dark">

</details>

**7. "Are you sure?"**<br>The tenant gets the same box.

<img src="pictures/07-owner-signs-sure-phone.jpg" width="520" alt="Are you sure?, on a phone, light and dark">

<img src="pictures/07-owner-signs-sure-computer-light.jpg" alt="Are you sure?, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/07-owner-signs-sure-computer-dark.jpg" alt="Are you sure?, on a computer, dark">

</details>

**8. The owner has signed**<br>The message for Daudi is ready to send.

<img src="pictures/08-owner-signed-phone.jpg" width="520" alt="The owner has signed, on a phone, light and dark">

<img src="pictures/08-owner-signed-computer-light.jpg" alt="The owner has signed, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/08-owner-signed-computer-dark.jpg" alt="The owner has signed, on a computer, dark">

</details>

**9. My rent, before signing (tenant)**<br>Paying is not open yet. The database refuses it too.

<img src="pictures/09-sign-first-phone.jpg" width="520" alt="My rent, before signing (tenant), on a phone, light and dark">

<img src="pictures/09-sign-first-computer-light.jpg" alt="My rent, before signing (tenant), on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/09-sign-first-computer-dark.jpg" alt="My rent, before signing (tenant), on a computer, dark">

</details>

**10. The tenant reads and signs**

<img src="pictures/10-tenant-signs-phone.jpg" width="520" alt="The tenant reads and signs, on a phone, light and dark">

<img src="pictures/10-tenant-signs-computer-light.jpg" alt="The tenant reads and signs, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/10-tenant-signs-computer-dark.jpg" alt="The tenant reads and signs, on a computer, dark">

</details>

**11. Now the tenant can pay**

<img src="pictures/11-then-pay-phone.jpg" width="520" alt="Now the tenant can pay, on a phone, light and dark">

<img src="pictures/11-then-pay-computer-light.jpg" alt="Now the tenant can pay, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/11-then-pay-computer-dark.jpg" alt="Now the tenant can pay, on a computer, dark">

</details>

**12. Daudi never signed**<br>The same page after the move-in day. See question 4.

<img src="pictures/12-not-signed-phone.jpg" width="520" alt="Daudi never signed, on a phone, light and dark">

<img src="pictures/12-not-signed-computer-light.jpg" alt="Daudi never signed, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/12-not-signed-computer-dark.jpg" alt="Daudi never signed, on a computer, dark">

</details>

**13. Change the contract**<br>Only until Daudi signs. See question 5.

<img src="pictures/13-change-phone.jpg" width="520" alt="Change the contract, on a phone, light and dark">

<img src="pictures/13-change-computer-light.jpg" alt="Change the contract, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/13-change-computer-dark.jpg" alt="Change the contract, on a computer, dark">

</details>

**14. What Daudi sees after a change**<br>The old days are crossed out, and the new ones are under them.

<img src="pictures/14-changed-phone.jpg" width="520" alt="What Daudi sees after a change, on a phone, light and dark">

<img src="pictures/14-changed-computer-light.jpg" alt="What Daudi sees after a change, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/14-changed-computer-dark.jpg" alt="What Daudi sees after a change, on a computer, dark">

</details>

**15. Cancel after both signed**<br>With a reason. See question 6.

<img src="pictures/15-cancel-phone.jpg" width="520" alt="Cancel after both signed, on a phone, light and dark">

<img src="pictures/15-cancel-computer-light.jpg" alt="Cancel after both signed, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/15-cancel-computer-dark.jpg" alt="Cancel after both signed, on a computer, dark">

</details>

**16. What Daudi sees after that**<br>The stamp says "Contract cancelled".

<img src="pictures/16-cancelled-phone.jpg" width="520" alt="What Daudi sees after that, on a phone, light and dark">

<img src="pictures/16-cancelled-computer-light.jpg" alt="What Daudi sees after that, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/16-cancelled-computer-dark.jpg" alt="What Daudi sees after that, on a computer, dark">

</details>

**17. A tenant without a contract**<br>See question 7.

<img src="pictures/17-no-contract-phone.jpg" width="520" alt="A tenant without a contract, on a phone, light and dark">

<img src="pictures/17-no-contract-computer-light.jpg" alt="A tenant without a contract, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/17-no-contract-computer-dark.jpg" alt="A tenant without a contract, on a computer, dark">

</details>

### Part 3: moved out

**18. A tenant who is late**<br>"Remind on WhatsApp" and "Baraka moved out" are new.

<img src="pictures/18-late-phone.jpg" width="520" alt="A tenant who is late, on a phone, light and dark">

<img src="pictures/18-late-computer-light.jpg" alt="A tenant who is late, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/18-late-computer-dark.jpg" alt="A tenant who is late, on a computer, dark">

</details>

**19. Moved out: the day and the reason**<br>The owner sees what is still owed before saving.

<img src="pictures/19-moved-out-phone.jpg" width="520" alt="Moved out: the day and the reason, on a phone, light and dark">

<img src="pictures/19-moved-out-computer-light.jpg" alt="Moved out: the day and the reason, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/19-moved-out-computer-dark.jpg" alt="Moved out: the day and the reason, on a computer, dark">

</details>

**20. "Are you sure?"**

<img src="pictures/20-moved-out-sure-phone.jpg" width="520" alt="Are you sure?, on a phone, light and dark">

<img src="pictures/20-moved-out-sure-computer-light.jpg" alt="Are you sure?, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/20-moved-out-sure-computer-dark.jpg" alt="Are you sure?, on a computer, dark">

</details>

**21. After saving**<br>Undo, the public list and old rent are together on one page.

<img src="pictures/21-undo-phone.jpg" width="520" alt="After saving, on a phone, light and dark">

<img src="pictures/21-undo-computer-light.jpg" alt="After saving, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/21-undo-computer-dark.jpg" alt="After saving, on a computer, dark">

</details>

**22. When the paid time has not ended**<br>The owner cannot mark "Moved out" yet. This is your rule 2.

<img src="pictures/22-paid-time-phone.jpg" width="520" alt="When the paid time has not ended, on a phone, light and dark">

<img src="pictures/22-paid-time-computer-light.jpg" alt="When the paid time has not ended, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/22-paid-time-computer-dark.jpg" alt="When the paid time has not ended, on a computer, dark">

</details>

**23. Record old rent**<br>For someone who left and pays later.

<img src="pictures/23-old-rent-phone.jpg" width="520" alt="Record old rent, on a phone, light and dark">

<img src="pictures/23-old-rent-computer-light.jpg" alt="Record old rent, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/23-old-rent-computer-dark.jpg" alt="Record old rent, on a computer, dark">

</details>

**24. What Baraka sees after moving out**

<img src="pictures/24-tenant-moved-out-phone.jpg" width="520" alt="What Baraka sees after moving out, on a phone, light and dark">

<img src="pictures/24-tenant-moved-out-computer-light.jpg" alt="What Baraka sees after moving out, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/24-tenant-moved-out-computer-dark.jpg" alt="What Baraka sees after moving out, on a computer, dark">

</details>

**25. What Baraka sees after an undo**<br>The owner sees the same line.

<img src="pictures/25-undone-phone.jpg" width="520" alt="What Baraka sees after an undo, on a phone, light and dark">

<img src="pictures/25-undone-computer-light.jpg" alt="What Baraka sees after an undo, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/25-undone-computer-dark.jpg" alt="What Baraka sees after an undo, on a computer, dark">

</details>

**26. "Has Juma moved out?"**<br>On the owner's first page, the day after the contract ended. The other cards stay under it.

<img src="pictures/26-question-phone.jpg" width="520" alt="Has Juma moved out?, on a phone, light and dark">

<img src="pictures/26-question-computer-light.jpg" alt="Has Juma moved out?, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/26-question-computer-dark.jpg" alt="Has Juma moved out?, on a computer, dark">

</details>

### Part 4: staying or leaving

**27. "Are you staying or leaving?" (tenant)**<br>One month before the paid time ends, once.

<img src="pictures/27-staying-phone.jpg" width="520" alt="Are you staying or leaving? (tenant), on a phone, light and dark">

<img src="pictures/27-staying-computer-light.jpg" alt="Are you staying or leaving? (tenant), on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/27-staying-computer-dark.jpg" alt="Are you staying or leaving? (tenant), on a computer, dark">

</details>

**28. "I want to leave"**<br>Asha sees what is not refunded before saying yes.

<img src="pictures/28-leave-phone.jpg" width="520" alt="I want to leave, on a phone, light and dark">

<img src="pictures/28-leave-computer-light.jpg" alt="I want to leave, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/28-leave-computer-dark.jpg" alt="I want to leave, on a computer, dark">

</details>

**29. After Asha's answer**<br>Asha can change the day, or stay.

<img src="pictures/29-leaving-phone.jpg" width="520" alt="After Asha's answer, on a phone, light and dark">

<img src="pictures/29-leaving-computer-light.jpg" alt="After Asha's answer, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/29-leaving-computer-dark.jpg" alt="After Asha's answer, on a computer, dark">

</details>

**30. What the owner sees**

<img src="pictures/30-find-new-phone.jpg" width="520" alt="What the owner sees, on a phone, light and dark">

<img src="pictures/30-find-new-computer-light.jpg" alt="What the owner sees, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/30-find-new-computer-dark.jpg" alt="What the owner sees, on a computer, dark">

</details>

**31. After "Find a new tenant now"**<br>See question 8.

<img src="pictures/31-listed-phone.jpg" width="520" alt="After Find a new tenant now, on a phone, light and dark">

<img src="pictures/31-listed-computer-light.jpg" alt="After Find a new tenant now, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/31-listed-computer-dark.jpg" alt="After Find a new tenant now, on a computer, dark">

</details>

**32. No answer yet**

<img src="pictures/32-no-answer-phone.jpg" width="520" alt="No answer yet, on a phone, light and dark">

<img src="pictures/32-no-answer-computer-light.jpg" alt="No answer yet, on a computer, light">

<details><summary>The same on a computer, dark</summary>

<img src="pictures/32-no-answer-computer-dark.jpg" alt="No answer yet, on a computer, dark">

</details>
