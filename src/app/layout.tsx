import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OrderPulse — Headless D2C Incident Debugger",
  description:
    "Traces stuck orders across Storefront, Payment, Middleware, WMS & GA4, exposes exact payload mismatches, replays fixed events, and drafts vendor escalation tickets.",
  openGraph: {
    title: "OrderPulse — Headless D2C Incident Debugger",
    description:
      "5-stage headless D2C debugger with live Next.js API routes, unescaped payload diffs, proportional GA4 funnel & SQL diagnostics, and Gemini-ready escalation tickets.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OrderPulse — Headless D2C Incident Debugger",
    description:
      "Debug 422 WMS SKU rejects, 400 GA4 revenue drops, and 409 stock oversells live.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8FAFC] text-slate-900 font-sans flex flex-col">
        {children}
      </body>
    </html>
  );
}
