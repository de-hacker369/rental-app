import type { shared as english } from "../en/shared";

export const shared: typeof english = {
  /** What a search engine or a shared link shows. The slogan stays in English. */
  app: {
    about: "Where Comfort Meets Home. Programu ya majaribio yenye taarifa za mfano.",
  },

  language: {
    change: (other) => `Badilisha kuwa ${other}`,
    failed: "Lugha haijabadilika. Angalia intaneti yako, kisha ujaribu tena.",
  },

  menu: {
    main: "Menyu kuu",
    homes: "Nyumba",
    myRent: "Kodi yangu",
    myHomes: "Nyumba zangu",
    myHome: "Nyumba yangu",
    contract: "Mkataba",
    account: "Akaunti",
    yourHome: "Nyumba yako",
    lookAround: "Tazama nyingine",
    tenantAccount: "Akaunti ya mpangaji",
    logIn: "Ingia",
    yourOwner: "Mwenye nyumba wako",
  },

  common: {
    back: "Rudi",
    call: "Piga simu",
    loading: "Inafunguka",
    show: "Onyesha",
    hide: "Ficha",
    rightFormat: "Umeandika vizuri",
    sure: "Una uhakika?",
    cancel: "Ghairi",
    copy: "Nakili",
    copied: "Imenakiliwa",
    notCopied: "Haijanakiliwa",
    notCopiedMap: "Haijanakiliwa. Fungua ramani na uitume kutoka hapo",
    notCopiedBelow: "Haijanakiliwa. Tumia kitufe cha hapo chini",
    dark: "Badilisha kuwa giza",
    light: "Badilisha kuwa mwanga",
    print: "Chapisha au hifadhi kama PDF",
    printHelpTitle: "Hakuna kilichofunguka?",
    printHelp: "Baadhi ya simu haziwezi kuchapisha kutoka kwenye programu iliyo kwenye skrini ya mwanzo. Nakili kiungo hiki na ukifungue kwenye Safari au Chrome. Ingia hapo, fungua mkataba na ubonyeze kitufe hiki tena.",
  },

  details: {
    name: "Jina",
    phone: "Namba ya simu",
    save: "Hifadhi mabadiliko",
    saving: "Inahifadhi",
    saved: "Imehifadhiwa",
    internet: "Haijahifadhiwa. Angalia intaneti yako, kisha ujaribu tena.",
    server: "Haijahifadhiwa. Kosa ni letu, si lako. Jaribu tena baada ya dakika chache.",
    loggedOut: "Haijahifadhiwa, kwa sababu umetoka kwenye akaunti. Fungua ukurasa huu tena ili uingie.",
  },

  you: {
    title: "Akaunti yako",
    notYou: "Si wewe? Toka",
    leaving: "Unatoka",
    failed: "Bado umeingia kwenye akaunti. Angalia intaneti yako, kisha ujaribu tena.",
  },

  checks: {
    email: "Andika barua pepe yako",
    emailForm: "Andika kama name@example.com",
    password: "Andika nenosiri lako",
    newPassword: "Andika nenosiri jipya",
    passwordShort: (more) => `Ongeza herufi ${more}. Tumia angalau herufi 10`,
    passwordLong: "Fupisha, lisizidi herufi 72",
    again: "Andika nenosiri lilelile tena",
    notSame: "Manenosiri mawili hayafanani",
    name: "Andika jina lako",
    nameLong: "Fupisha, lisizidi herufi 100",
    phone: "Andika namba yako ya simu",
    phoneForm: "Andika kama 0700 000 000",
    day: "Chagua siku",
    dayFrom: (day) => `Chagua ${day} au baada ya hapo`,
    dayUntil: (day) => `Chagua ${day} au kabla ya hapo`,
    people: "Watu wangapi?",
    peopleNumber: "Andika namba kuanzia 1 hadi 50",
    tick: "Weka tiki hapa kwanza",
  },
};
