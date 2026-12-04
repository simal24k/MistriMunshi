"use client";

import React, { forwardRef } from "react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";

interface InvoiceCardProps {
  job: JobCard;
}

export const InvoiceCard = forwardRef<HTMLDivElement, InvoiceCardProps>(
  ({ job }, ref) => {
    const { subtotal, balance } = totals(job);
    const isPaid = job.paid || balance <= 0;

    const tradeLabels: Record<string, { ur: string; en: string; icon: string }> = {
      electrician: { ur: "الیکٹریشن سروس", en: "Electrician Service", icon: "⚡" },
      plumber: { ur: "پلمبنگ سروس", en: "Plumbing Service", icon: "🔧" },
      ac: { ur: "اے سی ٹیکنیشن", en: "AC Technician", icon: "❄️" },
      other: { ur: "مرمت و دیکھ بھال", en: "General Repair", icon: "🔨" },
    };

    const tradeInfo = tradeLabels[job.trade] || tradeLabels.other;

    const formatDate = (isoString?: string) => {
      if (!isoString) return new Date().toLocaleDateString("ur-PK");
      try {
        const d = new Date(isoString);
        return d.toLocaleDateString("en-PK", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
      } catch {
        return isoString;
      }
    };

    return (
      <div
        ref={ref}
        id="invoice-print-area"
        className="w-full bg-white border-2 border-[#1F2933] rounded-2xl p-5 shadow-lg flex flex-col gap-4 text-[#1F2933] print-card"
        dir="rtl"
      >
        {/* Receipt Header */}
        <div className="flex justify-between items-start border-b-2 border-[#1F2933]/15 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{tradeInfo.icon}</span>
              <div>
                <h1 className="text-2xl font-bold font-nastaliq text-[#1F2933] leading-tight">
                  مستری منشی رسید
                </h1>
                <div className="text-[11px] font-semibold text-[#1F2933]/60 tracking-wider">
                  MISTRI MUNSHI RECEIPT
                </div>
              </div>
            </div>
            <div className="mt-1 text-xs text-[#1F2933]/80 font-medium">
              {tradeInfo.ur} • {tradeInfo.en}
            </div>
          </div>

          <div className="text-left" dir="ltr">
            <div className="text-xs font-mono font-bold text-[#1F2933]">
              #{job.id || "JOB-NEW"}
            </div>
            <div className="text-[11px] text-[#1F2933]/70">{formatDate(job.created)}</div>
            <div className="mt-1">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isPaid
                    ? "bg-[#16A34A]/15 text-[#16A34A] border border-[#16A34A]/30"
                    : "bg-[#DC2626]/15 text-[#DC2626] border border-[#DC2626]/30"
                }`}
              >
                {isPaid ? "✓ ادا شدہ / PAID" : "⚠️ ادھار / UNPAID"}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Information */}
        <div className="bg-[#FFF8EC] p-3 rounded-xl border border-[#1F2933]/10 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-[#1F2933]/60 block text-[10px]">گاہک کا نام / Customer:</span>
              <span className="font-bold text-sm text-[#1F2933]">
                {job.customer_name || "معزز گاہک / Valued Customer"}
              </span>
            </div>
            <div>
              <span className="text-[#1F2933]/60 block text-[10px]">فون نمبر / Phone:</span>
              <span className="font-mono font-bold text-[#1F2933]" dir="ltr">
                {job.customer_phone || "—"}
              </span>
            </div>
            <div className="col-span-2 pt-1 border-t border-[#1F2933]/5">
              <span className="text-[#1F2933]/60 block text-[10px]">پتہ / علاقہ / Area:</span>
              <span className="font-medium text-[#1F2933]">
                {job.area ? `${job.area}، کراچی` : "کراچی (Karachi)"}
              </span>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="w-full">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b-2 border-[#1F2933]/20 text-[#1F2933]/70">
                <th className="py-2 pr-1 font-bold">تفصیل / Item</th>
                <th className="py-2 text-center font-bold">تعداد / Qty</th>
                <th className="py-2 text-left font-bold">ریٹ / Rate</th>
                <th className="py-2 text-left pl-1 font-bold">رقم / Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2933]/10">
              {job.items.map((item, idx) => {
                const itemTotal = (item.unit_price ?? 0) * item.qty;
                return (
                  <tr key={idx} className="hover:bg-[#FFF8EC]/30">
                    <td className="py-2.5 pr-1">
                      <div className="font-medium text-[#1F2933]">{item.desc}</div>
                      <span className="inline-block text-[9px] px-1.5 py-0.2 rounded bg-gray-100 text-gray-700">
                        {item.kind === "labor" ? "مزدوری / Labor" : "سامان / Part"}
                      </span>
                    </td>
                    <td className="py-2.5 text-center font-mono font-semibold">{item.qty}</td>
                    <td className="py-2.5 text-left font-mono">
                      {item.unit_price != null ? `Rs. ${item.unit_price}` : "—"}
                    </td>
                    <td className="py-2.5 text-left pl-1 font-mono font-bold text-[#1F2933]">
                      Rs. {itemTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Financial Summary (totals() from lib/totals.ts) */}
        <div className="mt-2 p-3.5 bg-[#1F2933] text-white rounded-xl flex flex-col gap-2">
          <div className="flex justify-between items-center text-xs text-white/80">
            <span>کل مزدوری و سامان / Subtotal:</span>
            <span className="font-mono font-bold text-sm text-white">Rs. {subtotal}</span>
          </div>

          <div className="flex justify-between items-center text-xs text-emerald-300">
            <span>ادا شدہ ایڈوانس / Advance Paid:</span>
            <span className="font-mono font-bold text-sm text-emerald-300">
              - Rs. {job.advance_paid}
            </span>
          </div>

          <div className="h-px bg-white/20 my-0.5" />

          <div className="flex justify-between items-center">
            <div>
              <span className="font-nastaliq text-base font-bold text-[#F5A524] block leading-tight">
                صافی بقایا رقم
              </span>
              <span className="text-[10px] text-white/70">Net Balance Payable</span>
            </div>
            <div className="text-right">
              <span className="font-mono text-xl font-black text-[#F5A524]">
                Rs. {balance}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {job.notes && (
          <div className="text-[11px] text-[#1F2933]/80 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
            <span className="font-bold">نوٹس / Notes: </span>
            <span>{job.notes}</span>
          </div>
        )}

        {/* Mandatory Safety Notice & Stamp */}
        <div className="border-t border-[#1F2933]/15 pt-3 text-[10px] text-center text-[#1F2933]/70 flex flex-col gap-1">
          <div className="font-semibold text-amber-800 bg-amber-50 py-1 px-2 rounded border border-amber-200">
            ⚠️ سیفٹی وارننگ: گیس یا لائیو وائر پر احتیاط لازمی ہے۔ کام کی تسلی کر لیں۔
            <div className="text-[9px] text-[#1F2933]/60 font-normal">
              Safety Caution: Live electrical and gas lines require verified shutoff.
            </div>
          </div>
          <div className="mt-1 font-nastaliq text-[#1F2933]/80">
            شکریہ! آپ کے تعاون کا بہت شکریہ • مستری منشی کراچی
          </div>
        </div>
      </div>
    );
  }
);

InvoiceCard.displayName = "InvoiceCard";
