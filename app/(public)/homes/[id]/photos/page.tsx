import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getWords } from "@/lib/get-words";
import { isId } from "@/lib/payment";
import { getListings } from "@/lib/public-homes";
import { PhotoViewer } from "./photo-viewer";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return { title: t.photos.page };
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ room?: string; at?: string }> };

export default async function Photos({ params, searchParams }: Props) {
  const [{ id }, { room, at }] = await Promise.all([params, searchParams]);
  const here = isId(id) ? await getListings(id) : [];
  const home = here.find((one) => one.id === room) ?? here[0];
  if (!home?.photos.length) redirect(isId(id) ? `/homes/${id}` : "/homes");
  const first = Math.min(Math.max(Math.trunc(Number(at)) || 1, 1), home.photos.length) - 1;
  return <PhotoViewer name={home.name} photos={home.photos} first={first} back={`/homes/${id}?room=${home.id}`} />;
}
