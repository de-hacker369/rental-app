// Step 6: the server saved something, but its answer got lost. A part of its own, so each part stays short.
process.env.PART = "lost";
await import("./payments.mjs");
