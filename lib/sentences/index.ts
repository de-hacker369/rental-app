// Every sentence of the app stands in two lists: en (English) and sw (Swahili).
// Each one is whole and never glued together from pieces. When a part of it changes, it is a function.
// [words](place) is a link. The places are in components/with-links.tsx.
//
// tests/sentences.test.ts fails when one is missing in a language. After a change, run "npm run words".
// It writes docs/swahili-words.md, the list that Belmont corrects.

export { en } from "./en";
export { sw } from "./sw";
