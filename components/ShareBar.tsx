"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { Download, Send, Printer } from "lucide-react";

interface ShareBarProps {
  cardRef?: React.RefObject<HTMLDivElement | null>;
  invoiceRef?: React.RefObject<HTMLDivElement | null>;
  job: JobCard;
  onStatusMessage?: (msg: string) => void;
}

export function ShareBar({ cardRef, invoiceRef, job, onStatusMessage }: ShareBarProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const { subtotal, balance } = totals(job);
  const targetRef = invoiceRef || cardRef;

  const handleDownloadPng = async () => {
    if (!targetRef?.current) return;
    setIsGenerating(true);
    if (onStatusMessage) onStatusMessage("رسید کی تصویر ڈاؤن لوڈ ہو رہی ہے...");
    try {
      const dataUrl = await toPng(targetRef.current, {
        quality: 0.95,
        backgroundColor: "#ffffff",
        pixelRatio: 2,
      });

      const link = document.createElement("a");
      link.download = `MistriMunshi_Invoice_${job.id || "receipt"}.png`;
      link.href = dataUrl;
      link.click();
      if (onStatusMessage) onStatusMessage("تصویر کامیابی سے محفوظ کر لی گئی ہے۔");
    } catch (err) {
      console.error("Failed to generate image:", err);
      toast.error("تصویر بنانے میں مسئلہ آیا۔ براہ کرم پرنٹ آپشن استعمال کریں۔");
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
    <div className="w-full flex flex-col gap-2.5 no-print" dir="rtl">
      <div className="grid grid-cols-3 gap-2.5">
        {/* Download PNG Button */}
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isGenerating}
          className="py-3 px-2 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold flex flex-col items-center justify-center gap-1 transition-all disabled:opacity-50 shadow-sm min-h-[56px] active:scale-95"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span className="text-xs leading-tight font-bold font-arabic">
            {isGenerating ? "بن رہی ہے..." : "تصویر ڈاؤن لوڈ"}
          </span>
          <span className="text-[10px] font-normal text-slate-400 leading-none">Save PNG</span>
        </button>

        {/* WhatsApp Share Button */}
        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="py-3 px-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold flex flex-col items-center justify-center gap-1 transition-all shadow-sm min-h-[56px] active:scale-95"
        >
          <Send className="w-4 h-4 text-white" />
          <span className="text-xs leading-tight font-bold font-arabic">واٹس ایپ بھیجیں</span>
          <span className="text-[10px] font-normal text-emerald-200 leading-none">WhatsApp</span>
        </button>

        {/* Print / PDF Button */}
        <button
          type="button"
          onClick={handlePrint}
          className="py-3 px-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 transition-all shadow-sm min-h-[56px] active:scale-95"
        >
          <Printer className="w-4 h-4 text-slate-600" />
          <span className="text-xs leading-tight font-bold font-arabic">پرنٹ رسید</span>
          <span className="text-[10px] font-normal text-slate-400 leading-none">Print PDF</span>
        </button>
      </div>
    </div>
  );
}