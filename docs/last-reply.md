# The visit form now uses the tenant's own name

The bug is fixed on the branch. Nothing is merged. The database did not change, and I did not touch your own property or the test accounts.

**The preview link:** https://rental-app-git-claude-gifted-johnson-g7rlin-noob-f6e0.vercel.app

## What was wrong
The form "Ask to visit" was built for guests only. It never looked at who was logged in, so Peter could type any name.

## How it works now

| Who | What they see | What the owner gets |
|---|---|---|
| A tenant who is logged in | Their name and phone number. They choose only the day and the time | The name and number from the account |
| A tenant without a phone number | The same, and one field for the phone number | That number. The account keeps it, so it is asked only once |
| A guest without an account | The same form as before | What the guest typed |
| "Choose another time" | Only the day and the time | The name of the first request, as before |

- **The server** (our program on the internet, not the phone) reads the name and number from the account. If someone sends another name straight to the server, it is ignored.
- **"Not you? Log out"** logs out and opens the same form again, with empty fields. The chosen day and time stay.
- A logged-in tenant has no tick box. They read "The owner sees your name and phone number", so they really choose only the day and the time.

## The other forms
- **Apply and invite links** already used the account's name. They now have "Not you? Log out" too. I also closed a small gap: another phone number sent straight to the server is ignored there as well.
- **"You already have a home here"**, on an invite link, also has "Not you? Log out". Before, someone who borrowed a phone was stuck there.
- **Logged out in another tab:** the form now says so and shows the empty fields.

## Pictures

| | Phone | Computer |
|---|---|---|
| Ask to visit, logged in | <img src="pictures/29-ask-logged-in-phone.jpg" width="220"> | <img src="pictures/29-ask-logged-in-computer.jpg" width="420"> |
| Ask to visit, no phone number yet | <img src="pictures/30-ask-no-phone-phone.jpg" width="220"> | <img src="pictures/30-ask-no-phone-computer.jpg" width="420"> |
| Apply, logged in | <img src="pictures/31-apply-logged-in-phone.jpg" width="220"> | <img src="pictures/31-apply-logged-in-computer.jpg" width="420"> |
| An invite, logged in | <img src="pictures/32-invite-logged-in-phone.jpg" width="220"> | <img src="pictures/32-invite-logged-in-computer.jpg" width="420"> |
| An invite, for someone who has a home | <img src="pictures/33-invite-has-home-phone.jpg" width="220"> | <img src="pictures/33-invite-has-home-computer.jpg" width="420"> |
| Dark | <img src="pictures/dark-ask-logged-in-phone.jpg" width="220"> | |

## Your phone test, as Peter
1. Log in as Peter. Open a free sample home where Peter has no request that waits. Tap "Ask to visit". You see Peter's name and phone number, and no name field.
2. Send it. Log in as the owner in the other tab. The visit is from Peter.
3. As Peter, open "Ask to visit" again and tap "Not you? Log out". The same form comes back, now empty, for a guest.

## What I tested
Everything was tested on the practice copy, and every check passes:
- 47 new checks: a logged-in tenant, another name sent straight to the server, no phone number, "Not you? Log out" on every form, and a guest.
- The new forms at all 8 widths, in light and dark.
- The whole app again. Two older checks first timed out. The one of the reset link passed when I ran it alone, so the computer was probably too busy. The one of the photos in "Edit property" was a mistake in the check itself, which I fixed. It then passed 3 times in a row.

I could not open the preview myself, because Vercel asks for its own log in. I also did not test on a real phone.

## Your decision about your own property
It stays on the public list. Your decision is written in the notes, and the step to switch it off is gone everywhere. I also removed the older reminder in PLAN.md to take your property out of Amina's account.

## One idea, not built
Someone can still ask to visit as a guest and later apply with an account that has another name. That is allowed, for example when a sister asks for her brother. I suggest one small line for the owner on the application: "Asked to visit as Grace". It costs nothing and needs no database change. I recommend it later, not before this merge.

After your test, tell me if I can merge.
