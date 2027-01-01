import type { account as english } from "../en/account";

export const account: typeof english = {
  account: {
    yours: "Akaunti yako",
    guest: "Akaunti",
    notLoggedIn: "Hujaingia kwenye akaunti",
    noAccount: "Unaweza kuangalia nyumba bila akaunti.",
    logIn: "Ingia",
    logOut: "Toka",
    owner: "Mwenye nyumba",
    tenant: "Mpangaji",
    tenantOf: (place) => `Mpangaji, ${place}`,
    edit: "Badilisha",
    details: "Taarifa zako",
    ownerDetails: "Wapangaji wako wanaweza kuona taarifa hizi",
    tenantDetails: "Mwenye nyumba wako anaweza kuona taarifa hizi",
    app: "Programu",
    language: "Lugha",
    help: "Msaada",
    rules: "Faragha na masharti",
    privacy: "Sera ya faragha",
    terms: "Masharti ya matumizi",
    newTab: "Inafunguka kwenye ukurasa mpya",
    remove: "Futa akaunti",
    later: "Inakuja kwenye toleo la 2",
    back: "Rudi kwenye Akaunti",
  },

  bottom: {
    logIn: "[Sera ya faragha](privacy) na [Masharti ya matumizi](terms)",
    label: "Msaada, faragha na masharti",
  },

  agree: "Ninakubali [Masharti ya matumizi](terms) na [Sera ya faragha](privacy).",

  help: {
    title: "Msaada",
    about: "Maswali yanayoulizwa sana",
    guest: [
      { question: "Ninaombaje kuona nyumba?", answer: "Fungua nyumba kisha bonyeza \"Omba kuona nyumba\". Chagua siku na saa. Utapata kiungo chako cha siri. Jibu la mwenye nyumba litaonekana hapo." },
      { question: "Ninaombaje kupanga?", answer: "Kwanza nenda kuiona nyumba. Mwenye nyumba akikubali ombi lako la kuiona, bonyeza \"Omba kupanga nyumba hii\" kwenye kiungo chako cha siri. Mwenye nyumba pia anaweza kukutumia kiungo cha mwaliko." },
      { question: "Je, ninahitaji akaunti?", answer: "Huhitaji akaunti kuangalia nyumba au kwenda kuiona. Unafungua akaunti unapoomba kupanga." },
    ],
    tenant: [
      { question: "Ninalipaje?", answer: "Kwanza mlipe mwenye nyumba, kwa mfano kwa M-Pesa. Kisha bonyeza \"Ongeza malipo\" kwenye Kodi yangu na umtumie mwenye nyumba." },
      { question: "\"Inasubiri kuthibitishwa\" maana yake nini?", answer: "Umetuma malipo, na mwenye nyumba bado hajajibu. Akithibitisha, utapata risiti." },
      { question: "Kodi yangu inachelewa lini?", answer: "Siku ya nne baada ya muda uliolipia kuisha. Siku 3 za kwanza hazihesabiwi kama kuchelewa." },
      { question: "Je, kama mwenye nyumba hakupata malipo yangu?", answer: "Utaona \"Haijapokelewa\" na sababu ya mwenye nyumba. Rekebisha kosa, kisha bonyeza \"Tuma malipo tena\"." },
      { question: "Ninamwambiaje mwenye nyumba kuwa nahama?", answer: "Fungua Mkataba kisha bonyeza \"Nataka kuhama\". Chagua siku yako ya mwisho." },
    ],
    owner: [
      { question: "Ninathibitishaje malipo?", answer: "Kwanza hakikisha umepata pesa. Kisha fungua malipo na ushikilie \"Thibitisha\" kwa sekunde 1, au ubonyeze mara moja." },
      { question: "Ninasahihishaje kosa?", answer: "Fungua malipo kisha bonyeza \"Sahihisha malipo haya\". Unaweza kufanya hivyo mara moja tu, na lazima uandike sababu. Mpangaji wako ataona yote mawili." },
      { question: "Nifanye nini mpangaji akihama?", answer: "Fungua Kodi, kisha mpangaji. Bonyeza kitufe chenye neno \"amehama\" na uchague siku. Unaweza kutengua ndani ya siku 7." },
      { question: "Ninamwalikaje mpangaji?", answer: "Fungua nyumba iliyo wazi kisha bonyeza \"Tengeneza kiungo cha mwaliko\". Mtumie mtu mmoja tu kiungo hicho." },
    ],
  },

  sample: "Mfano tu. Hakuna mwanasheria aliyekagua maandishi haya.",

  privacy: {
    title: "Sera ya faragha",
    cards: [
      {
        title: "Tunachohifadhi",
        lines: [
          "Jina lako, namba ya simu na barua pepe.",
          "Nyumba zako, kodi, malipo, risiti na mikataba.",
          "Gharama za mwenye nyumba.",
          "Ukiomba kuona nyumba: jina lako, namba yako ya simu, na siku na saa.",
          "Ukiomba kupanga nyumba: siku ya kuhamia na idadi ya watu watakaohamia.",
          "Mpangaji akiendelea kukaa au akihama: jibu lake, siku ya mwisho na sababu.",
        ],
      },
      {
        title: "Nani anaweza kuona",
        lines: [
          "Mwenye nyumba na mpangaji wanaona tu taarifa za nyumba yao.",
          "Ukiomba kuona nyumba, mwenye nyumba huyo anaona jina lako na namba yako ya simu.",
          "Ukiomba kupanga nyumba, mwenye nyumba huyo anaona jina lako na namba yako ya simu.",
          "Mwenye nyumba akikubali ombi la kuona nyumba, mgeni anaona jina la mwenye nyumba, namba yake ya simu na mahali nyumba ilipo kwenye ramani.",
          "Kila mtu anaweza kuona nyumba zilizo kwenye orodha ya wazi.",
          "Watu wanaoendesha programu hii wanaweza kuona kilichohifadhiwa, lakini si nenosiri lako.",
          "Hakuna anayeona nenosiri lako.",
        ],
      },
      {
        title: "Kwenye simu yako",
        lines: [
          "Kuingia kwako kwenye akaunti, hadi utakapotoka.",
          "Mwanga au giza, kama ulichagua.",
          "Lugha yako, kama uliichagua.",
          "Viungo vya siri vya maombi yako 5 ya mwisho ya kuona nyumba.",
          "Hadi utakapofunga ukurasa: ulichoandika kwenye fomu (lakini kamwe si nenosiri lako), ukurasa wa kurudi, na kiungo cha kuweka nenosiri jipya.",
          "Kivinjari chako pia kinahifadhi nakala za picha, kama kinavyofanya kwa kila tovuti.",
        ],
      },
      {
        title: "Kuzuia matumizi mabaya",
        lines: ["Tunahesabu majaribio ya kuingia yaliyokosewa na maombi ya kuona nyumba. Kwa ajili hiyo barua pepe yako, namba ya simu na anwani ya intaneti hufichwa kwa msimbo, na hufutwa baada ya siku moja hivi."],
      },
      {
        title: "Taarifa ziko wapi",
        lines: ["Supabase inahifadhi taarifa nchini Ujerumani.", "Vercel inaendesha programu."],
      },
      {
        title: "Hakuna ufuatiliaji",
        lines: ["Hakuna matangazo, na hakuna anayefuatilia unachofanya hapa."],
      },
    ],
    other: "Soma [Masharti ya matumizi](terms)",
  },

  terms: {
    title: "Masharti ya matumizi",
    cards: [
      { title: "Programu inafanya nini", lines: ["Inaweka kodi, malipo na mikataba mahali pamoja kwa wenye nyumba na wapangaji."] },
      { title: "Pesa", lines: ["Unamlipa mwenye nyumba, si programu. Programu inatunza kumbukumbu tu."] },
      { title: "Akaunti yako", lines: ["Akaunti moja ni ya mtu mmoja. Usimpe mtu nenosiri lako."] },
      { title: "Wakati wa majaribio", lines: ["Hili ni toleo la majaribio. Tumia taarifa za kubuni tu."] },
    ],
    other: "Soma [Sera ya faragha](privacy)",
  },
};
