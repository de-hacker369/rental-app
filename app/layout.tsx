import type { Metadata } from "next";
import { Cinzel, Josefin_Sans } from "next/font/google";
import { headers } from "next/headers";
import { LanguageProvider } from "@/components/language";
import { appName } from "@/lib/app-name";
import { getWords } from "@/lib/get-words";
import { resetLinkScript } from "@/lib/reset-link";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const cinzel = Cinzel({ subsets: ["latin"], weight: "700", variable: "--font-cinzel" });
const josefin = Josefin_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-josefin",
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getWords();
  return {
    title: { default: appName, template: `%s | ${appName}` },
    description: t.app.about,
    icons: { icon: { url: "/brand/app-icon-small.svg", type: "image/svg+xml" }, apple: "/brand/app-icon-180.png" },
    // Full screen from the home screen of an iPhone. Android reads app/manifest.ts.
    appleWebApp: { capable: true, title: appName, statusBarStyle: "default" },
    // Keep the demo out of search engines until it is made public in step 12.
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { language } = await getWords();
  // proxy.ts makes a new code for each page. The browser runs only scripts from our own address, or with this code.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang={language} className={`${cinzel.variable} ${josefin.variable}`} suppressHydrationWarning>
      <head>
        {/* First of all: takes the secret part of a password reset link out of the address bar. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: resetLinkScript }} />
        {/* Runs before anything is drawn, so no page flashes the wrong theme. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">
        <LanguageProvider language={language}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
