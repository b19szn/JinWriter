import type { Metadata } from "next";
import { Inter, Fraunces } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-display-src",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "JinWriter - Undetectable AI Writer",
  description:
    "Bypass Turnitin, GPTZero, and CopyLeaks with JinWriter's v5.2 AI Humanizing Engine.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="h-full bg-paper text-stone-900 font-sans">
        {children}
      </body>
    </html>
  );
}

