// Two people at the same moment. The checks are in signing.mjs.
process.env.ONLY = "sameMoment";
await import("./signing.mjs");
