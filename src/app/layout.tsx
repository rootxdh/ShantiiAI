import type { Metadata } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { LangProvider } from "@/i18n/lang-context";
import type { Lang } from "@/i18n/dictionaries";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "ShantiiAI — Yoga guidance that supports your health",
  description:
    "ShantiiAI maps your health concern to therapist-vetted yoga routines, with safety checks built in. Supports your wellbeing — does not replace medical care.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang: Lang = cookies().get("lang")?.value === "hi" ? "hi" : "en";
  return (
    <html lang={lang}>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <LangProvider lang={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
