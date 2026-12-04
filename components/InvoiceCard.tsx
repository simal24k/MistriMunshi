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
        className="w-full bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col gap-4 text-slate-900 print-card overflow-hidden"
        dir="rtl"
      >
        {/* Receipt Header */}
        <div className="flex justify-between items-start border-b border-slate-200 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl mt-1">{tradeInfo.icon}</span>
              <div className="flex flex-col gap-0.5">
                {/* Main receipt title: Noto_Nastaliq_Urdu with leading-[2.3] py-1 */}
                <h1 className="text-2xl font-bold font-nastaliq text-teal-800 leading-[2.3] py-1">
                  مستری منشی رسید
                </h1>
                <div className="text-[11px] font-semibold text-slate-400 tracking-wider leading-tight">
                  MISTRI MUNSHI RECEIPT
                </div>
              </div>
            </div>
            <div className="mt-2 text-xs text-slate-600 font-medium leading-relaxed">
              {tradeInfo.ur} • {tradeInfo.en}
            </div>
          </div>

          <div className="text-left" dir="ltr">
            <div className="text-xs font-mono font-bold text-teal-900">
              #{job.id || "JOB-NEW"}
            </div>
            <div className="text-[11px] text-slate-400">{formatDate(job.created)}</div>
            <div className="mt-1.5">
              <span
                className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  isPaid
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                    : "bg-rose-50 text-rose-700 border border-rose-300"
                }`}
              >
                {isPaid ? "✓ ادا شدہ / PAID" : "⚠️ ادھار / UNPAID"}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Information */}
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-slate-500 text-[11px] leading-snug">گاہک کا نام / Customer:</span>
              <span className="font-bold text-sm text-slate-900 leading-snug">
                {job.customer_name || "معزز گاہک / Valued Customer"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-slate-500 text-[11px] leading-snug">فون نمبر / Phone:</span>
              <span className="font-mono font-bold text-slate-900 text-sm leading-snug" dir="ltr">
                {job.customer_phone || "—"}
              </span>
            </div>
            <div className="col-span-2 pt-2 border-t border-slate-200 flex flex-col gap-1">
              <span className="text-slate-500 text-[11px] leading-snug">پتہ / علاقہ / Area:</span>
              <span className="font-medium text-slate-800 leading-relaxed">
                {job.area ? `${job.area}، کراچی` : "کراچی (Karachi)"}
              </span>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="w-full overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse min-w-full">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-1 font-bold leading-snug">تفصیل / Item</th>
                <th className="py-2.5 text-center font-bold leading-snug">تعداد / Qty</th>
                <th className="py-2.5 text-left font-bold leading-snug">ریٹ / Rate</th>
                <th className="py-2.5 text-left pl-1 font-bold leading-snug">رقم / Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {job.items.map((item, idx) => {
                const itemTotal = (item.unit_price ?? 0) * item.qty;
                return (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="py-2.5 pr-1">
                      <div className="font-medium text-slate-900 leading-relaxed">{item.desc}</div>
                      <span className="inline-block text-[10px] px-2 py-0.5 mt-0.5 rounded-full bg-slate-100 text-slate-600 leading-tight">
                        {item.kind === "labor" ? "مزدوری / Labor" : "سامان / Part"}
                      </span>
                    </td>
                    <td className="py-2.5 text-center font-mono font-semibold text-slate-800">{item.qty}</td>
                    <td className="py-2.5 text-left font-mono text-slate-600">
                      {item.unit_price != null ? `Rs. ${item.unit_price}` : "—"}
                    </td>
                    <td className="py-2.5 text-left pl-1 font-mono font-bold text-slate-900">
                      Rs. {itemTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Financial Summary (totals() from lib/totals.ts) */}
        <div className="mt-2 p-4 bg-teal-900 text-white rounded-xl flex flex-col gap-2.5 shadow-sm">
          <div className="flex justify-between items-center text-xs text-teal-100">
            <span>کل مزدوری و سامان / Subtotal:</span>
            <span className="font-mono font-bold text-sm text-white">Rs. {subtotal}</span>
          </div>

          <div className="flex justify-between items-center text-xs text-emerald-300">
            <span>ادا شدہ ایڈوانس / Advance Paid:</span>
            <span className="font-mono font-bold text-sm text-emerald-300">
              - Rs. {job.advance_paid}
            </span>
          </div>

          <div className="h-px bg-teal-700/50 my-0.5" />

          <div className="flex justify-between items-center">
            <div className="flex flex-col gap-0.5">
              <span className="text-base font-bold text-amber-300 block leading-relaxed">
                صافی بقایا رقم
              </span>
              <span className="text-xs text-teal-200 leading-tight">Net Balance Payable</span>
            </div>
            <div className="text-right">
              <span className="font-mono text-xl font-black text-amber-300">
                Rs. {balance}
              </span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {job.notes && (
          <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 leading-relaxed">
            <span className="font-bold">نوٹس / Notes: </span>
            <span>{job.notes}</span>
          </div>
        )}

        {/* Mandatory Safety Notice & Stamp */}
        <div className="border-t border-slate-200 pt-3.5 text-xs text-center text-slate-500 flex flex-col gap-2">
          <div className="font-semibold text-amber-900 bg-amber-50/80 p-2.5 rounded-xl border border-amber-300 leading-relaxed">
            <div>⚠️ سیفٹی وارننگ: گیس یا لائیو وائر پر احتیاط لازمی ہے۔ کام کی تسلی کر لیں۔</div>
            <div className="text-[11px] text-amber-800 font-normal mt-1 leading-tight">
              Safety Caution: Live electrical and gas lines require verified shutoff.
            </div>
          </div>
          <div className="mt-1 text-xs text-slate-600 leading-relaxed font-medium">
            شکریہ! آپ کے تعاون کا بہت شکریہ • مستری منشی کراچی
          </div>
        </div>
      </div>
    );
  }
);

InvoiceCard.displayName = "InvoiceCard";
