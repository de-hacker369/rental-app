import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { PageTitle } from "@/components/page-title";
import { ThemeButton } from "@/components/theme-switch";
import { Effects } from "./effects";
import "./movement.css";

// A preview for Belmont of "Movement on the guest pages". No page links to it, and it never opens on the live address.
// It is in English only, like the page with the shared pieces, and it goes away when the movement is built.

export const metadata: Metadata = { title: "Movement preview", robots: { index: false } };

export default async function MovementPreview() {
  await connection(); // so the server looks at the setting on each visit
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main className="mx-auto flex max-w-[560px] flex-col gap-4 px-4 pt-8 pb-16 sm:max-w-[820px] sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <PageTitle title="Movement preview">Four effects for the guest pages, with sample homes. Nothing here is in the app yet.</PageTitle>
        <ThemeButton />
      </div>
      <Effects />
    </main>
  );
}
