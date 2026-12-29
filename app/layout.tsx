import type { Metadata } from "next";
import { Cinzel, Josefin_Sans } from "next/font/google";
import { resetLinkScript } from "@/lib/reset-link";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const cinzel = Cinzel({ subsets: ["latin"], weight: "700", variable: "--font-cinzel" });
const josefin = Josefin_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-josefin",
});

export const metadata: Metadata = {
  title: "Rental app",
  description: "A demo rental app that runs on fake data",
  // Keep the demo out of search engines until it is made public in step 12.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cinzel.variable} ${josefin.variable}`} suppressHydrationWarning>
      <head>
        {/* First of all: takes the secret part of a password reset link out of the address bar. */}
        <script dangerouslySetInnerHTML={{ __html: resetLinkScript }} />
        {/* Runs before anything is drawn, so no page flashes the wrong theme. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
