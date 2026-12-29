# Build plan

Status: not started, in progress or done. One step at a time.

| Step | Work | Done when | Status |
|---|---|---|---|
| 1 | Create the Next.js project, Git repository, fonts and colours. Build the shared pieces: buttons, white card, glass card, form field, menu, month strip. Add press down, load to check and error shake to the shared buttons and fields. Connect the repository to a free Vercel account, after Belmont says yes, so each step gets a preview link. | The app runs, and one test page shows every piece matching Figma on a phone and a computer. The three animations work, and the movement stops when reduce motion is on. Belmont can open it on his phone from a preview link. | Done |
| 2 | Write the rent calculation with tests: paid until, days late, amount owed. | All 5 tenants in PROJECT.md give the expected result. Rent keeps counting after the contract's end date, stops at move-out, is never below 0 and does not change with the time zone. A correction replaces the payment it corrects. | Done |
| 3 | Create the database tables, access rules for tables and files, and fake data, including costs, move-out details, past tenants and two years of fake costs. | The dashboard totals match PROJECT.md. Owner 2 gets nothing when he asks for owner 1's data, and Rehema cannot read Baraka's. A visitor asking the database directly cannot get a Google Maps link, a phone number or a receipt photo. A tenant or visitor asking for costs gets nothing, and owner 2 cannot read owner 1's costs. Joyce, who moved out, can read her old receipts and contract but cannot add a payment. | Not started |
| 4 | Log in, forgot password, new password, log out and the account page, with separate areas for owners and tenants. Show / hide password with an eye that opens and closes. | A tenant who opens an owner's page is sent away. A wrong password shows a clear message. A reset link works once. | Not started |
| 5 | Owner dashboard, property page and add a property in 2 steps, with rooms, rent, photos, location and facts. The "Rent" button opens one list of all tenants: anyone who owes money first, even with 0 days late, then to confirm, then paid, with paid until, days late and amount owed. From this step on, every page shows soft grey shapes while it loads. | The owner logs in, sees the correct figures and can add a property with 2 rooms and 2 photos. The Rent list shows Juma and Baraka first, then Rehema, then Asha and Neema, with the figures in PROJECT.md. A tenant who owes money after a part payment is at the top, with words such as "Part paid, owes 650,000". | Not started |
| 6 | Tenant's rent page, record a payment with an optional receipt photo, a link for the owner to see that photo, hold to confirm or "Not received", receipt, empty and error messages. The arrow on the receipt photo upload moves up while it uploads and stops when it finishes. | Confirming Rehema's payment shows 31 March 2027 on both sides. "Not received" shows her the reason and lets her send it again. She cannot send a second payment while one is waiting. Letting go of Confirm early does nothing, and a normal tap asks "Are you sure?". | Not started |
| 7 | Public list, home details with facts, and full-screen photos that swipe. | A visitor who is not logged in sees Tegeta House and can swipe through its 4 photos. The Google Maps link and owner's phone are not in the page or its data. | Not started |
| 8 | Viewing requests with a private link and a "Copied" message, then applications and invite links, each with accept or decline. The pin on the exact location drops once when it first appears. | Grace opens her link and sees waiting, accepted or declined. The exact location and Apply appear only after the owner accepts. After a decline she can choose another time. A used or expired invite is refused. | Not started |
| 9 | Contracts in Swahili: list, document, signing, tenant's page, print to PDF. Moved out: the owner ends a tenancy with a date and a reason, and the dashboard asks "Has [name] moved out?" when a contract's end date has passed. "Still living here" keeps the same terms and asks again after 30 days. The owner can record old rent paid after move-out, and rent paid ahead shows as an unused amount. Show Belmont a picture of each moved out screen before building it. | Accepting Daudi creates a contract. Each side signs with a "Sign" button. After both sign, nobody can edit it. Another tenant cannot open it. After the owner marks a tenant as moved out, the tenant sees the date and reason, can still read receipts and the contract, and cannot add a payment. Unpaid rent stays on record, a payment the owner records after move-out shows on both sides, and the home can be listed again. With the demo date set to 19 March 2027, the dashboard asks whether Juma has moved out, and nothing closes by itself. | Not started |
| 10 | Money page, for the owner only, opened from the dashboard: record, correct and delete costs, then see rent, costs, profit and empty months for each property for 3, 6 or 12 months, side by side, with up or down against the period before. Rent is spread over the months it covers and split by days when it starts mid-month, money received is shown separately, and results are explained in plain words. Show Belmont a picture of each screen before building it. | The figures match a hand calculation from the fake data for 3, 6 and 12 months. A payment that is not confirmed changes nothing. A home with no rent in the period, such as Tegeta House for 3 months, shows a clear sentence and no broken percentage. A tenant who opens the page or asks the database for costs gets nothing. | Not started |
| 11 | Full check on a phone and a computer: empty pages, errors, slow internet, keyboard use. Compare all 36 screens with Figma, and the moved out and Money screens with the pictures Belmont approved. | The list of problems is empty or agreed as "later". | Not started |
| 12 | Make the demo public, after Belmont says yes. Until then it is only a preview. | The link works on another phone, and demo logins are ready for the owner and tenant. | Not started |

## Showing it to owners

Show the demo to 5 owners. Before opening the app, ask:

1. How did you find out the last time a tenant was late?
2. Where do you write down rent payments today? Can you show me?
3. When did you last disagree with a tenant about a payment, and what happened?
4. How did you find your last tenant, and what did it cost you?
5. Have you paid for anything that helps you manage your houses?

Write down what they say, then decide whether to continue. Ask them to report problems on WhatsApp.

## After version 1

- Write down what went well and what went wrong.
- Decide on Replit and on paying for real use.
- Try WeInc and compare it with our own design.
