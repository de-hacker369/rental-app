// Takes everything out of a photo file except the picture itself.
// A phone writes the place, the time and its own name inside the file, and house photos are public.

/** After this, the server says no. Vercel accepts at most 4.5 MB in one request, and Supabase 5 MB. */
export const MAX_PHOTO_BYTES = 4_000_000;
export const MAX_PHOTOS = 12;

/** Reads a JPEG and keeps only the parts needed to draw it. Gives null when it is not a whole JPEG. */
export function cleanJpeg(file: Uint8Array): Uint8Array | null {
  if (file[0] !== 0xff || file[1] !== 0xd8) return null;
  const keep = [file.subarray(0, 2)];
  let at = 2;
  let hasPicture = false;
  let hasSize = false;

  while (at < file.length) {
    if (file[at] !== 0xff) return null;
    while (file[at + 1] === 0xff) at++; // extra filling is allowed before a marker
    const marker = file[at + 1];
    if (marker === undefined) return null;

    if (marker === 0xd9) {
      if (!hasPicture || !hasSize) return null;
      keep.push(Uint8Array.of(0xff, 0xd9)); // anything after the end, such as a video or a second picture, is left out
      return join(keep);
    }

    const length = (file[at + 2] << 8) | file[at + 3];
    const end = at + 2 + length;
    if (!(length >= 2) || end > file.length) return null;

    const isSize = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSize) {
      const height = (file[at + 5] << 8) | file[at + 6];
      const width = (file[at + 7] << 8) | file[at + 8];
      if (!height || !width || height > 5000 || width > 5000) return null;
      hasSize = true;
    }
    // Tables, sizes and the start of the picture. Notes, places, previews and comments are not in this list.
    if (isSize || marker === 0xc4 || marker === 0xdb || marker === 0xdd || marker === 0xda) keep.push(file.subarray(at, end));
    else if (!(marker >= 0xe0 && marker <= 0xef) && marker !== 0xfe) return null;
    at = end;

    if (marker === 0xda) {
      hasPicture = true;
      const from = at;
      // The picture runs until the next marker. FF00 and FFD0 to FFD7 are a part of the picture.
      while (at < file.length && !(file[at] === 0xff && file[at + 1] !== 0 && !(file[at + 1] >= 0xd0 && file[at + 1] <= 0xd7))) at++;
      keep.push(file.subarray(from, at));
    }
  }
  return null;
}

function join(parts: Uint8Array[]) {
  const whole = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}
