import "server-only";
import type { NextRequest } from "next/server";
import { cleanJpeg, MAX_PHOTO_BYTES } from "./photo";

export const photoAnswer = (status: number, body: { path: string } | { problem: string }) => Response.json(body, { status });

/** Another website cannot send photos for someone who is logged in here. */
export const fromOurPages = (request: NextRequest) => ["same-origin", null].includes(request.headers.get("sec-fetch-site"));

/** Takes the photo out of the request, without anything hidden in it. Or gives the answer that says what is wrong. */
export async function readPhoto(request: NextRequest): Promise<Uint8Array | Response> {
  if (Number(request.headers.get("content-length") ?? Infinity) > MAX_PHOTO_BYTES) return photoAnswer(413, { problem: "big" });
  const sent = new Uint8Array(await request.arrayBuffer());
  if (sent.length > MAX_PHOTO_BYTES) return photoAnswer(413, { problem: "big" });
  return cleanJpeg(sent) ?? photoAnswer(415, { problem: "photo" });
}
