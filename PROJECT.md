# Prime Haven

Slogan: "Where Comfort Meets Home". Plan dated 29 December 2026. Version 1 is a demo that runs on fake data.

## Problem

This helps a property owner see how all his houses are doing without calling or visiting each one. Tenants see their own rent, receipts and contract, so there is less to argue about.

Demand is unproven. No owner has been interviewed yet.

Target: show the working demo to 5 owners. If 3 of them ask to put their own houses in it, continue to real use. If not, change the idea before spending money.

## Users

- Owner: has one or more properties, each with one or more units (a room, an apartment or a whole house).
- Tenant: rents one unit. Joins through an invite link or by applying from the public list.
- Visitor: browses the public list without logging in.

There is one login page for everyone. After logging in, an owner sees the owner's pages and a tenant sees the tenant's pages. The app knows which from the account, so nobody chooses. Visitors see the public pages without logging in. The Owner, Tenant and Visitor buttons are only on a page for tests (/pieces), which does not open on the internet. Until step 7, the front page shows only the logo, the slogan, the theme switch and a Log in button.

## Research

Checked on 29 December 2026.

- Jengo (Tanzania) records rent from mobile money, bank and cash, supports 6-month rent cycles and sends receipts. It charges per unit; the amount is not published on its Google Play page. https://play.google.com/store/apps/details?id=com.jengo.app
- PowerPropManager (Tanzania) is free for up to 5 units, then TZS 49,000 a month for up to 20. https://powerpropmanager.com/sw/pricing
- LandlordPro (Tanzania) covers leases, deposits and repairs in English and Swahili. https://apps.apple.com/app/id6791606799
- Tenants in Dar es Salaam have usually paid six months of rent in advance, and some landlords now ask for eight. https://thecitizen.co.tz/tanzania/news/national/tanzania-rental-woes-tenants-express-frustrations-as-landlords-increasingly-extend-lease-terms-in-dar-es-salaam-4580898
- Public reviews of the local apps are too few to show what owners dislike about them.

## The gap

Other apps already track rent. Ours has to win on being simple and good to look at, on showing "paid until when" at a glance, and on owner and tenant seeing the same records. Rivals can copy all of this.

## Version 1

1. Owner dashboard: rent collected, who is late, empty homes, payments and requests waiting for an answer. The "Rent" button in his menu opens one list of all his tenants.
2. Joining: a private invite link, or a viewing request from the public list followed by an application. The owner accepts or declines each one.
3. Rent records both sides can see: the tenant records a payment, the owner confirms it or marks it "Not received" with a reason, and a receipt appears when it is confirmed.
4. Public list of empty homes with photos, facts and a Google Maps link.
5. Contracts: the owner sees all of his, each tenant sees only their own.
6. Moved out: the owner ends a tenancy with a move-out date and a reason, and the home can be listed again.
7. Money page, for the owner only: costs, rent and profit for each property, side by side.
8. The basics these need: log in, forgot password, add a property, and an account page with name, phone and log out.
9. A light and a dark theme, or the same as the phone.

Belmont added 6, 7 and 9 on 29 December 2026. This list is closed again. New ideas go in Later.

## Two sample owners

Decided by Belmont on 30 December 2026, instead of the older rule of one owner: Amina has all the homes, also Belmont's own, and Joseph has only Temeke Rooms, with his tenant Salma. They never see each other's homes, tenants or money. Guests see the free homes of both. A super admin is in Later. A third fake owner exists only on the practice copy, for the tests. The first testers are Belmont's family.

## Guests

Decided by Belmont on 30 December 2026.

- Nobody needs an account to look at homes. The app icon opens the first page for guests. Someone who is logged in goes to their own pages.
- On the log in page, under "Log in": a small "or", then "Continue as guest". It opens "Where do you want to live?", with the areas that have free homes, how many, and the price. The numbers are always real. Each room counts as one home.
- A guest can type an area. If nothing is free there, the page says so and shows areas close to it, from our own list in lib/areas.ts.
- The owner chooses the area from the same list, or types another one.
- "Near this home" has five ticks that the owner can set. A guest sees only what is ticked.
- The full amount to move in is only the rent for the first months.
- Rooms of one property with the same price, size and payment months are one card.
- On a computer, a guest has "Log in" at the top and no "Account". Someone who is logged in has "Account" there. On a phone, a guest still has the Account button, for the theme.
- Movement on the guest pages is for phones, tablets and computers (decided by Belmont on 2 January 2027, before it was only for a computer). Never on the owner's or tenant's pages. On a phone or tablet a card presses in softly on a tap, because there is no mouse. Smooth comes first: an effect that stutters on a cheap phone stays off phones. Belmont approved all four effects on 2 January 2027, with the speed and strength of the preview. The slow big photo is on the first page and on each house page. On a phone the first page does not scroll, so there it shows only on the house page. To make the photo grow, the browser gets the house pages of the cards on the screen in the background. So such a page can be up to 5 minutes old. The database still checks every visit request.
- A home page has "Come and see it" with "Ask to visit". The rules are under "Visits and applications".

## Later

A super admin who looks after all the owners, and a way for a new owner to sign up (added 30 December 2026).

Saved homes, asking to renew a contract, repairs, caretaker login, automatic reminders, online payments, chat, SMS login, electronic doors, exporting the figures, a short opening animation with our houses, Google and Apple log in.

Pay inside the app (added 30 December 2026): the tenant types the amount, the M-Pesa or Airtel window opens on her phone, she enters her PIN there, and the app records the real amount by itself. Our app never sees the PIN. It needs a registered business and a payment company such as ClickPesa, Azampay or Selcom, it has a fee for each payment, and we must decide how the money reaches each owner. "Confirm" stays for cash and bank payments.

A clear message on My rent when the owner corrects a payment (added 30 December 2026).

Invite someone who already lives in the home, with a move-in day in the past (added 31 December 2026). It needs its own rules for old rent. Recommended before the first real owner. The button "Make the contract", for a tenant without a contract, belongs to it.

Accept a new tenant early, while the old one still lives in the home (added 31 December 2026). Without it a new tenant hears the answer only in the last days, and accepting is refused once the move-in day has passed. Recommended before the first real owner.

Automatic messages by email about visits and applications (added 31 December 2026). They need our own web address.

Owners choose their own times for visits (added 31 December 2026).

Paid plans (decided by Belmont on 1 January 2027, not built now):

- Only landlords pay. Tenants and guests are always free.
- Four plans, by the number of tenants who live there now: Free up to 5, Pro up to 20, Max up to 50, Ultra without a limit. Tenants who left do not count. There are no prices yet.
- An owner who stops paying can still read old receipts and contracts.
- During the beta the words are: "Free while we test. Paid plans come later."

Electronic doors must never lock a tenant out automatically over late rent. Sources read during planning say the Land Act needs a written notice of at least 30 days, and that a landlord who locks a tenant out himself can be sued or prosecuted. https://fbattorneys.co.tz/?p=12320 and https://globallawexperts.com/news/what-are-the-rights-of-tenants-in-tanzania
- A payment plan with dates that both sides agree on, when rent is late (added 1 January 2027).
- A written notice of 30 days that the owner can print (added 1 January 2027).
- A full audit log (added 1 January 2027): who accessed what, from where and when. It cannot be changed, can be searched, and is kept apart from the app's data.
- A rent record that a tenant can share, showing rent paid on time and confirmed by the owner.
- A one-page year report for each home.
- A map of areas for visitors.
- "Make an offer" for the rent.

## Name and logo

The name is **Prime Haven** (two words, no s) and the slogan is "Where Comfort Meets Home". Belmont decided it on 2 January 2027, because a car rental in Dar es Salaam already uses the old name, Prime Rentals. The slogan, colours, fonts and app icon stay the same. The name may change once more if the business register refuses it, so in the code it stands only in lib/app-name.ts. To change it: that file, the two logo files from Figma, and npm run words. Not changed: the GitHub name, the Vercel address, the Supabase project, the database and the email addresses. Old notes may keep the old name.

The files are in public/brand. logo-light and logo-dark come from the page "Prime Haven logo" in Figma, the mark and the icons from "Library / Logo". Do not redraw or stretch them. "logo" has the name and the slogan, "mark" is the picture only. Use the light one in the light theme and the dark one in the dark theme.

## Screens

Final design, approved 29 December 2026: https://www.figma.com/design/AUWLaR0qpoaUVs264ILRZe ("Rental app - final glass", 36 screens in five rows). The older file, "Rental app - premium redesign", is a backup. Do not build from it.

- Public (9): welcome, homes to rent, home details, photos full screen, request a viewing, request sent, viewing accepted, viewing declined, apply.
- Owner (12): dashboard, Sinza Rooms, payment not received, payment confirmed, empty home and invite, viewing request, application, contracts, contract, add a property (2 steps), account.
- Tenant (7, and "My home", which is not in Figma): my rent, record a payment, my rent with a payment sent, my rent with a payment not received, receipt, my contract, account.
- Log in (4): log in, forgot password, email sent, new password.
- State (4): no homes found, homes could not load, no payments yet, payment not sent.

The house photos are in public/photos, taken from the "Library" row in the Figma file. They are AI-made samples. The Tegeta House gallery uses tegeta-house, living-room, bedroom and kitchen. On a computer its banner uses the wide photo, tegeta-house-wide, for guests and the owner (lib/wide-photo.ts). Mbezi House uses mbezi-house. Sinza Rooms uses "Library / Sinza Rooms wide" (sinza-rooms, 1536 px wide) everywhere. A home without a photo shows a plain teal card.

Belmont approved these changes from Figma on 29 December 2026, so do not change them back:

- Dark glass is 65%, not 62%, so white text stays readable over a bright photo.
- Form field borders are darker (#688C91).
- "To confirm" on the month strip has a thin teal outline.
- Figma has no computer screens. On a computer the owner and tenant get a menu at the side, and visitors get a menu at the top.

The welcome page (step 7), on a phone and a computer:

- One plain line says what the app offers.
- One small card shows a real listed home from the database: name, price, bedrooms and the date it is free. It is hidden if no home is listed.
- It uses the Prime Haven logo from public/brand: the light one in the light theme and the dark one in the dark theme. This replaces the older rule "no icon".
- No "spots left" messages. "1 home free now" is allowed only if the number is real.
- Belmont may send a picture with the title partly behind the house. Do not try that without the picture.

The welcome page on a computer (step 7):

- One wide house photo fills the screen, with the light glass menu on top of it.
- The title, one short line, the search and one main button, "Find a home", line up on the left inside the dark glass card. The house stays visible.
- "I have an invite link" stays off, because the link opens the right page by itself. "I own property" and "List your home" are hidden.
- Rooms of one property with the same price show as one card on the public list, such as "9 rooms free, 125,000 each".
- No statistics, reviews or decoration lines.
- The phone version stays as in Figma.
- The photo is "Library / Tegeta house wide B" in Figma, 1536 pixels wide. Belmont chose it on 30 December 2026: it is wide enough for the demo.

The owner's "Rent" button opens one list of all his tenants (step 5): anyone who owes money first, even with 0 days late, then to confirm, then paid. Last come tenants who move in later and have not paid a full month yet, with words such as "Moves in 1 January, nothing paid yet". They are never listed under Paid. Each row shows paid until, days late and the amount owed. A part payment says so in words, such as "Part paid, owes 650,000".

Not drawn in Figma yet, so follow the same style when building: the owner's Rent list (step 5), the contract waiting for a signature with a "Sign" button (step 9), the moved out screens (step 9), the Money page and its cost form (step 10), and a "See receipt photo" link for the owner (step 6). The "Ask to renew" button on the tenant's contract is for Later, so leave it out.

Show Belmont a picture of each moved out screen and each Money screen, and wait for his yes, before building it.

## Rules

- A payment counts only after the owner confirms it. He holds the button for about 1 second, or taps it and answers "Are you sure?", because a confirmed payment cannot be deleted.
- When the owner chooses "Not received", he must give a reason. The tenant sees the reason and can send the payment again. The first attempt stays on record.
- The same payment never counts twice. The form gives each payment its own number, so a second tap adds nothing. For one tenancy, an M-Pesa or Airtel reference is used once, and a bank or cash payment with the same reference, date and amount is refused. A payment marked "Not received" can be sent again.
- When an answer gets lost on the way, the app says it could not check, never "Not sent". Trying again never saves twice. If the first try was saved with other details, the app says so and shows what is saved. This also counts for "Not received" and corrections.
- A correction is about money that arrived. It never changes the rent. For a higher amount, the owner sees before saving how much extra the tenant has and what it counts towards.
- The tenant can change the amount before sending, for a part payment. The form shows until when it covers.
- A receipt photo is made smaller, loses all hidden data, and opens only for that tenant and that owner, with a link that works for 1 minute. A photo that was never sent is deleted. A sent one stays.
- While a payment is waiting, the tenant sees "Payment sent, waiting for the owner" and cannot send another one for the same months.
- Confirmed payments are never deleted. A correction is a new record that both sides can see. It replaces the payment it corrects and is not added to it: 450,000 corrected to 400,000 counts as 400,000. The old record stays visible to both sides.
- A payment can be corrected again later. The new correction replaces the newest record. If the money never came at all, the correction is 0.
- Only the owner can make a correction. He must write a reason, and the tenant sees it. It belongs to the same tenancy, and each record can be corrected only once.
- A tenant cannot edit a payment after sending it. The owner can only confirm it or mark it "Not received". He cannot change its amount, date or reference.
- After a tenancy starts, nobody can change its rent, start date or months per payment.
- Rent is paid for 3, 6 or 12 months at a time, never for 1 month. The database refuses 1 month too.
- Deleting an account, property or unit never deletes payments, contracts or tenancies. A property or unit that has any cannot be deleted.
- The role (owner or tenant) is set only by the server.
- A current tenant can see the owner's phone number and the map link. A tenant who has moved out never sees the map, and sees the phone number only while undo is possible or rent is still owed. They still see the home and room name on old receipts and the contract.
- If only one room is on the public list, visitors cannot see the other rooms or their tenants.
- Each tenant has their own payment period: 3, 6 or 12 months.
- An invite link works once, for one unit, and expires after 7 days.
- A visitor gets a private link when they ask for a viewing. It opens the answer without an account. It is long and random, and it shows only that one request.
- The exact location and the Apply button appear only after the owner accepts the viewing. If he declines, the visitor can choose another time. Someone with an invite link can apply without a viewing.
- The public list shows the area, rent, photos and facts. It never shows the owner's phone number or the Google Maps link.
- Each owner sees only his own properties and tenants. Each tenant sees only their own tenancy.
- A unit can have only one current tenancy. When the owner accepts an application, the home leaves the public list and the other applications are declined.
- A signed contract cannot be edited. New terms mean a new contract.
- The app is in Swahili and English. The contract keeps its own text, Swahili with English next to it. Belmont approved all pages on 2 January 2027, and they are on main.

Moved out:

- The owner ends a tenancy with a move-out date and a reason. The tenant sees both.
- If a tenant leaves early, he owes only the months he started, up to the move-out date.
- After move-out, days late stop counting. The unpaid amount stays.
- The home becomes empty and can go on the public list again.
- The tenant can still read old receipts and the contract, but cannot add payments. Unpaid rent stays on record. If he pays old rent later, the owner records it and the tenant can see it.
- See "The rent rules" below for paid time, leaving early and what is not refundable.
- Payments and contracts are never deleted. The owner never sees or sets a tenant's password.
- "Moved out" always asks "Are you sure?". The owner can undo it for 7 days, but only if the home has no new tenant. Both sides can see that it was undone, and when. The table move_outs keeps every "Moved out" and every undo (step 9, part 3).
- The rent, dates and names in a contract must always match the tenancy. In step 9 the database fills them in from the tenancy, so nobody can type different ones.
- When a contract's end date has passed, the dashboard asks "Has [name] moved out?" with "Moved out" and "Still living here". Nothing closes by itself. Rent keeps counting after the end date until the owner marks "Moved out".
- "Still living here" means rent continues on the same terms. The app asks again after 30 days.

The rent rules (decided by Belmont on 30 December 2026; rules 2 to 4 are built in step 9). Belmont's rules of 1 January 2027, below under "Part 4", change rules 3 and 5. They are on main since 1 January 2027.

1. Rent is paid for 3, 6 or 12 months.
2. Paid time is protected. The owner cannot mark "Moved out" before the paid time ends, unless the tenant chose to leave. The database refuses it too.
3. The tenant can leave early. They tap "I want to leave", choose a date within the limits of part 4, see which paid months are not refundable, and confirm. The owner sees it at once, and the home can be listed from that date.
4. One month before the paid time ends, the app asks the tenant once: "Are you staying or leaving?" The owner sees the answer, or "No answer yet". The app does not ask a tenant who already sent or paid the next rent.
5. After the paid time ends there are 3 days to pay. From day 4 a tenant who is still there and has not paid is late, and the days count from the first day.

The contract says the same rules in simple Swahili. The lawyer checks the words before real users, also for a home that cannot be lived in.

Money page:

- Only the owner sees it. It opens from the dashboard. Tenants can never see costs or profit.
- The owner records a cost with a property, a unit if it is for one unit, a type, an amount, a date and a note. He can correct or delete his own costs.
- Each property shows rent, costs, profit and empty months for the last 3, 6 or 12 months. Profit is rent minus the costs recorded here.
- Properties are compared side by side. Each one shows whether profit went up or down against the same length of time just before.
- For comparing, rent is spread over the months it covers. Rent that starts in the middle of a month is split by days. Money actually received is shown separately. Only confirmed payments count.
- Results are explained in plain words, such as "Repairs took 30% of the rent".

Above the profit chart, the Money page shows total profit, the monthly average and the best month, for the chosen 3, 6 or 12 months.

Tapping a property on the Money page lists its repairs and other costs: what, which room, date and amount, with a total for each type.

On the dashboard, under the rent card, a "Profit" card shows this month's net profit, a bar for each of the last 6 months, the best property and the one that slowed down. Tapping it opens the Money page.

Visits and applications (step 8, decided by Belmont on 31 December 2026, pictures in docs/step-8):

- We say "visit", not "viewing".
- Every home has the same times: the next 5 days, or another day up to 30 days ahead, at 10:00, 14:00 or 16:00.
- A guest who asks gets a private link. The phone remembers it on the list of homes, with a small "Remove from this phone".
- After the owner accepts a visit, the link shows the map and the owner's phone number, with Call and WhatsApp. Both disappear 30 days after the visit day, and also when the home is taken or the application is declined.
- After a "no", the same link lets the guest choose another time. A deleted home leaves only the scrambled code of its links, so they say "This home is no longer available".
- Accepting a visit or an application, and also declining one, gives the owner a WhatsApp message that is ready to send. The owner sends it.
- Our own server makes the account of someone who applies, and only with an accepted visit or an invite that works. Normal sign-up stays off. Nobody checks the email address yet. If the email already has an account, the form says to log in.
- One accepted visit or one invite makes at most one account and one application. If sending stops halfway, trying again continues with the same account.
- An application keeps the rent and the months that the person saw. The owner sees it when the price has changed since then.
- Accepting an application is one action in the database: the tenancy starts, the home leaves the public list and the other applications are declined, all or nothing. No owner can set "accepted" in another way.
- One person gets one home. When an owner accepts, the other waiting applications of that person are closed, also at other owners. A second accept is refused with clear words. Someone who rents can ask to visit, but cannot apply for a second home yet.
- Rooms of one property with the same price: the guest asks for a room, and the owner chooses which one. The others who applied keep their chance until the last one is gone.
- A declined person reads "went to someone else" only when that is true. Otherwise the words are kind and say nothing about another person.
- "Visit" and the date, never "Saw the house", because the visit may not have happened.
- The tenancy runs for 1 year. The new tenant sees My rent, the move-in day and the first payment, and can add a payment. From step 9, part 2 on, the order is: sign first, then pay.
- "Cancel this move-in": until and on the move-in day, if nothing was paid. A payment that is waiting blocks it too: the owner answers that first. It stays on record, the tenant sees it, and the home is free again, on the public list if it was there before.
- If the move-in day has passed before the owner answers, accepting is refused. The owner declines and sends an invite link.
- Someone who only applied has no home yet, so the menu does not show "My home" and "Contract".
- Visits, move-in and cancelling follow the day of the app (29 December 2026 in the demo). The database keeps that day in private.settings. The 7 days of an invite and the limits count in real time.
- Limits: one waiting request for each phone number and home, 5 a day for each phone number, 20 a day for each internet connection.
- An owner who is logged in cannot ask to visit.
- A tenant who is logged in asks to visit with the name and phone number of the account, and chooses only the day and the time. The server ignores any other name or number. An account without a phone number is asked only for that, and keeps it. The same holds for Apply and invite links.
- "Not you? Log out" on these forms logs out and comes back to the same form. "Choose another time" keeps the name of the first request.
- Belmont's own property stays on the public list. This is Belmont's final decision (31 December 2026): they know that people with the link can see it and ask to visit. Never ask to switch it off, and never remind Belmont about it.

Contracts and moving out (step 9, decided by Belmont on 31 December 2026, pictures in docs/step-9):

It is built in four parts: read contracts; sign first, then pay; moved out; staying or leaving. Belmont says yes before each part and before each change in the real database.

The contract:

- The owner signs first, right after "Accept". Then the tenant signs. Then the tenant can pay.
- A signature is: logged in, a tap on "Sign" and a yes to "Are you sure?". The app keeps the name, the day, the time and the exact text.
- The text is Swahili, with English next to it. Only the Swahili text counts, and the page says so, also on a phone. No TIN. It says "Mfano wa mkataba, haujakaguliwa kisheria" until a lawyer has checked it.

| | Swahili | English |
|---|---|---|
| 1 | Kodi hulipwa mapema, kwa miezi 3 kila mara. | Rent is paid in advance, 3 months each time. |
| 2 | Muda uliolipiwa unalindwa. Mwenye nyumba hawezi kumtoa mpangaji kabla muda huo haujaisha. | Paid time is protected. The owner cannot make the tenant leave before it ends. |
| 3 | Mpangaji anaweza kuondoka mapema. Kodi iliyolipwa hairudishwi. | The tenant can leave early. Paid rent is not refunded. |
| 4 | Muda uliolipiwa ukiisha, mpangaji ana siku 3 za kulipa. Kuanzia siku ya nne kodi inahesabiwa kuwa imechelewa, na siku za kuchelewa zinahesabiwa kuanzia siku ya kwanza. | When the paid time ends, the tenant has 3 days to pay. From the fourth day the rent is late, and the days late are counted from the first day. |
| 5 | Kodi ikichelewa, mwenye nyumba hawezi kumtaka mpangaji aondoke bila kumpa notisi ya maandishi ya siku 30. | If rent is late, the owner cannot ask the tenant to leave without 30 days' written notice. |
| 6 | Mwenye nyumba hawezi kumfungia mpangaji nje wala kuondoa vitu vyake. | The owner cannot lock the tenant out or remove their things. |
| 7 | Mkataba ukiisha na mpangaji akiendelea kuishi hapo, masharti haya yanaendelea. | If the contract ends and the tenant still lives there, these rules continue. |
| 8 | Mabadiliko yoyote yanahitaji mkataba mpya uliosainiwa na pande zote mbili. | Any change needs a new contract, signed by both. |
| 9 | Hadi siku ya kuanza, kama hakuna kodi iliyolipwa, kila upande unaweza kufuta mkataba huu kwa kutoa sababu. | Until the start day, if no rent was paid, each side can cancel this contract by giving a reason. |

In rule 1 the number is the months per payment of that contract. Rule 4 has these words in contracts made from part 4 on. Contracts from before keep their own text.

Part 1, read contracts:

- In "Signed by both", the contract that ends first is at the top. One that ends within 60 days has its own card.
- The tenant's page says "Contract ends in 9 months", and never "9 months left", because My rent says "2 days left" about the paid time. The same style for days, today, not started and ended.
- Printing uses the phone's own print screen, which also saves a PDF. Belmont tests it in the browser and in the app opened from the home screen.

Part 2, sign first, then pay (approved by Belmont, with the pictures 08, 12, 33 and 34 in docs/step-9):

- Accepting makes the tenancy and version 1 of the contract. The owner signs first, then the tenant, and then the tenant can pay.
- One tenancy keeps all versions of its contract, 1, 2 and so on. A change makes a new version. Only the newest one can be signed, and the old ones stay on record. The home is never free in between.
- The owner can change the start day, the rent and the months per payment, only until the tenant signs. From the moment of the change, the old version cannot be signed. Until the owner signs the new one, the tenant sees "Amina is changing the contract" and no Sign button.
- The tenant reads a version only after the owner signed it. After a change, the tenant sees what is different.
- After a yes, every page shows the day and the rent of the newest contract, never those of the application as if they were agreed. If they are different, the page may say so.
- Unsigned means not counted anywhere: no rent owed, not late, not on the Money page. The home is not rented, but it is not empty either: "5 of 8 rented, 2 empty, 1 waiting for a signature". It stays off the public list, and nobody else can be accepted for it.
- Rent counts only after both have signed, from the start day in the contract.
- If the start day has passed before both signed, nobody can sign that contract. The owner first makes a new one with a start day from today on.
- Cancelling always needs a reason that the other side can read. Before both have signed, each side can cancel at any time, also after the start day. For the tenant this is "I do not want this home", also when the owner has not signed yet.
- After both have signed, each side can cancel until and on the start day, if no payment is confirmed or waiting. A payment marked "Not received" does not count as paid.
- The database writes the contract itself: the names, the facts and the 9 rules in both languages. A later change of a name or of our wording never changes a contract that was made before. Nobody can write, edit or sign a contract except through these actions.
- When two people tap at the same moment (sign and change, sign and cancel, pay and cancel), exactly one wins, and the other gets a clear message.
- No "Make the contract" button (picture 17). On the real project the only tenancy without a contract is a cancelled one, and all 6 active ones have a contract. Check that this is still true before part 2 goes live.

Part 3, moved out (approved by Belmont on 31 December 2026, with the 8 pictures 35 to 42 in docs/step-9):

- The day of "Moved out" is empty at first. The owner chooses it, from the end of the paid time (or the start day, when nothing was paid) until today.
- Undo works for 7 days, counted from the day it was marked, on the day of the app. The last day is day 7. It is refused when the home has a new tenant, or when the person already has another home.
- After an undo the home leaves the public list. Everyone who asked to visit or applied, and whose visit was accepted for a later day, reads "The tenant is staying", when no other room in that building is left for them.
- After an undo the rent counts for whole payment periods again. When a part of a period is paid, both sides see until when it is paid and how much of that period is still owed. "Paid until" moves only when the whole period is paid (decided by Belmont on 1 January 2027, for part 4). For Baraka: paid until 30 November 2026, 28 days late, and 150,000 of the 450,000 is paid.
- "Amina undid it" stays on My rent for 30 days, and always on the contract page. The owner reads the same news.
- A tenant who left still sees the owner's phone number while undo is possible, and as long as rent is owed. Never the map.
- A tenant who left sees My rent with a plain dark header, without the house photo. Belmont saw it and wants to keep it (1 January 2027).
- An undo is never earlier than its "Moved out", also when the clock says so: in the demo the day stands still and the clock moves on. The newest "Moved out" goes by its number, not by the time. My rent and the owner's page of that tenant show only the newest one. The contract page always keeps the undo.
- Old rent can be paid in parts. One payment is never 0 and never more than what is still owed.
- The app asks "Has ... moved out?" only when both the contract and the paid time have ended. "Still living here" makes it ask again after 30 days.
- In the sample data Salma's contract runs from 29 December 2025 to 28 December 2026, so Joseph's first page asks the question. Salma owes 300,000 since 29 December 2026.

Parts 3 and 4, moved out, and staying or leaving:

- A tenant chooses a last day within the limits of Belmont's rent rules (see "Part 4, staying or leaving" below), and can change it within those limits until the owner marks "Moved out".
- After "I want to leave", the owner can mark "Moved out" only from the tenant's chosen last day. If the tenant leaves sooner, the tenant changes the day.
- The move-out day is never before the end of the paid time, or, when the tenant chose to leave, never before the chosen last day. The database checks this too.
- A waiting payment must be answered before "Moved out".
- If the tenant changes to "I am staying", the home leaves the public list, and open visits and applications get a kind answer.
- While someone still lives there, the home can be on the public list and guests can visit and apply, but the owner can accept someone only after "Moved out".
- From part 4 on (moved there by Belmont), the app reads its day only from the database, so Belmont can try a later day with one command. "Put sample data back" also puts the day back to 29 December 2026.
- On 1 February 2027, lib/rent.ts gives 4 tenants who owe 2,400,000 together, because Rehema's payment is not confirmed. Picture 26 said 3 tenants and 1,950,000. The page and the picture must agree with lib/rent.ts.
- Before building part 4, show Belmont: "Are you sure?" for leaving, and pictures 30 and 31 again. Done on 1 January 2027.

Part 4, staying or leaving (approved by Belmont on 1 January 2027, with the 16 pictures 43 to 58 in docs/step-9). Belmont's own rent rules:

1. A tenant chooses a last day only from today until the end of the paid time. To stay longer, the tenant first pays the next full period (3 months or more, as in the contract). Paying month by month is never allowed.
2. 3 days to pay. On the first 3 days after the paid time the rent is due, but not late: "Pay by 3 April", in a calm colour. From day 4 it is late, and the days count from the due day, as now: on 4 April the rent is 3 days late. The amount owed does not change. Rule 4 of the contract changes for new contracts, in Swahili and English. Contracts that exist keep their own text, except that the sample contracts get the new one with "Put sample data back".
3. When the rent is late, a tenant who wants to leave chooses a last day only until the end of the rent month they are in now, and pays for every month that they started after the paid time. Paid until 31 January and 20 days late: 28 February at the latest, and one month of rent.
4. That day can move earlier, never later. If the tenant changes to staying, or still lives there after that day, the full period is owed again, less what was paid.
5. Paying a part is allowed, but the full period stays owed, and the tenant stays late until all of it is paid. Paying one month never stops the days late.
6. From 20 days late the owner sees "Time to meet Juma" on the first page and on the tenant's page, with a ready and polite WhatsApp message: leave by the end of this rent month, or stay and agree on dates to pay. The tenant sees a kind message too.
7. Someone who tries a later day reads: "Rent is paid 3 months each time. To stay longer, pay the next 3 months first." The number comes from that contract.
8. The app never makes anyone leave. The 30 days' written notice stays as it is in the contract.

Also decided for part 4:

- The first page asks "Has Asha moved out?" when the chosen last day has passed.
- Changing from leaving to staying asks "Are you sure?". A first "I am staying" does not.
- When the last day moves, applications stay open, and the owner gets a ready message.
- A separate short query "Change the day" sets the day of the app, so Belmont can try a later day.
- The owner gets no exception to "never before the chosen last day": rule 3 keeps that day close.

Belmont's answers to the questions about these rules (1 January 2027):

- The smaller amount works only once for each unpaid period. Someone who chose a last day, stayed, and says "I want to leave" again before paying that period can still choose a day, but the whole period stays owed while they live there. "Are you sure?" says it. After "Moved out" only the months that they started count.
- On the 3 days to pay, the same rule counts for leaving as when the rent is late.
- Paid time is protected, as rule 2 of the contract says. A tenant who paid a part chooses a last day until the end of this rent month, or until the end of the last full month that is really paid, whichever is later. Paid February and March of the 3 months: 31 March at the latest. That day moves only earlier, and a new part does not move it. A part never stops the days late. Before sending a part, the form says what is still owed.
- While a payment for the whole amount waits for an answer, the app says "To confirm", not late, and "Time to meet" goes away. After "Not received" the days count from the due day again.
- "Paid until" moves only when the whole period is paid. The owner still cannot mark "Moved out" inside a month that is really paid, unless the tenant chose to leave.
- "Time to meet" near the end of a rent month: with less than 7 days until the last day that the tenant can choose, the message only asks for a meeting and names no day to leave.
- The 10 pictures of these pages are approved (59 to 68 in docs/step-9).

Paying after "I am leaving" (decided by Belmont on 1 January 2027):

- A payment that is sent after the answer "I am leaving", and pays a full period past the chosen last day, means "I am staying". The order in which things were saved counts, never the "date paid", because the tenant types that date.
- Before such a payment is sent, the form asks: "You told Amina that you leave on 31 May 2027. This pays for the time after that day. Are you staying?" with "Yes, I am staying" and "Cancel". Cancel sends nothing. The server asks the same when the page is old.
- It counts as staying when the owner confirms it. While it waits, the owner cannot mark "Moved out". After "Not received" the old last day still counts.
- A tenant who is late and pays only what is owed until the last day is still leaving.
- A payment that was already waiting when they chose to leave does not stop the leaving. The page and "Are you sure?" say how much is not refunded if the owner confirms it.

The Money page has one bar of profit for each month, on the phone and the computer, amber below zero. Tapping a month shows each home. The page of one home has its own bars. Numbers do not count up, and there is no animation package.

Computer design, part 1, the owner (decided by Belmont on 30 December 2026, pictures in docs/computer-design):

- The number on "Rent" counts everyone who owes rent, also someone who paid a part. The menu and the Rent page always agree.
- The top bar (search, light and dark, New) is only for the computer. A phone gets the search field on the Rent page when there are more than 10 tenants.
- The moon button switches between light and dark. Without a tap the app follows the phone (changed 1 January 2027, see "Account page, privacy and help").
- "Coming next" shows the next rents and the contracts that end within 60 days. The app does not know if a tenant is a man or a woman, so it always writes "If the tenant stays".
- Rooms: "150,000 each" when all rooms cost the same, "from 150,000" when they differ.
- More than 10 tenants: those who owe and those who wait come first, paid tenants are folded into one line, and one box shows each room. A box has a mark and words, not only a colour.
- A new owner sees "Add your first home" and 3 steps, and no sample people. The small chart says "Example".
- From 900 to 1200 px, two cards sit in a row instead of three.

Money page, how it looks and works (decided by Belmont on 30 December 2026, pictures in docs/step-10):

- Dashboard: one line of news above the cards, and the Profit card under the rent card. The people in the news line match "Waiting for you".
- "Which home earns most" lists every home with one bar, best first. A small line on the bar shows the months before, and it is left out when there are no earlier figures. A home that lost money has an amber bar to the left of zero. The newest month is open first.
- Best = highest profit in the period. Slowed down most = biggest drop against the same length of time before, of the homes with figures for all of it. If no home dropped, that label is hidden.
- The small bars of all homes use one scale, the same above and below zero.
- 12 months fit on a 360 px phone without tiny text.
- Deleting a cost asks "Are you sure?". A cost's date cannot be in the future. Two taps never save a cost twice, and a lost answer works like it does for payments.
- Paid rent fills the oldest rent month first and is spread by days. Numbers stay exact and are rounded only on the screen. Paid rent counts in the months it was paid for, also when the tenant leaves early or in the middle of a month, because it is not refundable. Such a month says "empty, rent already paid".
- "Empty" means that no tenant lived there. If a tenant lives there but has not paid, the words are "not paid".
- A property with rooms adds up the empty months of its rooms. The reason line names the biggest causes first.
- No rent in the period: a clear sentence and no percentage. Nothing to compare with: "No earlier figures yet". A new owner with no homes or costs sees a friendly empty page.

Edit property (after step 10, screens approved by Belmont on 30 December 2026):

- The owner can fix the details of a property, add a room or photos, and change the price of an empty home.
- He can delete a property only if it has no tenancy, payment, contract or cost. The page says which records it has. "Remove this room" follows the same rule, and the last room of a property stays.
- A home or room also stays while an application is waiting or accepted. The page says who applied, and the owner must answer first. Viewing requests are deleted with the home, and "Are you sure?" shows how many. In step 8, a visitor whose home was deleted sees "This home is no longer available" on her private link.
- While someone lives in a home, its rent and months per payment cannot change there. The database refuses it too. For an empty home, the page warns when someone already asked to rent it at the old price. In step 8, an application saves the rent the person applied for.
- A house and an apartment can be swapped. Neither can become "Rooms", and rooms cannot become a house, because tenancies belong to the whole home or to one room.
- Old receipts and contracts keep the old name of a home.
- In "Are you sure?" for deleting, Cancel is the highlighted button and has the focus.
- Changed photos show only after saving. The file of a removed photo is deleted then.
- A room added later has its own start day, so the Money page does not count it as empty for months before it existed.
- The Money page compares with the period before only when the owner has figures for that whole period. Otherwise it says "No earlier figures yet". Each home follows the same rule, and "Slowed down most" counts only homes with figures for the whole earlier period. With one home there is no "Best".
- After a lost answer, "Add a property" never says that later changes were saved.

Account page, privacy and help (decided by Belmont on 1 January 2027, pictures in docs/account-page):

- The account page follows the pictures. On a phone "Edit" opens "Your details". From a tablet the form is on the page itself.
- Changes from the pictures: the line under both titles is "Sample. No lawyer has checked this text.", the Privacy policy has more true sentences, and the Language row comes with part 2.
- No Back button on the Privacy policy and the Terms of use. They open in a new tab, the phone's own back button brings people back, and the logo opens the first page.
- Guests on a computer have no Account in the menu, so Help and the two texts are in a small line at the bottom of their pages.
- "Delete account" says "Coming in version 2" and does nothing.
- Light or dark: one button at the top of every page. The app follows the phone until someone taps it. A tap that makes the app the same as the phone again lets it follow the phone again.
- A new account needs the tick "I agree to the Terms of use and the Privacy policy." Someone who has an account does not see it.
- No tracker, no analytics and no script from another website. So there is no cookie banner.

Privacy policy, sentence by sentence. Each one was checked on 1 January 2027. When one of these places changes, check the sentence again:

| Sentence | Where it was checked |
|---|---|
| Your name, phone number and email. | Tables profiles and phone_numbers, and the log ins of Supabase |
| Your homes, rent, payments, receipts and contracts. | Tables properties, units, tenancies, payments, contracts and signatures, and the private folder "receipts" |
| An owner's costs. | Table costs |
| If you ask to visit a home: your name, your phone number, and the day and time. | Table viewings |
| If you apply for a home: your move-in day and how many people move in. | Table applications |
| When a tenant stays or leaves: the tenant's answer, the last day and the reason. | Tables stay_answers, move_outs and tenancies |
| An owner and a tenant see only what belongs to their own home. | The rules on every table, and the tests with a second and a third owner |
| When you ask to visit a home, its owner sees your name and phone number. | The rule on viewings, and the owner's page of a visit |
| When you apply for a home, its owner sees your name and phone number. | The rules on applications, profiles and phone_numbers (private.is_my_tenant_or_applicant and private.applied_to_me), and the owner's page of an application |
| When an owner accepts a visit, the guest sees the owner's name, phone number and the place on the map. | read_visit in the database. They go away again when the home is taken |
| Everyone can see the homes on the public list. | The rules for strangers on units, properties and photos |
| The people who run the app can see what is saved, but not your password. | Whoever can open the project in Supabase sees every table there. Passwords are only there in scrambled form |
| Nobody sees your password. | Supabase keeps it scrambled (bcrypt), checked for every log in on the real project. No page or log shows it |
| Your log in, until you log out. | The cookies of lib/supabase.ts |
| Light or dark, if you chose it. | lib/theme.ts |
| Your language, if you chose it. | The cookie of app/choose-language.ts. It holds only "sw" or "en", for one year |
| The private links of your last 5 visits. | lib/remembered.ts |
| Until you close the tab: what you typed in a form (but never your password), the page to go back to, and a link to set a new password. | components/use-draft.ts, pay-form.tsx, add-property.tsx, lib/last-list.ts, lib/apply-place.ts and lib/reset-link.ts |
| Your browser also keeps copies of pictures, as it does for every website. | The normal memory of a browser |
| We count wrong log ins and visit requests. Your email, phone number and internet address are scrambled for this, and deleted after about a day. | Private tables login_tries and visit_tries, and the two jobs that clear them every hour on the real project |
| Supabase stores the data in Germany. | The project "rental-app" is in eu-central-1, Frankfurt |
| Vercel runs the app. | vercel.json |
| No ads, and nobody follows what you do here. | tests/page-rules.test.ts, tests/browser/every-width.mjs and lib/page-rules.ts |

Words for part 2 (Belmont corrected them on 1 January 2027, and corrects more on the preview of part 2): Rent is "Kodi ya nyumba" in page titles and the first time on a page, because "kodi" also means tax, and "Kodi" everywhere else. Owner Mwenye nyumba. Tenant Mpangaji. Home Nyumba. Room Chumba. Area Eneo. Payment Malipo. Receipt Risiti. Reference number Namba ya muamala. Paid until 31 May: Imelipwa hadi 31 Mei. Pay by 3 April: Mwisho wa kulipa: 3 Aprili. 3 days late: Imechelewa siku 3. Owes 150,000: Anadaiwa 150,000. To confirm Inasubiri kuthibitishwa. Confirm Thibitisha. Not received Haijapokelewa. Contract Mkataba. Sign Weka saini. Ask to visit Omba kuona nyumba. Application Ombi la kupanga. Accept Kubali. Decline Kataa. Empty Iko wazi. Move in Kuhamia. Moved out Amehama. I am staying: Ninaendelea kukaa. I want to leave: Nataka kuhama. Cost Gharama. Profit Faida. Account Akaunti. Log in Ingia. Log out Toka. Password Nenosiri.

The plan of part 2, approved by Belmont on 1 January 2027:

- Two lists of sentences, one for each language, and a test that fails when one is missing. The phone remembers the choice, not the account.
- A small button next to the moon with the name of the other language, "Kiswahili" or "English", and a row on the account page.
- English words that the database keeps, such as "Whole house", are shown in Swahili. What a person typed is never translated. House names, areas, the slogan and the contract text stay.
- The time of a visit shows both ways: "saa 4 asubuhi (10:00)", "saa 8 mchana (14:00)", "saa 10 jioni (16:00)".
- The ready WhatsApp messages are in the language that the owner uses in the app.
- The password email of Supabase stays English until there is an email service of our own.
- Guest and tenant pages first, with a preview. Then the owner's pages. One merge, when everything is ready.

How round 1 was built (2 January 2027):

- The choice is a cookie with only "sw" or "en", for one year. The server reads it, so the first page is already in the right language. Without a choice the phone's own language decides, and a phone in any other language gets English.
- A tenant has no small button next to the moon. The Language row on the account page does it.
- The five words that the database keeps with sample photos, such as "Living room", are translated too.
- The page also stays readable with a bad connection: when the language cannot change, a message says so and nothing typed is lost.

## Data

| Table | Holds |
|---|---|
| profiles | name, role (owner or tenant) |
| phone_numbers | person, phone. Kept apart so seeing a name never shows a phone number |
| properties | owner, name, type, area, water, electricity meter, security, what is near (bus stop, shops, school, hospital, tarmac road) |
| property_locations | property, Google Maps link. Kept apart so the public list can never read it |
| units | property, name, bedrooms, bathrooms, parking, monthly rent, months per payment, free from, on the public list or not, the day it was added (set by the database) |
| photos | property or unit, file, order |
| photo_folders | the owner and folder of photos sent before their property is saved. Cleared when it is saved, or after 2 days. A deleted property's folder comes back here until its photos are gone |
| invites | unit, token hash, expiry, used at, stopped at (a newer link replaced it) |
| viewings | unit, visitor's name and phone, day, time, status, answered at, why it closed, private link hash |
| applications | unit, applicant, viewing or invite, move-in date, people, the rent and months the person saw, status, answered at, why it closed (the home was taken, or the person got another home) |
| stay_answers | tenancy, the last day that the tenant chose (empty means staying), until when the rent was paid at that moment, whether the whole period stays owed, the newest "Moved out" at that moment, the payments that were already sent at that moment, when. Never changed or deleted. Only stay_or_leave writes it |
| tenancies | unit, tenant, home and room name (copied, for old receipts), start, end, rent, months per payment, moved out on, move-out reason, date the owner last said "Still living here", the application it came from, cancelled at |
| payments | tenancy, amount, method, reference, date paid, receipt photo (optional), status (waiting, confirmed, not received), reason, corrects, who recorded it (the tenant, or the owner after move-out) |
| contracts | tenancy, the terms as agreed, status |
| signatures | contract, who signed, when |
| costs | property, unit (optional), type, amount, date, note. Only the property's owner can read or change it, and the unit must belong to that property |

Private tables that nobody can read through the app: shared_log_ins (the 7 log ins of the testers, whose password and email are locked), settings (the day of the app), visit_tries (scrambled phone numbers and connections, for the limits), account_places (which account was made for which visit or invite, and for which home) and closed_links (the scrambled codes of links whose home was deleted).

Email and password belong to Supabase's own login system, not to these tables. The private table login_tries counts wrong log in tries with scrambled emails and connection addresses, deleted after a day: 5 in 15 minutes for the same email and connection, 20 in 1 hour for the same email, and 30 in 15 minutes for the same connection. A password reset link works once, for 1 hour, in any browser, and saving a new password logs out other devices.

Rent is copied into the tenancy so that changing a unit's rent does not change old records.

Paid until = tenancy start plus the number of whole payment periods covered by confirmed payments, minus one day.
Days late = the day of the app minus the first unpaid day, and 0 on the first 3 days. The first unpaid day is the day after "paid until", so Baraka's is 1 December and the rent is 28 days late. It is also 0 while a payment for all that is owed waits.
Owed = rent for every payment period that has already started, minus confirmed payments. It is never below 0. A corrected payment counts with its newest amount only.
If the tenant chose a last day after the paid time: owed = rent for the months started until now, minus confirmed payments, but the whole period the second time in the same unpaid period, and again after that day.
If the tenant has moved out: owed = rent for the months started on or before the move-out date, minus confirmed payments, and days late is 0.
The contract's end date does not stop the count. Only "Moved out" does.
Dates are plain calendar dates (2026-12-29) with no clock time, so a time zone cannot move them.

Dark theme, dashboard and form rules are in CLAUDE.md.

## Fake data

The demo date is fixed at 29 December 2026 so the app matches the design. It stands in private.settings in the database, and the app reads it there. "Change the day" (supabase/change-the-day.sql) sets a later one.

| Tenant | Unit | Rent a month | Pays every | Tenancy | Confirmed payments | Expected result |
|---|---|---|---|---|---|---|
| Asha | Mbezi House | 600,000 | 6 months | 1 Dec 2026 to 30 Nov 2027 | 3,600,000 on 1 Dec | Paid until 31 May 2027 |
| Juma | Kigamboni House | 350,000 | 3 months | 1 Feb 2026 to 31 Jan 2027 | 1,050,000 each on 1 Feb, 1 May, 1 Aug and 1 Nov | Paid until 31 Jan 2027 |
| Neema | Sinza Room 1 | 150,000 | 3 months | 1 Nov 2026 to 31 Oct 2027 | 450,000 on 1 Nov | Paid until 31 Jan 2027 |
| Baraka | Sinza Room 2 | 150,000 | 3 months | 1 Sep 2026 to 31 Aug 2027 | 450,000 on 1 Sep | Paid until 30 Nov 2026, 28 days late, owes 450,000 |
| Rehema | Sinza Room 3 | 150,000 | 3 months | 1 Oct 2026 to 30 Sep 2027 | 450,000 on 1 Oct | Paid until 31 Dec 2026, another 450,000 to confirm |

Tegeta House is empty at 500,000 a month, free from 1 January 2027 and on the public list. It has one application from Daudi, whose viewing on 27 December 2026 was accepted, and one viewing request from Grace for Saturday 9 January 2027 at 10:00.

All five tenants have a contract signed by both sides.

Dashboard totals: collected in December 3,600,000, still owed 450,000 (only Baraka), to confirm 450,000.

Two more homes of Amina are empty and on the public list: Goba House (3 bedrooms, 2 bathrooms, parking, 450,000 a month, every 6 months, own meter) and Kijitonyama Apartment (2 bedrooms, 1 bathroom, 650,000 a month, every 3 months, own meter). They have no tenant and no cost, so no total on the Money page changes. The dashboard says 8 homes, 5 rented.

Joseph has Temeke Rooms: 4 rooms at 100,000 a month each, every 3 months, shared meter. Salma lives in Room 1 since 29 December 2025 and is paid until 28 December 2026, so on the demo day Salma owes 300,000 and is 1 day late. The contract ended on 28 December 2026. The other 3 rooms are free.

On the practice copy only, a third fake owner has a Mikocheni apartment at 700,000 and one cost of 100,000 for repairs. He exists to test that owners cannot see each other's data, including costs.

### Past tenants, for the Money page

All of them have moved out and paid everything, so the dashboard totals above do not change. Each payment was made on the first day of the months it covers, and each contract was signed by both sides and has ended.

| Tenant | Unit | Rent a month | Pays every | Tenancy | Reason for moving out |
|---|---|---|---|---|---|
| Halima | Mbezi House | 600,000 | 6 months | 1 Apr 2025 to 30 Sep 2026 | Moved to another city |
| Salim | Kigamboni House | 350,000 | 3 months | 1 Feb 2025 to 31 Jan 2026 | Contract ended |
| Pendo | Sinza Room 1 | 150,000 | 3 months | 1 Jan 2025 to 30 Jun 2026 | Contract ended |
| Zawadi | Sinza Room 2 | 150,000 | 3 months | 1 Feb 2025 to 31 Jul 2026 | Moved closer to work |
| Musa | Sinza Room 3 | 150,000 | 3 months | 1 Jan 2025 to 30 Sep 2026 | Contract ended |
| Joyce | Tegeta House | 500,000 | 3 months | 1 Jan 2025 to 30 Sep 2026 | Bought a house |

### Fake costs

Two years of costs, so that 12 months can be compared with the 12 months before.

| Property | Unit | Type | Amount | Date | Note |
|---|---|---|---|---|---|
| Sinza Rooms | | Security | 30,000 | The 28th of each month, Jan 2025 to Dec 2026 | Night guard |
| Sinza Rooms | | Repairs | 200,000 | 17 Sep 2025 | Water pipes |
| Sinza Rooms | Room 1 | Repairs | 180,000 | 8 Jul 2026 | New door and lock |
| Sinza Rooms | | Repairs | 350,000 | 18 Nov 2026 | Electric wiring |
| Mbezi House | | Repairs | 900,000 | 12 Aug 2025 | Roof |
| Mbezi House | | Repairs | 250,000 | 14 Oct 2026 | Paint before the new tenant |
| Kigamboni House | | Water | 400,000 | 9 Jun 2025 | Water tank |
| Kigamboni House | | Water | 300,000 | 20 May 2026 | Water pump |
| Kigamboni House | | Repairs | 150,000 | 5 Nov 2026 | Gate |
| Tegeta House | | Repairs | 600,000 | 6 May 2025 | Kitchen |
| Tegeta House | | Repairs | 750,000 | 10 Nov 2026 | Paint and floors before the next tenant |

### Figures of the Money page

With fresh fake data on 29 December 2026. Checked by a separate hand calculation on 30 December 2026.

| Period | Rent | Costs | Profit | Profit before | Average | Best month | Received |
|---|---|---|---|---|---|---|---|
| 3 months | 2,700,000 | 1,590,000 | 1,110,000 | 4,830,000 | 370,000 | December 1,220,000 | 5,550,000 |
| 6 months | 7,800,000 | 1,860,000 | 5,940,000 | 10,920,000 | 990,000 | September 1,720,000 | 9,000,000 |
| 12 months | 19,200,000 | 2,340,000 | 16,860,000 | 18,040,000 | 1,405,000 | June 1,870,000 | 20,400,000 |

Five months share the best amount of the 12 months. The newest one, June, is shown. The numbers in the pictures in docs/step-10 are older.

Profit by month, January to December 2026: 1,870,000; 1,870,000; 1,870,000; 1,870,000; 1,570,000; 1,870,000; 1,540,000; 1,570,000; 1,720,000; 370,000; -480,000; 1,220,000.

| Home | Profit 3 months | 6 months | 12 months | Change in 6 months | Empty months in 6 months |
|---|---|---|---|---|---|
| Mbezi House | 350,000 | 2,150,000 | 5,750,000 | -1,450,000 | 2 |
| Kigamboni House | 900,000 | 1,950,000 | 3,750,000 | +150,000 | 0 |
| Sinza Rooms | 610,000 | 1,090,000 | 3,610,000 | -1,430,000 | 5 (all rooms together) |
| Tegeta House | -750,000 | 750,000 | 3,750,000 | -2,250,000 | 3 |

Change in 12 months: Sinza -1,080,000 and Tegeta -1,650,000. Mbezi (since April 2025) and Kigamboni (since February 2025) say "No earlier figures yet". The total is still down 1,180,000.

Sinza costs in 6 months: 710,000 (repairs 530,000, security 180,000), 39% of its rent. Baraka's December is "not paid", not "empty".

## Technology

| Part | Choice | Reason |
|---|---|---|
| App | Next.js with TypeScript | Pages and server code live in one project |
| Styling | Tailwind CSS | Makes it practical to match the Figma design closely |
| Login, database, files | Supabase | One service for all three, and access rules sit in the database |
| Demo hosting | Vercel Hobby | Free and made for Next.js |
| Maps | Google Maps links | A link needs no API key and costs nothing |
| PDF | The browser's print to PDF | No extra service |

Moving to Replit later: keep settings in environment variables, avoid Vercel-only features, and keep using the same Supabase project.

## Costs

Prices checked on 29 December 2026.

| Stage | Supabase | Hosting | Total a month |
|---|---|---|---|
| Demo | Free | Vercel Hobby, free | $0 |
| Real users | Pro, from $25 | Vercel Pro, $20, or Replit Core, $20 | from $45 |

The free Supabase plan pauses a project after a week without use and has no automatic backups. That is fine for a demo and not for real tenants. Real use would go over the $20 limit, so that decision waits until owners have seen the demo.

## Before real users

- The lawyer checks the Privacy policy and the Terms of use. Now they say "Sample. No lawyer has checked this text."
- Save that someone ticked "I agree", with the day and the version of the text. That is a small database change. Today the server only checks the tick and keeps nothing (decided by Belmont on 1 January 2027).
- "Delete my account", for tenants, landlords and people who only applied (rules decided by Belmont on 31 December 2026):
  - First the password, then "Are you sure?", then 30 days to change your mind.
  - A tenant must have moved out. A landlord cannot have tenants living in the homes.
  - Payments, contracts, receipts and the name on the contract stay. The password and the settings are removed. The email and phone number are removed after the 30 days, or, if rent is still owed, when it is settled.
  - The privacy notice says this in simple Swahili and English. A lawyer decides how many years the records stay.
- A small history of important changes: the rent price, the home details and the phone number (added 1 January 2027).
- A nightly backup, one more browser protection (Permissions-Policy. The Content-Security-Policy is built), the old password or an email code before a password change, a yes from both the old and the new email address, a warning email when a password or email changes, and a second code at log in for owners. Belmont decided on 31 December 2026 to build these later. HANDOFF.md has the plan for each.
- Take the lock off the testers' log ins, and remove the sample people.
- Turn off the demo day in one place: app_day in private.settings. Empty means the real day in Dar es Salaam, for the app and the database.
- Choose an email service for password emails, add an "are you human" check, and send each visitor's real connection address to Supabase. HANDOFF.md has the details and costs.
- Register with the Personal Data Protection Commission. A 2024 guide lists TZS 100,000 for small organisations.
- Check the rules on storing tenants' data outside Tanzania.
- Have a Tanzanian lawyer check the contract text and signing inside the app, and that the contract matches the rent rules (paid time is protected, paid rent is not refundable, 3 days to pay and then late, and what someone pays who leaves while the rent is late), also for a home that cannot be lived in.
- Compare our contract with the form in Government Notice 427 of 2024. https://media.tanzlii.org/media/legislation/320015/source_file/fcc8fd49f31c73d0/tz-act-gn-2024-427-publication-document.pdf
- Ask TRA who sends the 10% rent tax for homes. The sources conflict.
- Replace the AI-made house photos with the owners' own photos.
- Check that an owner really owns a house before it goes on the public list.

## Open questions

- Which 5 owners will see the demo.
- How new owners sign up. Version 1 has no owner sign-up screen, so we create the demo owner accounts ourselves.
