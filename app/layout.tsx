import type { Metadata } from "next";
import {
  Noto_Naskh_Arabic,
  Noto_Nastaliq_Urdu,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const notoNaskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-naskh",
  display: "swap",
});

const notoUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-noto-urdu",
  display: "swap",
});

export const metadata: Metadata = {
  title: "مستری منشی | Mistri Munshi",
  description:
    "کراچی کے کاریگروں کیلئے آواز سے بل، رسید اور ادھار کھاتہ / Voice-first job card, invoice & udhar tracker for Karachi technicians",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ur" dir="rtl" className="h-full">
      <body
        className={`${plusJakarta.variable} ${notoNaskh.variable} ${notoUrdu.variable} font-sans antialiased min-h-full flex flex-col text-slate-900 overflow-x-hidden selection:bg-teal-100 selection:text-teal-900`}
      >
        <Toaster position="top-center" richColors theme="light" />
        <div className="w-full max-w-md mx-auto min-h-screen flex flex-col relative shadow-2xl border-x border-slate-200/60 bg-transparent">
          {children}
        </div>
      </body>
    </html>
  );
}
