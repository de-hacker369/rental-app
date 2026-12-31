# Step 8 is built: visits, applications and invites

All of your 10 answers and 10 fixes are in the app, on my branch. **Nothing is merged. Your real database and your own property are not changed.**

## I need one yes from you
The new pages need new tables and rules in the real database. Until then, the preview shows the old pages normally, but asking to visit, private links, invites, applying and "All requests" do not work there yet.

**May I change the real database for step 8?** It only adds things and closes two old doors that nobody uses. I checked on the practice copy that the app that is online now keeps working with the new database. Before and after, I compare your own property and all log ins, to show that nothing there changed.

## What the app can do now
**Guests**
- Ask to visit a home: a day, a time, a name and a phone number. No account.
- Get a private link that shows waiting, accepted or declined. After a yes it shows the map and the owner's phone number, until 30 days after the visit.
- The phone remembers the visit on the list of homes, with "Remove from this phone".
- Apply after an accepted visit, or with an invite. This makes the account.

**Someone who applied**
- Sees the application, and the rent stays the same for them.
- Has no "My home" and "Contract" in the menu until they have a home.
- After a no, reads "went to someone else" only when that is true.

**The owner**
- A page "Who wants your homes" with everything that waits, the next visits and the older answers.
- Accept or decline, choose the room, and a ready WhatsApp message after each answer.
- "Cancel this move-in" until the move-in day. A payment that waits blocks it. After the cancel the home is free again.
- "Make an invite link" on an empty home. It works once, for 7 days.

## What I tested
- Everything on the practice copy only, never on your real project.
- **Two taps and two phones:** accepting, declining, cancelling, inviting and applying at the same moment. There is never a second tenant, account or application.
- **A stop halfway:** I broke the sending after the account was made, and lost the server's answer on purpose. Trying again works, with one account and one application.
- **Dates:** with other days, also after the move-in day and 30 days after a visit.
- **Second owner:** Joseph cannot see or open Amina's requests.
- **Put sample data back:** it removes only accounts made by applying for a sample home, and cancels everything if another account or home changes. It also shows the three new numbers.
- Every new page at 8 screen sizes, in light and dark. All old tests pass too.
- **Not tested:** a real iPhone or Android phone, and WhatsApp itself. That is your phone test below.

## Pictures of the real pages
These are pictures of the app itself, with sample data.

| | Phone | Computer |
|---|---|---|
| Ask to visit | [open](pictures/02-ask-phone.jpg) | [open](pictures/02-ask-computer.jpg) |
| Private link: waiting | [open](pictures/04-waiting-phone.jpg) | [open](pictures/04-waiting-computer.jpg) |
| Private link: accepted | [open](pictures/05-accepted-phone.jpg) | [open](pictures/05-accepted-computer.jpg) |
| Private link: declined | [open](pictures/06-declined-phone.jpg) | [open](pictures/06-declined-computer.jpg) |
| The phone remembers the visit | [open](pictures/07-remembered-phone.jpg) | [open](pictures/07-remembered-computer.jpg) |
| Apply | [open](pictures/08-apply-phone.jpg) | [open](pictures/08-apply-computer.jpg) |
| Invite | [open](pictures/09-invite-phone.jpg) | [open](pictures/09-invite-computer.jpg) |
| Invite that was already used | [open](pictures/10-used-phone.jpg) | [open](pictures/10-used-computer.jpg) |
| Application sent | [open](pictures/11-applied-phone.jpg) | [open](pictures/11-applied-computer.jpg) |
| It went to someone else | [open](pictures/12-someone-phone.jpg) | [open](pictures/12-someone-computer.jpg) |
| The owner only said no | [open](pictures/13-no-phone.jpg) | [open](pictures/13-no-computer.jpg) |
| The move-in was cancelled | [open](pictures/14-cancelled-phone.jpg) | [open](pictures/14-cancelled-computer.jpg) |
| The new tenant | [open](pictures/15-first-phone.jpg) | [open](pictures/15-first-computer.jpg) |
| Owner: first page | [open](pictures/16-dashboard-phone.jpg) | [open](pictures/16-dashboard-computer.jpg) |
| Owner: all requests | [open](pictures/17-requests-phone.jpg) | [open](pictures/17-requests-computer.jpg) |
| Owner: a visit | [open](pictures/18-request-visit-phone.jpg) | [open](pictures/18-request-visit-computer.jpg) |
| Owner: visit accepted, with the message | [open](pictures/19-request-visit-done-phone.jpg) | [open](pictures/19-request-visit-done-computer.jpg) |
| Owner: an application | [open](pictures/20-request-application-phone.jpg) | [open](pictures/20-request-application-computer.jpg) |
| Owner: "Are you sure?" | [open](pictures/21-request-application-sure-phone.jpg) | [open](pictures/21-request-application-sure-computer.jpg) |
| Owner: the price changed | [open](pictures/22-request-price-phone.jpg) | [open](pictures/22-request-price-computer.jpg) |
| Owner: accepted, and "Cancel this move-in" | [open](pictures/23-request-application-done-phone.jpg) | [open](pictures/23-request-application-done-computer.jpg) |
| Owner: choose the room | [open](pictures/24-request-room-phone.jpg) | [open](pictures/24-request-room-computer.jpg) |
| Owner: declined, with the message | [open](pictures/25-request-no-phone.jpg) | [open](pictures/25-request-no-computer.jpg) |
| Owner: cancelled | [open](pictures/26-request-cancelled-phone.jpg) | [open](pictures/26-request-cancelled-computer.jpg) |
| Owner: make an invite | [open](pictures/27-empty-phone.jpg) | [open](pictures/27-empty-computer.jpg) |
| Owner: the invite is ready | [open](pictures/28-empty-invite-phone.jpg) | [open](pictures/28-empty-invite-computer.jpg) |

In dark: [private link](pictures/dark-accepted-phone.jpg), [all requests](pictures/dark-requests-phone.jpg), [an application](pictures/dark-request-application-phone.jpg), [on a computer](pictures/dark-requests-computer.jpg).

## Small differences from the drawings
- The tick on Apply now says "The owner can see my name and phone number, but never my password." The old words were not completely true.
- After a cancel, the title is "Not this time" for the tenant and "Omari is not coming" for the owner. The longer title broke badly on a phone.

## Your phone test, after the yes and the database change
Do this on the preview link. I will send it again when the database is ready. Use only made-up names, numbers and emails. Be the guest in a private tab, and the owner in a normal tab.

1. **Ask.** Guest: open Tegeta House, tap "Ask to visit", send it. You see "Request sent". Copy the private link.
2. **Accept.** Owner (Amina): tap the request under "Waiting for you", then "Accept the visit". Tap "Tell ... on WhatsApp": WhatsApp opens with the message. You do not have to send it.
3. **See the place.** Guest: open the private link again. You see the map, Call and WhatsApp.
4. **Apply.** Guest: tap "Apply for this home" and send it. You see "Application sent", and no "My home" in the menu.
5. **Accept the application.** Owner: accept it. The home is gone from the public list.
6. **Cancel.** Owner: tap "Cancel this move-in". The guest reads that it was cancelled, and the home is on the public list again.
7. **Decline.** Ask for a second visit and decline it. The guest can choose another time with the same link.
8. **Invite.** Owner: open Kijitonyama Apartment, make an invite link and open it in the private tab after logging out there.
9. **Remember.** Guest: open Homes. Your visit is on top. Tap "Remove from this phone".
10. Try one page in dark.

## Good to know
- In the demo the day stands still at 29 December 2026. So the map on a private link does not disappear by itself in the demo.
- An invite and the limits use the real clock: 5 requests a day for each phone number, and 20 a day for each internet connection.
- Nobody checks if an email address is right. With a wrong one, "Forgot password?" cannot help that person.

## Two things for you, not now
1. **Your own property:** switch off "Show on the public list" for it before I merge. If not, strangers can ask to visit it.
2. **"Put sample data back":** your saved query must be replaced, but only after the database change. I will send the link then. The new one does not work with the old database.
