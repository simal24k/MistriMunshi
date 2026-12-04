import type { Metadata } from "next";
import { Noto_Naskh_Arabic, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const notoNaskh = Noto_Naskh_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-naskh",
  display: "swap",
});

const notoNastaliq = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-nastaliq",
  display: "swap",
});

export const metadata: Metadata = {
  title: "مستری منشی | Mistri Munshi",
  description: "کراچی کے مستریوں کیلئے آواز سے بل، رسید اور ادھار کھاتہ / Voice-first job card, invoice & udhar tracker for Karachi technicians",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ur"
      dir="rtl"
      className={`${notoNaskh.variable} ${notoNastaliq.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFF8EC] text-[#1F2933]">
        <div className="w-full max-w-md mx-auto min-h-screen flex flex-col bg-[#FFF8EC] shadow-xl border-x border-[#1F2933]/10 relative">
          {children}
        </div>
      </body>
    </html>
  );
}
