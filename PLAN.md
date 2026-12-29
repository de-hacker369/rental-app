# Build plan

Status: not started, in progress or done. One step at a time.

| Step | Work | Done when | Status |
|---|---|---|---|
| 1 | Create the Next.js project, Git repository, fonts and colours. Build the shared pieces: buttons, white card, glass card, form field, menu, month strip. Add press down, load to check and error shake to the shared buttons and fields. Connect the repository to a free Vercel account, after Belmont says yes, so each step gets a preview link. | The app runs, and one test page shows every piece matching Figma on a phone and a computer. The three animations work, and the movement stops when reduce motion is on. Belmont can open it on his phone from a preview link. | In progress |
| 2 | Write the rent calculation with tests: paid until, days late, amount owed. | All 5 tenants in PROJECT.md give the expected result. | Not started |
| 3 | Create the database tables, access rules for tables and files, and fake data. | The dashboard totals match PROJECT.md. Owner 2 gets nothing when he asks for owner 1's data, and Rehema cannot read Baraka's. A visitor asking the database directly cannot get a Google Maps link, a phone number or a receipt photo. | Not started |
| 4 | Log in, forgot password, new password, log out and the account page, with separate areas for owners and tenants. | A tenant who opens an owner's page is sent away. A wrong password shows a clear message. A reset link works once. | Not started |
| 5 | Owner dashboard, property page and add a property in 2 steps, with rooms, rent, photos, location and facts. The "Rent" button opens one list of all tenants: late first, then to confirm, then paid, with paid until, days late and amount owed. | The owner logs in, sees the correct figures and can add a property with 2 rooms and 2 photos. The Rent list shows Juma and Baraka first, then Rehema, then Asha and Neema, with the figures in PROJECT.md. | Not started |
| 6 | Tenant's rent page, record a payment with an optional receipt photo, a link for the owner to see that photo, hold to confirm or "Not received", receipt, empty and error messages. | Confirming Rehema's payment shows 31 March 2027 on both sides. "Not received" shows her the reason and lets her send it again. She cannot send a second payment while one is waiting. Letting go of Confirm early does nothing, and a normal tap asks "Are you sure?". | Not started |
| 7 | Public list, home details with facts, and full-screen photos that swipe. | A visitor who is not logged in sees Tegeta House and can swipe through its 4 photos. The Google Maps link and owner's phone are not in the page or its data. | Not started |
| 8 | Viewing requests with a private link and a "Copied" message, then applications and invite links, each with accept or decline. | Grace opens her link and sees waiting, accepted or declined. The exact location and Apply appear only after the owner accepts. After a decline she can choose another time. A used or expired invite is refused. | Not started |
| 9 | Contracts in Swahili: list, document, signing, tenant's page, print to PDF. | Accepting Daudi creates a contract. Each side signs with a "Sign" button. After both sign, nobody can edit it. Another tenant cannot open it. | Not started |
| 10 | Full check on a phone and a computer: empty pages, errors, slow internet, keyboard use. Compare all 36 screens with Figma. | The list of problems is empty or agreed as "later". | Not started |
| 11 | Make the demo public, after Belmont says yes. Until then it is only a preview. | The link works on another phone, and demo logins are ready for the owner and tenant. | Not started |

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
