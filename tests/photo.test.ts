import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { cleanJpeg } from "../lib/photo";
import { hiddenIn, phonePhoto } from "./phone-photo.mjs";

describe("nothing hidden stays in a photo", () => {
  test("the test photo really has a place, a phone name and a comment inside", () => {
    expect(hiddenIn(phonePhoto())).toEqual(["e1", "fe", "words"]);
  });

  test("the place, phone, comment and video are gone, and the picture is the same", () => {
    const clean = Buffer.from(cleanJpeg(phonePhoto())!);
    expect(hiddenIn(clean)).toEqual([]);
    expect(clean).toEqual(Buffer.from(cleanJpeg(readFileSync("public/photos/kitchen.jpg"))!));
  });

  test.each(readdirSync("public/photos"))("%s stays whole, and cleaning twice changes nothing", (name) => {
    const once = cleanJpeg(readFileSync(`public/photos/${name}`))!;
    expect(once.length).toBeGreaterThan(50_000);
    expect(cleanJpeg(once)).toEqual(once);
  });

  test("files that are not a whole JPEG are refused", () => {
    const photo = readFileSync("public/photos/kitchen.jpg");
    for (const file of [Buffer.from(""), Buffer.from("<svg onload=alert(1)>"), Buffer.from("\x89PNG\r\n"), photo.subarray(0, 5000), Buffer.from([0xff, 0xd8, 0xff, 0xd9]), Buffer.from([0xff, 0xd8])]) {
      expect(cleanJpeg(file)).toBeNull();
    }
  });
});
