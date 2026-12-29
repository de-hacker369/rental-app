// Makes a photo like one from a phone: our sample photo with a phone name, a time and an exact place hidden inside.
import { readFileSync } from "node:fs";

/** The place is -6.78, 39.23 (made up). turn: 6 means the phone was held upright. */
export function phonePhoto(file = "public/photos/kitchen.jpg", turn = 1) {
  const text = (value) => Buffer.from(`${value}\0`);
  const words = { phone: text("SecretPhone"), time: text("2026:12:29 08:15:00") };
  const place = (degrees, minutes, seconds) => {
    const numbers = Buffer.alloc(24);
    [degrees, 1, minutes, 1, seconds, 1].forEach((n, i) => numbers.writeUInt32BE(n, i * 4));
    return numbers;
  };
  const row = (tag, type, count, value) => {
    const entry = Buffer.alloc(12);
    entry.writeUInt16BE(tag, 0);
    entry.writeUInt16BE(type, 2);
    entry.writeUInt32BE(count, 4);
    if (Buffer.isBuffer(value)) value.copy(entry, 8);
    else if (type === 3) entry.writeUInt16BE(value, 8);
    else entry.writeUInt32BE(value, 8);
    return entry;
  };
  const list = (rows) => {
    const size = Buffer.alloc(2);
    size.writeUInt16BE(rows.length);
    return Buffer.concat([size, ...rows, Buffer.alloc(4)]);
  };
  // The header is 8 bytes, the first list 54, the GPS list 54, then the values.
  const values = 8 + 54 + 54;
  const at = { phone: values, time: values + 12, lat: values + 32, lon: values + 56 };
  const exif = Buffer.concat([
    Buffer.from("Exif\0\0MM\0*\0\0\0\x08", "latin1"),
    list([row(0x010f, 2, 12, at.phone), row(0x0112, 3, 1, turn), row(0x0132, 2, 20, at.time), row(0x8825, 4, 1, 8 + 54)]),
    list([row(1, 2, 2, Buffer.from("S\0")), row(2, 5, 3, at.lat), row(3, 2, 2, Buffer.from("E\0")), row(4, 5, 3, at.lon)]),
    words.phone, words.time, place(6, 46, 48), place(39, 13, 48),
  ]);
  const part = (marker, body) => Buffer.concat([Buffer.from([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255]), body]);
  const photo = readFileSync(file);
  return Buffer.concat([photo.subarray(0, 2), part(0xe1, exif), part(0xfe, Buffer.from("SecretComment")), photo.subarray(2), Buffer.from("SecretVideoAfterThePhoto")]);
}

/** The names of everything in the file that is not the picture. */
export function hiddenIn(file) {
  const found = [];
  for (let at = 2; at < file.length && file[at] === 0xff && file[at + 1] !== 0xda; at += 2 + file.readUInt16BE(at + 2)) {
    const marker = file[at + 1];
    if ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) found.push(marker.toString(16));
  }
  if (/Exif|Secret|GPS|http:\/\/ns\.adobe/.test(file.toString("latin1"))) found.push("words");
  return found;
}
