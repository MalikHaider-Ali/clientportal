import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Public_Sans } from "next/font/google";
import { PRACTICE_NAME } from "@/lib/config";
import "./globals.css";

// next/font self-hosts these at build time: browsers never contact Google.
// It registers each family under its real name ("Public Sans", "Plus Jakarta
// Sans", "JetBrains Mono"), which is what the --font-sans / --font-display /
// --font-mono tokens in globals.css already reference.
const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  // Italic is used for typed signatures.
  style: ["normal", "italic"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const sans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: PRACTICE_NAME, template: `%s · ${PRACTICE_NAME}` },
  description: "Secure onboarding, document exchange and approvals for tax clients.",
  // A private portal: keep it out of search results.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${sans.variable} ${mono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
