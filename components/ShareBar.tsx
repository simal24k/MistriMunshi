"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { Download, Send, Printer, QrCode, ChevronsRight } from "lucide-react";

interface ShareBarProps {
  cardRef?: React.RefObject<HTMLDivElement | null>;
  invoiceRef?: React.RefObject<HTMLDivElement | null>;
  job: JobCard;
  thekedarName?: string;
  thekedarPhone?: string;
  onStatusMessage?: (msg: string) => void;
}

export function shareJobToWhatsApp(
  job: JobCard,
  thekedarName?: string,
  thekedarPhone?: string
) {
  const { subtotal, balance } = totals(job);
  const customer = (job.customer_name ?? "").trim() || "Gahak";
  const receiver = (thekedarName ?? "").trim() || "Mistri";
  const statusText =
    job.paid || balance <= 0
      ? "مکمل ادا شدہ (PAID)"
      : `بقایا ادھار: Rs. ${balance}`;
  const itemsList = job.items
    .map(
      (i) =>
        `• ${i.desc} (${i.qty}x) = Rs. ${(i.unit_price ?? 0) * i.qty}`
    )
    .join("\n");

  const issuerLine = `وصول کنندہ: ${receiver}${thekedarPhone ? ` (${thekedarPhone})` : ""}`;

  const message =
    `*مستری منشی رسید (Mistri Munshi Receipt)*\n` +
    `${issuerLine}\n` +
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
    `شکریہ! ${receiver}`;

  let phone = job.customer_phone ? job.customer_phone.replace(/\D/g, "") : "";
  if (phone.startsWith("0")) {
    phone = "92" + phone.slice(1);
  }
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  window.open(url, "_blank");
}

export function ShareBar({
  cardRef,
  invoiceRef,
  job,
  thekedarName,
  thekedarPhone,
  onStatusMessage,
}: ShareBarProps) {
  const [isGenerating, setIsGenerating] = useState(false);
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
    shareJobToWhatsApp(job, thekedarName, thekedarPhone);
  };

  return (
    <div className="w-full flex items-center gap-2.5 no-print" dir="ltr">
      {/* Circular Download PNG Icon Button */}
      <button
        type="button"
        onClick={handleDownloadPng}
        disabled={isGenerating}
        aria-label="Download receipt PNG"
        title="Save PNG"
        className="w-12 h-12 rounded-full bg-[#0D1012] hover:bg-slate-800 text-white flex items-center justify-center shadow-md transition-all active:scale-95 disabled:opacity-50 shrink-0"
      >
        <Download className="w-5 h-5" />
      </button>

      {/* Circular Print Icon Button */}
      <button
        type="button"
        onClick={handlePrint}
        aria-label="Print receipt"
        title="Print PDF"
        className="w-12 h-12 rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 flex items-center justify-center shadow-sm transition-all active:scale-95 shrink-0"
      >
        <Printer className="w-5 h-5" />
      </button>

      {/* Vibrant Lime-Emerald Share Receipt Pill CTA */}
      <button
        type="button"
        onClick={handleWhatsAppShare}
        className="flex-1 h-12 rounded-full bg-gradient-to-r from-[#B8E986] via-[#6EE7B7] to-[#10B981] hover:brightness-105 text-[#0B1F17] font-extrabold text-xs px-2 pr-4 flex items-center justify-between shadow-lg transition-all active:scale-98"
      >
        <span className="w-9 h-9 rounded-full bg-[#0B1F17] text-[#B8E986] flex items-center justify-center shrink-0">
          <QrCode className="w-4 h-4" />
        </span>
        <span className="flex items-center gap-1.5 font-extrabold tracking-tight">
          <Send className="w-3.5 h-3.5" />
          <span>Share Receipt</span>
        </span>
        <ChevronsRight className="w-4 h-4 text-[#0B1F17]/70 shrink-0" />
      </button>
    </div>
  );
}
