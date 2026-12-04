"use client";

import React, { forwardRef } from "react";
import { motion } from "motion/react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  MapPin,
  Phone,
  Receipt,
  CheckCircle2,
  AlertCircle,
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
      <motion.div
        ref={ref}
        id="invoice-print-area"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="w-full"
        dir="rtl"
      >
        <Card className="w-full rounded-3xl border border-slate-200/90 bg-white py-5 text-slate-900 shadow-sm ring-0 print-card">
          {/* Receipt Header */}
          <CardHeader className="flex flex-row items-start justify-between gap-2 border-b border-slate-100 px-5 pb-4">
            <div className="flex items-start gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-800">
                <TradeIcon className="h-5 w-5 text-teal-700" />
              </div>
              <div className="flex flex-col text-right" dir="rtl">
                <div className="flex items-center gap-1.5">
                  <Receipt className="h-4 w-4 text-teal-700 shrink-0" />
                  <h1 className="font-urdu text-xl font-bold leading-loose text-teal-950">
                    مستری منشی رسید
                  </h1>
                </div>
                <span className="text-[10px] font-semibold tracking-wider text-slate-400 leading-none">
                  MISTRI MUNSHI RECEIPT
                </span>
                <span className="mt-1.5 text-xs font-medium text-slate-600 leading-relaxed">
                  {tradeInfo.ur} • {tradeInfo.en}
                </span>
              </div>
            </div>

            <div className="shrink-0 text-left" dir="ltr">
              <div className="text-xs font-mono font-bold text-teal-950">
                #{job.id || "JOB-NEW"}
              </div>
              <div className="text-[11px] text-slate-400">
                {formatDate(job.created)}
              </div>
              <div className="mt-1.5 flex justify-end">
                <Badge
                  variant={isPaid ? "secondary" : "destructive"}
                  className={
                    isPaid
                      ? "h-auto border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800"
                      : "h-auto border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800"
                  }
                >
                  {isPaid ? (
                    <>
                      <CheckCircle2 className="h-3 w-3 text-emerald-700" />
                      <span>ادا شدہ Paid</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3 w-3 text-rose-700" />
                      <span>ادھار Unpaid</span>
                    </>
                  )}
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex flex-col gap-4 px-5">
            {/* Customer Information Card with Monogram Avatar */}
            <div className="rounded-2xl border border-slate-200/80 bg-[#F8F9FA] p-3.5 text-xs">
              <div className="mb-2.5 flex items-center gap-3 border-b border-slate-200/60 pb-2">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-teal-200 bg-teal-100/80 text-xs font-bold tracking-wider text-teal-900">
                  {getInitials(job.customer_name)}
                </div>
                <div className="flex flex-col text-right" dir="rtl">
                  <span className="text-[11px] text-slate-500 leading-tight">
                    گاہک Customer
                  </span>
                  <span className="text-sm font-bold text-slate-900 leading-snug">
                    {job.customer_name || "معزز گاہک Valued Customer"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col text-right" dir="rtl">
                  <span className="flex items-center gap-1 text-[11px] text-slate-500 leading-tight">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>فون نمبر Phone</span>
                  </span>
                  <span
                    className="mt-0.5 text-xs font-mono font-bold text-slate-900 leading-snug"
                    dir="ltr"
                  >
                    {job.customer_phone || "—"}
                  </span>
                </div>
                <div className="flex flex-col text-right" dir="rtl">
                  <span className="flex items-center gap-1 text-[11px] text-slate-500 leading-tight">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    <span>پتہ و علاقہ Area</span>
                  </span>
                  <span className="mt-0.5 text-xs font-bold text-slate-900 leading-snug">
                    {job.area || "کراچی Karachi"}
                  </span>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                    <th className="pb-2 font-bold">تفصیل Item</th>
                    <th className="pb-2 text-center font-bold">تعداد Qty</th>
                    <th className="pb-2 text-center font-bold">ریٹ Rate</th>
                    <th className="pb-2 text-left font-bold">رقم Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {job.items.map((item, idx) => {
                    const itemTotal =
                      item.unit_price !== null ? item.qty * item.unit_price : null;
                    return (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 font-medium text-slate-800">
                          <div>{item.desc}</div>
                          <div className="text-[10px] text-slate-400">
                            {item.kind === "labor"
                              ? "کاریگری اجرت Labor"
                              : "سامان پارٹ Part"}
                          </div>
                        </td>
                        <td
                          className="py-2.5 text-center font-mono font-medium text-slate-700 tabular-nums"
                          dir="ltr"
                        >
                          {item.qty}
                        </td>
                        <td
                          className="py-2.5 text-center font-mono text-slate-700 tabular-nums"
                          dir="ltr"
                        >
                          {item.unit_price !== null
                            ? `Rs. ${item.unit_price.toLocaleString()}`
                            : "—"}
                        </td>
                        <td
                          className="py-2.5 text-left font-mono font-bold text-slate-900 tabular-nums"
                          dir="ltr"
                        >
                          {itemTotal !== null ? (
                            `Rs. ${itemTotal.toLocaleString()}`
                          ) : (
                            <span dir="rtl">تعین باقی</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals Section strictly from totals() */}
            <div className="flex flex-col gap-2 border-t border-slate-200 pt-3 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span dir="rtl">کل بل Subtotal</span>
                <span className="font-mono font-bold tabular-nums" dir="ltr">
                  Rs. {subtotal.toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span dir="rtl">پیشگی وصولی Advance Paid</span>
                <span
                  className="font-mono font-bold text-emerald-700 tabular-nums"
                  dir="ltr"
                >
                  - Rs. {(job.advance_paid || 0).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-teal-200/80 bg-teal-50/80 p-3 text-sm font-bold text-teal-950">
                <span className="font-urdu leading-loose" dir="rtl">
                  بقایا رقم Balance Due
                </span>
                <span
                  className="font-mono text-base text-rose-700 tabular-nums"
                  dir="ltr"
                >
                  Rs. {balance.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Safety Caution Notice (Rule 8) */}
            <div className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3 text-[11px] text-amber-950">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="flex flex-col text-right" dir="rtl">
                <span className="font-bold">حفاظتی انتباہ Safety Caution</span>
                <span className="text-amber-900">
                  کسی بھی برقی یا گیس سامان کی تنصیب و مرمت کے بعد مین سپلائی کی جانچ لازمی کریں۔
                </span>
              </div>
            </div>
          </CardContent>

          {/* Receipt Footer */}
          <CardFooter className="flex flex-col items-center gap-1 border-t border-slate-100 px-5 pt-3 text-center text-[10px] text-slate-400">
            <span>شکریہ! مستری منشی کراچی ڈیجیٹل کھاتہ و بلنگ</span>
            <span>Mistri Munshi Karachi • Digital Job Card & Receipt</span>
          </CardFooter>
        </Card>
      </motion.div>
    );
  }
);

InvoiceCard.displayName = "InvoiceCard";
