// The public list with 0, 1 and 50 free homes. Practice copy only: it hides the sample homes for a moment and puts them back.
import { U, OUT, look, ok, run, sql } from "./tools.mjs";

const quiet = (words) => sql(`set session_replication_role = replica; ${words}; set session_replication_role = origin`);
const mine = "(select id from auth.users where email = 'zawadi@example.com')";
const away = "delete from units where id::text like 'ffff%'; delete from properties where id::text like 'ffff%'";
const id = (number) => `ffff0000-0000-4000-8000-${String(number).padStart(12, "0")}`;
const areas = ["Kawe", "Mwenge", "Ubungo", "Tabata", "Masaki", "Kimara", "Bunju", "Ilala"];

function addHomes(many) {
  quiet(
    Array.from({ length: many }, (_, i) => `insert into properties (id, owner_id, name, type, area) values ('${id(i)}', ${mine}, 'Home ${i + 1}', 'house', '${areas[i % areas.length]}, Dar es Salaam');
      insert into units (id, property_id, name, bedrooms, bathrooms, monthly_rent, months_per_payment, on_public_list) values ('${id(i)}', '${id(i)}', 'Whole house', ${1 + (i % 4)}, 1, ${100000 + i * 10000}, 3, true)`).join(";\n"),
  );
}

async function at(browser, name, words, not = []) {
  await Promise.all(
    [["phone", 390, 844], ["computer", 1440, 900]].map(async ([size, width, height]) => {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", colorScheme: process.env.THEME ?? "light" });
      const page = await context.newPage();
      page.errors = [];
      page.on("console", (message) => ["error", "warning"].includes(message.type()) && page.errors.push(message.text()));
      page.on("pageerror", (error) => page.errors.push(String(error)));
      for (const [i, path] of ["/", "/where", "/homes", "/homes?area=Kawe"].entries()) {
        await page.goto(U + path, { waitUntil: "networkidle" });
        const all = (await page.locator("main").innerText()).replaceAll("\u00a0", " ");
        ok(`${name}, ${path}, ${size}: the right words`, words[i].every((word) => all.includes(word)) && !not.some((word) => all.includes(word)), all.slice(0, 600));
        await look(page, `${name}, ${path}, ${size}`);
        await page.screenshot({ path: `${OUT}/free-${name.replaceAll(" ", "-")}-${i}-${size}.png` });
      }
      await context.close();
    }),
  );
}

async function free(browser) {
  const before = sql("select string_agg(id::text, ''',''' order by id) from units where on_public_list and id::text not like 'ffff%'");
  try {
    quiet(`${away}; update units set on_public_list = false where on_public_list`);
    await at(browser, "no homes", [["Find a home"], ["Nothing free today"], ["No homes are free today", "Nothing free here today"], ["No homes are free today"]], ["Infinity", "NaN", "undefined", "Tegeta"]);
    addHomes(1);
    await at(browser, "1 home", [["Find a home"], ["1 home, 100,000", "See all 1"], ["1 home free", "Home 1", "300,000 to move in"], ["Homes in Kawe", "1 home, from 100,000 a month"]], ["Infinity", "NaN", "undefined"]);
    quiet(away);
    addHomes(50);
    await at(browser, "50 homes", [["Find a home"], ["7 homes, from 100,000", "See all 50"], ["50 homes free", "Home 50"], ["Homes in Kawe", "7 homes, from 100,000 a month"]], ["Infinity", "NaN", "undefined"]);
  } finally {
    quiet(`${away}; update units set on_public_list = true where id in ('${before}')`);
  }
  ok("the sample homes are back on the list", sql("select string_agg(id::text, ''',''' order by id) from units where on_public_list") === before);
}

await run([free]);
