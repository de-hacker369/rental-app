// The sentences of the account pages, Help, the Privacy policy and the Terms of use, in one place.
// Each one is whole and never glued together from pieces, so a second list can hold them in Swahili.
// [words](place) is a link. The places are in components/with-links.tsx.
//
// Every sentence under "privacy" must be true. Before you change one, or change what the app keeps,
// look at the list in PROJECT.md ("Privacy policy, sentence by sentence").

export const sentences = {
  account: {
    yours: "Your account",
    guest: "Account",
    notLoggedIn: "You are not logged in",
    noAccount: "You can look at homes without an account.",
    logIn: "Log in",
    logOut: "Log out",
    owner: "Property owner",
    tenant: "Tenant",
    tenantOf: (place: string) => `Tenant, ${place}`,
    edit: "Edit",
    details: "Your details",
    ownerDetails: "Your tenants can see these",
    tenantDetails: "The owner of your home can see these",
    app: "App",
    help: "Help",
    rules: "Privacy and terms",
    privacy: "Privacy policy",
    terms: "Terms of use",
    newTab: "Opens in a new tab",
    remove: "Delete account",
    later: "Coming in version 2",
    back: "Back to Account",
  },

  /** At the bottom of the log in page and of the guest pages on a computer. */
  bottom: {
    logIn: "[Privacy policy](privacy) and [Terms of use](terms)",
    label: "Help, privacy and terms",
  },

  agree: "I agree to the [Terms of use](terms) and the [Privacy policy](privacy).",

  help: {
    title: "Help",
    about: "The most common questions",
    guest: [
      { question: "How do I visit a home?", answer: "Open the home and tap \"Ask to visit\". Choose a day and a time. You get a private link. The owner's answer shows there." },
      { question: "How do I apply?", answer: "Visit the home first. After the owner accepts your visit, tap \"Apply for this home\" on your private link. An owner can also send you an invite link." },
      { question: "Do I need an account?", answer: "Not to look at homes or to visit one. You make an account when you apply." },
    ],
    tenant: [
      { question: "How do I pay?", answer: "Pay the owner first, for example with M-Pesa. Then tap \"Add a payment\" on My rent and send it to the owner." },
      { question: "What does \"to confirm\" mean?", answer: "You sent the payment, and the owner has not answered yet. After the owner confirms it, you get a receipt." },
      { question: "When is my rent late?", answer: "On the fourth day after your paid time ends. The first 3 days are not late." },
      { question: "What if the owner did not get my payment?", answer: "You see \"Not received\" and the owner's reason. Fix what is wrong, then tap \"Send the payment again\"." },
      { question: "How do I tell the owner that I leave?", answer: "Open Contract and tap \"I want to leave\". Choose your last day." },
    ],
    owner: [
      { question: "How do I confirm a payment?", answer: "First check that you have the money. Then open the payment and hold \"Confirm\" for 1 second, or tap it once." },
      { question: "How do I correct a mistake?", answer: "Open the payment and tap \"Correct this payment\". You can do it once, with a reason. Your tenant sees both." },
      { question: "What do I do when a tenant moves out?", answer: "Open Rent, then the tenant. Tap the button that says \"moved out\" and choose the day. You can undo it for 7 days." },
      { question: "How do I invite a tenant?", answer: "Open an empty home and tap \"Make an invite link\". Send the link to one person." },
    ],
  },

  sample: "Sample. No lawyer has checked this text.",

  privacy: {
    title: "Privacy policy",
    cards: [
      {
        title: "What we keep",
        lines: [
          "Your name, phone number and email.",
          "Your homes, rent, payments, receipts and contracts.",
          "An owner's costs.",
          "If you ask to visit a home: your name, your phone number, and the day and time.",
          "If you apply for a home: your move-in day and how many people move in.",
          "When a tenant stays or leaves: the tenant's answer, the last day and the reason.",
        ],
      },
      {
        title: "Who can see it",
        lines: [
          "An owner and a tenant see only what belongs to their own home.",
          "When you ask to visit a home, its owner sees your name and phone number.",
          "When you apply for a home, its owner sees your name and phone number.",
          "When an owner accepts a visit, the guest sees the owner's name, phone number and the place on the map.",
          "Everyone can see the homes on the public list.",
          "The people who run the app can see what is saved, but not your password.",
          "Nobody sees your password.",
        ],
      },
      {
        title: "On your phone",
        lines: [
          "Your log in, until you log out.",
          "Light or dark, if you chose it.",
          "The private links of your last 5 visits.",
          "Until you close the tab: what you typed in a form (but never your password), the page to go back to, and a link to set a new password.",
          "Your browser also keeps copies of pictures, as it does for every website.",
        ],
      },
      {
        title: "Against misuse",
        lines: ["We count wrong log ins and visit requests. Your email, phone number and internet address are scrambled for this, and deleted after about a day."],
      },
      {
        title: "Where it is",
        lines: ["Supabase stores the data in Germany.", "Vercel runs the app."],
      },
      {
        title: "No trackers",
        lines: ["No ads, and nobody follows what you do here."],
      },
    ],
    other: "Read the [Terms of use](terms)",
  },

  terms: {
    title: "Terms of use",
    cards: [
      { title: "What the app does", lines: ["It keeps rent, payments and contracts in one place for owners and tenants."] },
      { title: "Money", lines: ["You pay the owner, not the app. The app only keeps the record."] },
      { title: "Your account", lines: ["One account is for one person. Keep your password to yourself."] },
      { title: "While we test", lines: ["This is a test version. Use made-up details only."] },
    ],
    other: "Read the [Privacy policy](privacy)",
  },
};
