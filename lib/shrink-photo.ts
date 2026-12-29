// Runs in the browser. Draws the photo again, smaller, so it saves on slow internet.
// The new file holds only the picture: no place, no time and no phone name. The server checks this again.

const LONGEST_SIDE = 2000;
const GOOD_SIZE = 1_500_000;

/** Throws when the browser cannot open the file as a photo. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const address = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = address;
    await image.decode(); // the browser also turns the photo the right way up
    const scale = Math.min(1, LONGEST_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const pen = canvas.getContext("2d");
    if (!pen) throw new Error("No canvas");
    pen.fillStyle = "white"; // a see-through picture gets a white background, not black
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.imageSmoothingQuality = "high";
    pen.drawImage(image, 0, 0, canvas.width, canvas.height);

    let photo: Blob | null = null;
    for (const quality of [0.82, 0.7, 0.55, 0.4]) {
      photo = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
      if (photo && photo.size <= GOOD_SIZE) break;
    }
    canvas.width = canvas.height = 0; // gives the memory back, phones have little
    if (!photo) throw new Error("No photo");
    return photo;
  } finally {
    URL.revokeObjectURL(address);
  }
}
