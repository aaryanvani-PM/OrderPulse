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
  title: "OrderPulse — D2C Middleware, Webhook & GA4 Incident Debugger",
  description:
    "Self-hosted internal operations debugger for headless Indian D2C brands. Trace Storefront Checkout, Razorpay HMAC webhooks, WMS order allocation, and GA4 dataLayer schema validation with live payload replay and AI escalation tickets.",
  openGraph: {
    title: "OrderPulse — D2C Middleware, Webhook & GA4 Incident Debugger",
    description:
      "Live 4-stage pipeline debugger, Mini-Postman payload replay, GA4 funnel & SQL diagnostics, and evidence-backed partner escalation tickets for Indian D2C operations.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OrderPulse — D2C Middleware, Webhook & GA4 Incident Debugger",
    description:
      "Debug sale-day WMS 422s, GA4 purchase schema drops, and exchange 409 lock conflicts in real time.",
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
