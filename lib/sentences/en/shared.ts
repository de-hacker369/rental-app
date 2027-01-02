// Words that stand on many pages: the menus, buttons, messages, and what is wrong in a form.

export const shared = {
  /** What a search engine or a shared link shows. The slogan stays in English. */
  app: {
    about: "Where Comfort Meets Home. A demo that runs on fake data.",
  },

  language: {
    change: (other: string) => `Change to ${other}`,
    failed: "The language did not change. Check your internet, then try again.",
  },

  menu: {
    main: "Main menu",
    homes: "Homes",
    myRent: "My rent",
    myHomes: "My homes",
    myHome: "My home",
    contract: "Contract",
    account: "Account",
    yourHome: "Your home",
    lookAround: "Look around",
    tenantAccount: "Tenant account",
    logIn: "Log in",
    yourOwner: "Your owner",
  },

  common: {
    back: "Back",
    call: "Call",
    loading: "Loading",
    show: "Show",
    hide: "Hide",
    rightFormat: "Right format",
    sure: "Are you sure?",
    cancel: "Cancel",
    copy: "Copy",
    copied: "Copied",
    notCopied: "Not copied",
    notCopiedMap: "Not copied. Open the map and share it there",
    notCopiedBelow: "Not copied. Use the button below",
    dark: "Change to dark",
    light: "Change to light",
    print: "Print or save as PDF",
    printHelpTitle: "Did nothing open?",
    printHelp: "Some phones cannot print from the home screen app. Copy this link and open it in Safari or Chrome. Log in there, open the contract and tap the same button.",
  },

  details: {
    name: "Name",
    phone: "Phone number",
    save: "Save changes",
    saving: "Saving",
    saved: "Saved",
    internet: "Not saved. Check your internet, then try again.",
    server: "Not saved. This is our fault, not yours. Try again in a few minutes.",
    loggedOut: "Not saved, because you are logged out. Open this page again to log in.",
  },

  you: {
    title: "Your account",
    notYou: "Not you? Log out",
    leaving: "Logging out",
    failed: "You are still logged in. Check your internet, then try again.",
  },

  checks: {
    email: "Type your email",
    emailForm: "Write it like name@example.com",
    password: "Type your password",
    newPassword: "Type a new password",
    passwordShort: (more: number) => `Add ${more} more. Use at least 10 characters`,
    passwordLong: "Make it shorter, 72 characters at most",
    again: "Type the same password again",
    notSame: "The two passwords are not the same",
    name: "Type your name",
    nameLong: "Make it shorter, 100 letters at most",
    phone: "Type your phone number",
    phoneForm: "Write it like 0700 000 000",
    day: "Choose a day",
    dayFrom: (day: string) => `Choose ${day} or later`,
    dayUntil: (day: string) => `Choose ${day} or earlier`,
    people: "How many people?",
    peopleNumber: "Type a number from 1 to 50",
    tick: "Tick this first",
  },
};
