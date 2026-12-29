import { ButtonLink } from "@/components/button";
import { Logo } from "@/components/logo";
import { ThemeSwitch } from "@/components/theme-switch";

/** A short front page. The welcome page replaces it in step 7. */
export default function FrontPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[448px] flex-col items-center justify-center gap-8 px-4 py-8">
      <h1>
        <Logo part="whole" width={340} alt="Prime Rentals. Where Comfort Meets Home" className="h-auto max-w-full" />
      </h1>
      <ButtonLink href="/log-in">Log in</ButtonLink>
      <ThemeSwitch />
    </main>
  );
}
