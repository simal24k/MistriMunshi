"use client";

import React, { forwardRef } from "react";
import { motion } from "motion/react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import {
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  Share2,
} from "lucide-react";

interface InvoiceCardProps {
  job: JobCard;
  thekedarName?: string;
  thekedarPhone?: string;
  onBack?: () => void;
  onQuickShare?: () => void;
}

function buildBarcodeWidths(seed: string): number[] {
  const widths: number[] = [];
  for (let i = 0; i < 42; i++) {
    const ch = seed.charCodeAt(i % seed.length) || 65;
    const w = ((ch + i * 7) % 3) + 1;
    widths.push(w);
  }
  return widths;
}

export const InvoiceCard = forwardRef<HTMLDivElement, InvoiceCardProps>(
  ({ job, thekedarName, thekedarPhone, onBack, onQuickShare }, ref) => {
    const { subtotal, balance } = totals(job);
    const isPaid = Boolean(job.paid) || balance <= 0;
    const resolvedCustomer = (job.customer_name ?? "").trim() || "Gahak";
    const resolvedThekedar = (thekedarName ?? "").trim() || "Mistri";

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

    const referenceCode = `MM-${(job.id || "0001").replace(/[^a-zA-Z0-9]/g, "").toUpperCase()}...${String(subtotal).slice(-4).padStart(4, "0")}`;
    const barWidths = buildBarcodeWidths(referenceCode);

    return (
      <motion.div
        ref={ref}
        id="invoice-print-area"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="w-full"
        dir="ltr"
      >
        {/* Vibrant Deep-Blue / Emerald Header Frame */}
        <div className="rounded-[32px] bg-gradient-to-br from-[#0F4C81] via-[#0B5D6B] to-[#0D7A5F] p-4 shadow-xl print-card">
          {/* Top Ticket Frame Controls */}
          <div className="flex items-center justify-between text-white mb-3.5 px-1 no-print">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to receipts list"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center">
              <span className="text-sm font-bold tracking-wide text-white">
                Ticket • رسید
              </span>
            </div>

            <button
              type="button"
              onClick={onQuickShare}
              aria-label="Share receipt"
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 flex items-center justify-center transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

          {/* White Rounded Ticket Body */}
          <div className="bg-white rounded-[26px] text-slate-900 shadow-lg relative overflow-hidden">
            {/* Top Iridescent Abstract Gradient Banner Card */}
            <div className="p-3.5 pb-2">
              <div
                className="relative rounded-2xl p-4 text-white overflow-hidden shadow-md"
                style={{
                  background:
                    "radial-gradient(circle at 18% 22%, #FB7185 0%, transparent 45%), radial-gradient(circle at 82% 20%, #38BDF8 0%, transparent 48%), radial-gradient(circle at 75% 85%, #34D399 0%, transparent 50%), linear-gradient(135deg, #1E3A8A 0%, #0F766E 58%, #065F46 100%)",
                }}
              >
                {/* Glossy pill accents matching reference */}
                <div className="pointer-events-none absolute -top-6 right-8 w-20 h-28 rounded-full bg-white/15 blur-xs rotate-12" />
                <div className="pointer-events-none absolute -bottom-8 left-10 w-24 h-24 rounded-full bg-cyan-300/20 blur-sm" />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                    <TradeIcon className="w-4 h-4 text-white" />
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold border backdrop-blur-md ${
                      isPaid
                        ? "bg-emerald-400/25 border-emerald-200/50 text-white"
                        : "bg-rose-500/35 border-rose-200/50 text-white"
                    }`}
                  >
                    {isPaid ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>PAID • ادا شدہ</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3 h-3" />
                        <span>UDHAR • بقایا</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="relative z-10 mt-4 flex items-end justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-semibold text-white/80 uppercase tracking-wider">
                      {tradeInfo.en}
                    </span>
                    <span className="font-urdu text-sm font-bold text-white" dir="rtl">
                      {tradeInfo.ur}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-semibold text-white/75 block">
                      Total Bill
                    </span>
                    <span className="text-xl font-black tracking-tight tabular-nums text-white">
                      Rs. {subtotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Perforation Divider 1 with Semi-Circular Side Notches */}
            <div className="relative my-2 flex items-center">
              <span className="w-6 h-6 rounded-full bg-[#0B5D6B] -ml-3 shrink-0" />
              <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-1" />
              <span className="w-6 h-6 rounded-full bg-[#0D6E64] -mr-3 shrink-0" />
            </div>

            {/* Clean 2-Column Metadata Grid */}
            <div className="px-4 py-2 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div className="flex flex-col">
                <span className="text-[10px] font-semibold text-slate-400">Date</span>
                <span className="font-bold text-slate-900 mt-0.5">
                  {formatDate(job.created)}
                </span>
              </div>

              <div className="flex flex-col text-right">
                <span className="text-[10px] font-semibold text-slate-400">
                  Location / Area
                </span>
                <span className="font-bold text-slate-900 mt-0.5 truncate">
                  {job.area || "Karachi"}
                </span>
              </div>

              <div className="flex flex-col">
                <span className="text-[10px] font-semibold text-slate-400">
                  Customer
                </span>
                <span className="font-bold text-slate-900 mt-0.5 truncate">
                  {resolvedCustomer}
                </span>
                {job.customer_phone && (
                  <span className="text-[10px] font-mono text-slate-500">
                    {job.customer_phone}
                  </span>
                )}
              </div>

              <div className="flex flex-col text-right">
                <span className="text-[10px] font-semibold text-slate-400">
                  Received By
                </span>
                <span className="font-bold text-teal-800 mt-0.5 truncate">
                  {resolvedThekedar}
                </span>
                {thekedarPhone && (
                  <span className="text-[10px] font-mono text-slate-500">
                    {thekedarPhone}
                  </span>
                )}
              </div>
            </div>

            {/* Itemized Parts & Labour Lines */}
            <div className="px-4 pt-2 pb-2">
              <div className="rounded-2xl bg-slate-50/90 border border-slate-100 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200/70 pb-1.5">
                  <span>Work & Parts</span>
                  <span>Amount</span>
                </div>

                {job.items.map((item, idx) => {
                  const itemTotal =
                    item.unit_price !== null ? item.qty * item.unit_price : null;
                  return (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="flex flex-col min-w-0">
                        <span className="font-semibold text-slate-800 truncate">
                          {item.desc}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {item.kind === "labor" ? "Labour • مزدوری" : "Part • سامان"} ×{" "}
                          {item.qty}
                        </span>
                      </div>
                      <span className="font-bold text-slate-900 tabular-nums shrink-0">
                        {itemTotal !== null
                          ? `Rs. ${itemTotal.toLocaleString()}`
                          : "TBD"}
                      </span>
                    </div>
                  );
                })}

                <div className="border-t border-slate-200/80 pt-2 mt-1 flex flex-col gap-1 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Advance Paid</span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      - Rs. {(job.advance_paid || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-extrabold text-sm pt-0.5">
                    <span className="text-slate-900">Balance Due</span>
                    <span
                      className={`tabular-nums ${
                        isPaid ? "text-emerald-700" : "text-rose-600"
                      }`}
                    >
                      Rs. {Math.max(0, balance).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Perforation Divider 2 with Semi-Circular Side Notches */}
            <div className="relative my-2 flex items-center">
              <span className="w-6 h-6 rounded-full bg-[#0B6B67] -ml-3 shrink-0" />
              <div className="flex-1 border-t-2 border-dashed border-slate-200 mx-1" />
              <span className="w-6 h-6 rounded-full bg-[#0D7A5F] -mr-3 shrink-0" />
            </div>

            {/* Stylized Reference Barcode Strip */}
            <div className="px-5 pt-1 pb-4 flex flex-col items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400 tracking-wider">
                {referenceCode}
              </span>

              <svg
                viewBox="0 0 220 44"
                className="w-full max-w-[230px] h-11 text-[#0D1012]"
                aria-label={`Receipt barcode ${referenceCode}`}
              >
                {barWidths.reduce<{ x: number; els: React.ReactNode[] }>(
                  (acc, w, idx) => {
                    const barW = w * 1.9;
                    const gap = ((idx % 2) + 1) * 1.4;
                    if (acc.x + barW <= 220) {
                      acc.els.push(
                        <rect
                          key={idx}
                          x={acc.x}
                          y={0}
                          width={barW}
                          height={44}
                          rx={0.5}
                          fill="currentColor"
                        />
                      );
                    }
                    return { x: acc.x + barW + gap, els: acc.els };
                  },
                  { x: 4, els: [] }
                ).els}
              </svg>

              {/* Safety Caution Notice (Rule 8) */}
              <div
                className="w-full mt-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-50/90 border border-amber-200/70 px-3 py-2 text-[10px] text-amber-900"
                dir="rtl"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  مرمت کے بعد مین سپلائی اور والوز کی حفاظتی جانچ لازمی کریں۔
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }
);

InvoiceCard.displayName = "InvoiceCard";
