"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";

interface ShareBarProps {
  cardRef: React.RefObject<HTMLDivElement | null>;
  job: JobCard;
}

export function ShareBar({ cardRef, job }: ShareBarProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const { subtotal, balance } = totals(job);

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    setIsGenerating(true);
    try {
      const dataUrl = await toPng(cardRef.current, {
        quality: 0.95,
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });

      const link = document.createElement("a");
      link.download = `MistriMunshi_Invoice_${job.id || "receipt"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Failed to generate image:", err);
      alert("تصویر بنانے میں مسئلہ آیا۔ براہ کرم پرنٹ آپشن استعمال کریں۔");
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const customer = job.customer_name || "محترم گاہک";
    const statusText = job.paid || balance <= 0 ? "مکمل ادا شدہ (PAID)" : `بقایا ادھار: Rs. ${balance}`;
    const itemsList = job.items
      .map(
        (i) =>
          `• ${i.desc} (${i.qty}x) = Rs. ${(i.unit_price ?? 0) * i.qty}`
      )
      .join("\n");

    const message = `*مستری منشی رسید (Mistri Munshi Receipt)*\n` +
      `گاہک: ${customer}\n` +
      `فون: ${job.customer_phone || "—"}\n` +
      `علاقہ: ${job.area || "کراچی"}\n` +
      `--------------------------------\n` +
      `*کام اور سامان:*\n${itemsList}\n` +
      `--------------------------------\n` +
      `کل رقم: Rs. ${subtotal}\n` +
      `ایڈوانس ادا: Rs. ${job.advance_paid}\n` +
      `*صافی بقایا: Rs. ${balance}*\n` +
      `حالت: ${statusText}\n\n` +
      `شکریہ! مستری منشی کراچی`;

    let phone = job.customer_phone ? job.customer_phone.replace(/\D/g, "") : "";
    if (phone.startsWith("0")) {
      phone = "92" + phone.slice(1);
    }
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank");
  };

  return (
    <div className="w-full flex flex-col gap-2.5 no-print">
      <div className="grid grid-cols-3 gap-2">
        {/* Download PNG Button */}
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isGenerating}
          className="py-3 px-2 bg-[#1F2933] hover:bg-[#2e3b48] text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all disabled:opacity-50 shadow min-h-[52px]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 text-[#F5A524]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          <span className="text-xs leading-relaxed font-bold">
            {isGenerating ? "بن رہی ہے..." : "تصویر ڈاؤن لوڈ"}
          </span>
          <span className="text-[10px] font-normal text-white/70 leading-tight">Save PNG</span>
        </button>

        {/* WhatsApp Share Button */}
        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="py-3 px-2 bg-[#16A34A] hover:bg-[#15803d] text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow min-h-[52px]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 text-white"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2m.01 1.67c4.54 0 8.24 3.7 8.24 8.24 0 2.2-.86 4.28-2.42 5.84-1.56 1.56-3.64 2.41-5.83 2.41-1.46 0-2.89-.39-4.14-1.13l-.3-.18-3.07.8 0.82-2.99-.19-.31c-.81-1.3-1.24-2.81-1.24-4.44 0-4.54 3.7-8.24 8.24-8.24m4.52 11.64c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.79.97-.14.17-.29.19-.54.07-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.17-.25.25-.42.08-.17.04-.31-.02-.43s-.56-1.35-.77-1.85c-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.03 2.6c.12.17 1.77 2.7 4.28 3.78.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.12-.22-.19-.47-.32z" />
          </svg>
          <span className="text-xs leading-relaxed font-bold">واٹس ایپ بھیجیں</span>
          <span className="text-[10px] font-normal text-white/80 leading-tight">WhatsApp</span>
        </button>

        {/* Print / PDF Button */}
        <button
          type="button"
          onClick={handlePrint}
          className="py-3 px-2 bg-[#F5A524] hover:bg-[#e09418] text-[#1F2933] rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all shadow min-h-[52px]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5 text-[#1F2933]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          <span className="text-xs leading-relaxed font-bold">پرنٹ رسید / PDF</span>
          <span className="text-[10px] font-normal text-[#1F2933]/70 leading-tight">Print PDF</span>
        </button>
      </div>
    </div>
  );
}
