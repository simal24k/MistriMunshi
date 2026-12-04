"use client";

import React, { forwardRef } from "react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import {
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  MapPin,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

interface InvoiceCardProps {
  job: JobCard;
}

export const InvoiceCard = forwardRef<HTMLDivElement, InvoiceCardProps>(
  ({ job }, ref) => {
    const { subtotal, balance } = totals(job);
    const isPaid = job.paid || balance <= 0;

    const tradeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
      electrician: Zap,
      plumber: Wrench,
      ac: Snowflake,
      other: Hammer,
    };

    const tradeNames: Record<string, { ur: string; en: string }> = {
      electrician: { ur: "الیکٹریشن سروس", en: "Electrician Service" },
      plumber: { ur: "پلمبنگ سروس", en: "Plumbing Service" },
      ac: { ur: "اے سی ٹیکنیشن", en: "AC Technician" },
      other: { ur: "مرمت و دیکھ بھال", en: "General Repair" },
    };

    const TradeIcon = tradeIcons[job.trade] || Hammer;
    const tradeInfo = tradeNames[job.trade] || tradeNames.other;

    const formatDate = (isoString?: string) => {
      if (!isoString) return new Date().toLocaleDateString("en-PK");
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

    const getInitials = (name?: string) => {
      if (!name) return "MM";
      const clean = name.replace(/[^a-zA-Z\s]/g, "").trim();
      const parts = clean.split(/\s+/).filter(Boolean);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return name.slice(0, 2).toUpperCase();
    };

    return (
      <div
        ref={ref}
        id="invoice-print-area"
        className="w-full bg-white border border-slate-200/90 rounded-3xl p-5 shadow-sm flex flex-col gap-4 text-slate-900 print-card overflow-hidden"
        dir="rtl"
      >
        {/* Receipt Header */}
        <div className="flex justify-between items-start border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center text-teal-800 shrink-0">
              <TradeIcon className="w-5 h-5 text-teal-700" />
            </div>
            <div className="flex flex-col text-right">
              <h1 className="text-2xl font-bold font-nastaliq text-teal-950 leading-[2.3] py-0.5">
                مستری منشی رسید
              </h1>
              <span className="text-[10px] font-semibold text-slate-400 tracking-wider leading-none">
                MISTRI MUNSHI RECEIPT
              </span>
              <span className="text-xs text-slate-600 font-medium leading-relaxed mt-1">
                {tradeInfo.ur} • {tradeInfo.en}
              </span>
            </div>
          </div>

          <div className="text-left" dir="ltr">
            <div className="text-xs font-mono font-bold text-teal-950">
              #{job.id || "JOB-NEW"}
            </div>
            <div className="text-[11px] text-slate-400">{formatDate(job.created)}</div>
            <div className="mt-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wider ${
                  isPaid
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-rose-50 text-rose-800 border border-rose-200"
                }`}
              >
                {isPaid ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                    <span>ادا شدہ Paid</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3 h-3 text-rose-700" />
                    <span>ادھار Unpaid</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Information Card with Monogram Avatar */}
        <div className="bg-[#F8F9FA] p-3.5 rounded-2xl border border-slate-200/80 text-xs">
          <div className="flex items-center gap-3 mb-2.5 pb-2 border-b border-slate-200/60">
            <div className="w-10 h-10 rounded-full bg-teal-100/80 text-teal-900 flex items-center justify-center font-bold text-xs tracking-wider border border-teal-200 shrink-0">
              {getInitials(job.customer_name)}
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[11px] text-slate-500 leading-tight">گاہک Customer</span>
              <span className="font-bold text-sm text-slate-900 leading-snug">
                {job.customer_name || "معزز گاہک Valued Customer"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col text-right">
              <span className="text-slate-500 text-[11px] leading-tight">فون نمبر Phone</span>
              <span className="font-mono font-bold text-slate-900 text-xs leading-snug" dir="ltr">
                {job.customer_phone || "—"}
              </span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-slate-500 text-[11px] leading-tight flex items-center gap-1 justify-end">
                <span>پتہ و علاقہ Area</span>
                <MapPin className="w-3 h-3 text-slate-400" />
              </span>
              <span className="font-bold text-slate-900 text-xs leading-snug">
                {job.area || "کراچی Karachi"}
              </span>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[11px]">
                <th className="pb-2 font-bold">تفصیل Item</th>
                <th className="pb-2 font-bold text-center">تعداد Qty</th>
                <th className="pb-2 font-bold text-center">ریٹ Rate</th>
                <th className="pb-2 font-bold text-left">رقم Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {job.items.map((item, idx) => {
                const itemTotal = item.unit_price !== null ? item.qty * item.unit_price : null;
                return (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-2.5 font-medium text-slate-800">
                      <div>{item.desc}</div>
                      <div className="text-[10px] text-slate-400">
                        {item.kind === "labor" ? "کاریگری اجرت Labor" : "سامان پارٹ Part"}
                      </div>
                    </td>
                    <td className="py-2.5 text-center font-mono font-medium text-slate-700">
                      {item.qty}
                    </td>
                    <td className="py-2.5 text-center font-mono text-slate-700 tabular-nums">
                      {item.unit_price !== null ? `Rs. ${item.unit_price}` : "—"}
                    </td>
                    <td className="py-2.5 text-left font-mono font-bold text-slate-900 tabular-nums">
                      {itemTotal !== null ? `Rs. ${itemTotal}` : "تعین باقی"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals Section strictly from totals() */}
        <div className="border-t border-slate-200 pt-3 flex flex-col gap-2 text-xs">
          <div className="flex justify-between items-center text-slate-600">
            <span>کل بل Subtotal</span>
            <span className="font-mono font-bold tabular-nums">Rs. {subtotal}</span>
          </div>

          <div className="flex justify-between items-center text-slate-600">
            <span>پیشگی وصولی Advance Paid</span>
            <span className="font-mono font-bold text-emerald-700 tabular-nums">
              - Rs. {job.advance_paid || 0}
            </span>
          </div>

          <div className="flex justify-between items-center p-3 rounded-2xl bg-teal-50/80 border border-teal-200/80 text-sm font-bold text-teal-950">
            <span>بقایا رقم Balance Due</span>
            <span className="font-mono text-base text-rose-700 tabular-nums">
              Rs. {balance}
            </span>
          </div>
        </div>

        {/* Safety Caution Notice (Rule 8) */}
        <div className="p-3 bg-amber-50/80 border border-amber-200/80 rounded-2xl text-[11px] text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex flex-col text-right">
            <span className="font-bold">حفاظتی انتباہ Safety Caution</span>
            <span className="text-amber-900">
              کسی بھی برقی یا گیس سامان کی تنصیب و مرمت کے بعد مین سپلائی کی جانچ لازمی کریں۔
            </span>
          </div>
        </div>

        {/* Receipt Footer */}
        <div className="text-center pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex flex-col items-center gap-1">
          <span>شکریہ! مستری منشی کراچی ڈیجیٹل کھاتہ و بلنگ</span>
          <span>Mistri Munshi Karachi • Digital Job Card & Receipt</span>
        </div>
      </div>
    );
  }
);

InvoiceCard.displayName = "InvoiceCard";
