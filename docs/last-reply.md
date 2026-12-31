# Step 8: visits and applications. The plan, my questions and the pictures

**Nothing is built yet.** Your app is the same as before. I wait for your yes.

To answer, write "yes to all", or only the numbers you want different, such as "2: also 12:00" or "6: no".

## The plan in short

1. **A guest asks to visit.** Grace chooses a day and time, and gives a name and phone number. No account is needed.
2. **Grace gets a private link.** This is a web address that only Grace has. It shows waiting, accepted or declined.
3. **The owner answers.** Only after a yes does Grace see the exact location and "Apply for this home".
4. **Grace applies** and makes an account. The rent on the application stays the same, also when the owner changes the price later.
5. **The owner accepts.** The home leaves the public list, the other people who applied are declined, and the new tenant sees My rent.
6. **Invites.** If the owner already knows the tenant, they send an invite link. It works once, for one home, for 7 days.

## My questions

### 1. How does someone who applies get an account?
**I suggest:** our own server makes the account, and only for a person with an accepted visit or a working invite. (The server is the part of the app that runs on Vercel, not on the phone.) Normal sign-up stays off.

**Why:** the confirmation emails from Supabase only reach you. If we turn sign-up on without those emails, anyone can make accounts, even with another person's email. I tried my way on the practice copy and it works.

**This changes one of your rules.** Today the secret key is only used to count log in tries. It would get two more jobs: making this account, and saving a visit request with its limits. The key stays on the server.

**Not perfect:** nobody checks the email address. With a typing mistake, "Forgot password?" will not work for that person. If an email already has an account, this form must also say "log in instead". Real email checks need our own web address, before real tenants.

### 2. Which days and times can a visitor choose?
**I suggest:** the same for every home. The next 5 days, or another day up to 30 days ahead, at 10:00, 14:00 or 16:00.

**Why:** the owner has nothing to set up, and can always decline. Owners can choose their own times in a later version.

### 3. What does the new tenant see before there is a contract?
**I suggest:** My rent, with the move-in day, the first payment and "coming soon" at the contract. They can already add a payment. The contract runs for 1 year.

**Why:** this page already works. When contracts are built, we can change the order to sign first, then pay.

### 4. Can the owner undo a wrong "Accept"?
**I suggest:** yes, now. "Cancel this move-in" works until the move-in day, if nothing was paid. It stays on record, and the tenant can see it.

**Why:** I found this problem while testing. Today the database does not let anyone end or delete a tenancy before it starts. One wrong tap would block the home until the move-in day.

### 5. Three rooms cost the same. Which one does the person get?
**I suggest:** the guest asks for "a room", and the owner chooses which one when accepting.

**Why:** the guest sees these rooms as one card. The other people who applied keep their chance until the last room is gone.

### 6. Does an accepted visitor see the owner's phone number?
**I suggest:** yes, with Call and WhatsApp, but only after the owner accepts.

**Why:** people get lost or come late. Your rules already allow it after a yes.

### 7. Who tells Grace that there is an answer?
**I suggest:** the owner, with a button "Tell Grace on WhatsApp". The message is already written, and the owner only sends it.

**Why:** it is free, and emails do not work yet. Automatic messages can come later.

### 8. Should the phone remember the private link?
**I suggest:** yes. The list of homes then shows "Your visit to Tegeta House", only on that phone.

**Why:** people lose links, and the app on the home screen has no address bar. **The risk:** another person who uses the same phone can see it too.

### 9. What about your own property?
**I suggest:** switch off "Show on the public list" for it before step 8 goes online. You do this yourself. I do not touch your property.

**Why:** strangers could ask to visit it, and every tester with Amina's log in would see their names and phone numbers. An accepted tenant can also never be deleted.

### 10. What happens to accounts that testers make?
**I suggest:** your "Put sample data back" command also removes accounts that were made by applying for a sample home. It never removes the 7 log ins you gave to testers.

**Why:** otherwise the list of accounts keeps growing. You will need to replace the saved query once more, and I will give you the link then.

## The pictures

They use our real buttons, colours and cards, with sample people. Tap a picture to make it bigger. Each page is shown on a phone first, then on a computer.

### For the visitor

**1. A home, with "Ask to visit"**<br>This page exists already. Only the card "Come and see it" is new.

<img src="pictures/01-home-phone.jpg" width="260" alt="A home, with Ask to visit, on a phone">

<img src="pictures/01-home-computer.jpg" alt="A home, with Ask to visit, on a computer">

**2. Ask to visit**<br>The next 5 days are buttons. "Another day" opens a calendar. In this picture "Another day" is chosen.

<img src="pictures/02-visit-phone.jpg" width="260" alt="Ask to visit, on a phone">

<img src="pictures/02-visit-computer.jpg" alt="Ask to visit, on a computer">

**3. Request sent**<br>This page is also the private link. Grace opens it again to see the answer.

<img src="pictures/03-waiting-phone.jpg" width="260" alt="Request sent, on a phone">

<img src="pictures/03-waiting-computer.jpg" alt="Request sent, on a computer">

**4. Visit accepted**<br>Now Grace sees the exact location, the owner's phone number and "Apply for this home".

<img src="pictures/04-accepted-phone.jpg" width="260" alt="Visit accepted, on a phone">

<img src="pictures/04-accepted-computer.jpg" alt="Visit accepted, on a computer">

**5. Visit declined**<br>Grace can choose another time. The link stays the same.

<img src="pictures/05-declined-phone.jpg" width="260" alt="Visit declined, on a phone">

<img src="pictures/05-declined-computer.jpg" alt="Visit declined, on a computer">

**6. The list of homes remembers the visit**<br>Only on the phone that sent the request. See question 8.

<img src="pictures/06-remember-phone.jpg" width="260" alt="The list of homes remembers the visit, on a phone">

<img src="pictures/06-remember-computer.jpg" alt="The list of homes remembers the visit, on a computer">

**7. Four short messages**<br>A home that is gone, a wrong link, a used invite and an invite that ended.

<img src="pictures/07-messages-phone.jpg" width="100%" alt="Four short messages, on a phone">

<img src="pictures/07-messages-computer.jpg" alt="Four short messages, on a computer">

### For the person who applies

**8. Apply**<br>For a visitor whose visit was accepted.

<img src="pictures/08-apply-phone.jpg" width="260" alt="Apply, on a phone">

<img src="pictures/08-apply-computer.jpg" alt="Apply, on a computer">

**9. Invited by the owner**<br>The same form, opened from an invite link. No visit is needed.

<img src="pictures/09-invite-phone.jpg" width="260" alt="Invited by the owner, on a phone">

<img src="pictures/09-invite-computer.jpg" alt="Invited by the owner, on a computer">

**10. Application sent**<br>This is what Daudi sees after logging in, until the owner answers.

<img src="pictures/10-applied-phone.jpg" width="260" alt="Application sent, on a phone">

<img src="pictures/10-applied-computer.jpg" alt="Application sent, on a computer">

**11. Declined**<br>Kind words and other homes.

<img src="pictures/11-notthistime-phone.jpg" width="260" alt="Declined, on a phone">

<img src="pictures/11-notthistime-computer.jpg" alt="Declined, on a computer">

**12. Accepted**<br>Daudi is now a tenant. This is the My rent page that you already have.

<img src="pictures/12-myrent-phone.jpg" width="260" alt="Accepted, on a phone">

<img src="pictures/12-myrent-computer.jpg" alt="Accepted, on a computer">

### For the owner

**13. Home page**<br>Each person who is waiting can now be opened, and there is a link to all requests.

<img src="pictures/13-dashboard-phone.jpg" width="260" alt="Home page, on a phone">

<img src="pictures/13-dashboard-computer.jpg" alt="Home page, on a computer">

**14. All requests**<br>New page. On a computer it is in the side menu.

<img src="pictures/14-requests-phone.jpg" width="260" alt="All requests, on a phone">

<img src="pictures/14-requests-computer.jpg" alt="All requests, on a computer">

**15. A visit request**

<img src="pictures/15-request-visit-phone.jpg" width="260" alt="A visit request, on a phone">

<img src="pictures/15-request-visit-computer.jpg" alt="A visit request, on a computer">

**16. Visit accepted**<br>WhatsApp opens with the message ready. The owner sends it.

<img src="pictures/16-request-visit-done-phone.jpg" width="260" alt="Visit accepted, on a phone">

<img src="pictures/16-request-visit-done-computer.jpg" alt="Visit accepted, on a computer">

**17. An application**

<img src="pictures/17-request-application-phone.jpg" width="260" alt="An application, on a phone">

<img src="pictures/17-request-application-computer.jpg" alt="An application, on a computer">

**18. "Are you sure?"**<br>It comes before accepting, because the rent and the start day cannot change afterwards.

<img src="pictures/18-request-application-sure-phone.jpg" width="260" alt="Are you sure?, on a phone">

<img src="pictures/18-request-application-sure-computer.jpg" alt="Are you sure?, on a computer">

**19. Application accepted**<br>With "Cancel this move-in". See question 4.

<img src="pictures/19-request-application-done-phone.jpg" width="260" alt="Application accepted, on a phone">

<img src="pictures/19-request-application-done-computer.jpg" alt="Application accepted, on a computer">

**20. An application for a room**<br>This one is for Joseph. See question 5.

<img src="pictures/20-request-room-phone.jpg" width="260" alt="An application for a room, on a phone">

<img src="pictures/20-request-room-computer.jpg" alt="An application for a room, on a computer">

**21. An empty home**<br>With the requests for this home and "Make an invite link".

<img src="pictures/21-empty-phone.jpg" width="260" alt="An empty home, on a phone">

<img src="pictures/21-empty-computer.jpg" alt="An empty home, on a computer">

**22. The invite link**<br>It is shown once.

<img src="pictures/22-empty-invite-phone.jpg" width="260" alt="The invite link, on a phone">

<img src="pictures/22-empty-invite-computer.jpg" alt="The invite link, on a computer">

### Dark theme

Six examples.

<img src="pictures/dark-waiting-phone.jpg" width="260" alt="waiting phone, dark">

<img src="pictures/dark-accepted-phone.jpg" width="260" alt="accepted phone, dark">

<img src="pictures/dark-requests-phone.jpg" width="260" alt="requests phone, dark">

<img src="pictures/dark-request-application-phone.jpg" width="260" alt="request application phone, dark">

<img src="pictures/dark-accepted-computer.jpg" alt="accepted computer, dark">

<img src="pictures/dark-requests-computer.jpg" alt="requests computer, dark">

## Small choices I made

Tell me if you want one of these different.

- We say "visit", not "viewing", because it is shorter.
- "I have an invite link" does not come back on the first page, because the link opens the right page by itself.
- The owner sees an invite link only once, because we keep only a scrambled copy. Making a new link stops the old one.
- Opening an invite does not use it up. Only sending the application does.
- The owner does not need to give a reason when declining.
- When the home is taken, the location and phone number disappear from the visitors' private links.
- Limits against spam: 1 waiting request per phone number for each home, 5 a day per phone number and 20 a day per internet connection.
- A person who already rents can ask to visit, but cannot apply for a second home yet.
- The forms say "This is a demo. Use a made-up name and phone number."
- In the demo, today stays 29 December 2026. The 7 days of an invite count in real days.

## Two ideas for later

- **Invite someone who already lives in the home**, with a move-in day in the past. Real owners will need this for the tenants they have today. No cost in money, but it needs its own rules for old rent. I recommend it before the first real owner, not now.
- **Automatic messages by email.** This needs our own web address, often about $10 to $15 a year. I recommend it before real tenants.

## After your yes

I build on a separate branch (a copy of the app's code that does not change your online app), in this order:

1. The database, first on the practice copy.
2. Asking to visit, and the private link.
3. The owner's answers.
4. Applying, invites and cancelling.
5. All tests, on 8 screen sizes, in light and dark, and with a second owner who must see nothing.

Then you look at it before it goes online.

## What I checked

- **On the practice copy only:** sign-up is really closed, the server can make an account, the same email is refused the second time, and an accepted home leaves the public list.
- **The pictures:** on a phone (390) and a computer (1440), nothing scrolls sideways and no title leaves one word alone.
- **Not checked yet:** the other 6 screen sizes, a real phone and iPhone Safari. These pages are drawings, so the normal tests come when I build.

## One thing to do now

Look at the pictures and answer the 10 questions. "Yes to all" is enough.
