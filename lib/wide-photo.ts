/** Wide versions of narrow photos, for the banner on a computer. Every other photo is its own wide version. */
const wide: Record<string, string> = { "/photos/tegeta-house.jpg": "/photos/tegeta-house-wide.jpg" };

export const widePhoto = (photo: string) => wide[photo] ?? photo;
