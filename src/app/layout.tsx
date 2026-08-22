import type { Metadata } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { Footer, Header } from "@/components/Header";
import "./globals.css";

const sans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Best Services BD",
    template: "%s · Best Services BD",
  },
  description:
    "Find and publish trusted local services across Bangladesh. OTP login, pricing plans, OCR catalogs, and bulk listing tools.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full`}>
      <body className="flex min-h-full flex-col antialiased">
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
