"use client";

import { Bar, BarChart, CartesianGrid, Cell, XAxis } from "recharts";
import { motion } from "motion/react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface LedgerSummaryChartProps {
  jobs: JobCard[];
}

const chartConfig = {
  amount: {
    label: "رقم (PKR)",
  },
  paid: {
    label: "وصول شدہ",
    color: "#0F766E",
  },
  udhar: {
    label: "ادھار",
    color: "#E11D48",
  },
} satisfies ChartConfig;

export function LedgerSummaryChart({ jobs }: LedgerSummaryChartProps) {
  let paidTotal = 0;
  let udharTotal = 0;

  for (const job of jobs) {
    const { subtotal, balance } = totals(job);
    if (job.paid || balance <= 0) {
      paidTotal += subtotal;
    } else {
      const collected = Math.max(0, Math.min(subtotal, job.advance_paid ?? 0));
      paidTotal += collected;
      udharTotal += Math.max(0, balance);
    }
  }

  const totalLedger = paidTotal + udharTotal;
  const collectedRatio = totalLedger > 0 ? (paidTotal / totalLedger) * 100 : 0;
  const collectedPct = collectedRatio.toFixed(1);
  const udharPct = totalLedger > 0 ? (100 - Number(collectedPct)).toFixed(1) : "0.0";

  const chartData = [
    {
      category: "paid",
      label: "Paid وصول",
      amount: paidTotal,
      fill: "url(#paidBarGradient)",
    },
    {
      category: "udhar",
      label: "Udhar ادھار",
      amount: udharTotal,
      fill: "url(#udharBarGradient)",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card
        size="sm"
        className="rounded-3xl border border-slate-200/80 bg-white shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] ring-0"
      >
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col text-right" dir="rtl">
              <CardTitle className="font-urdu text-base font-bold text-slate-900">
                آمدنی اور ادھار کا خلاصہ
              </CardTitle>
              <CardDescription className="text-[11px] font-medium text-slate-500">
                Paid vs. Udhar Collection Split
              </CardDescription>
            </div>

            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 tabular-nums"
              dir="ltr"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {collectedPct}% Collected
            </span>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3.5 pt-0">
          {/* Split Progress Comparison Bar */}
          <div className="flex flex-col gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
            <div
              className="flex h-3 w-full overflow-hidden rounded-full bg-rose-100/90 p-0.5"
              dir="ltr"
            >
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600"
                initial={{ width: 0 }}
                animate={{
                  width: `${Math.max(collectedRatio > 0 ? 4 : 0, Math.min(100, collectedRatio))}%`,
                }}
                transition={{ duration: 0.55, ease: "easeOut" }}
              />
              <motion.div
                className="h-full flex-1 rounded-full bg-gradient-to-r from-rose-400 to-rose-600 ml-0.5"
                initial={{ opacity: 0.6 }}
                animate={{ opacity: totalLedger > 0 && udharTotal > 0 ? 1 : 0 }}
                transition={{ duration: 0.4 }}
              />
            </div>

            <div
              className="flex items-center justify-between text-[11px] font-semibold tabular-nums"
              dir="ltr"
            >
              <span className="text-teal-700">{collectedPct}% Collected</span>
              <span className="text-rose-600">{udharPct}% Udhar</span>
            </div>
          </div>

          {/* Dual-Bar Gradient Comparison Chart */}
          <ChartContainer
            config={chartConfig}
            initialDimension={{ width: 320, height: 124 }}
            className="h-[124px] w-full aspect-auto"
          >
            <BarChart
              accessibilityLayer
              data={chartData}
              margin={{ top: 8, right: 16, left: 16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="paidBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14B8A6" />
                  <stop offset="100%" stopColor="#0F766E" />
                </linearGradient>
                <linearGradient id="udharBarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor="#E11D48" />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 3"
                stroke="#E2E8F0"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                tickMargin={8}
                axisLine={false}
                fontSize={11}
              />
              <ChartTooltip
                cursor={{ fill: "rgba(15, 118, 110, 0.06)" }}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(value) => (
                      <span className="font-bold tabular-nums" dir="ltr">
                        Rs. {Number(value).toLocaleString()}
                      </span>
                    )}
                  />
                }
              />
              <Bar dataKey="amount" radius={[12, 12, 6, 6]} barSize={52}>
                {chartData.map((entry) => (
                  <Cell key={entry.category} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>

          {/* Bilingual Stat Pills */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1 rounded-2xl border border-teal-200/70 bg-teal-50/70 px-3 py-2.5 text-right">
              <div className="flex items-center justify-between gap-1">
                <span className="font-urdu text-xs font-bold text-teal-900">
                  وصول شدہ
                </span>
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-teal-700 tabular-nums shadow-2xs" dir="ltr">
                  {collectedPct}%
                </span>
              </div>
              <span className="text-[10px] font-medium text-teal-700/80 leading-none">
                Collected
              </span>
              <span
                className="mt-0.5 text-sm font-extrabold text-teal-950 tabular-nums"
                dir="ltr"
              >
                Rs. {paidTotal.toLocaleString()}
              </span>
            </div>

            <div className="flex flex-col gap-1 rounded-2xl border border-rose-200/70 bg-rose-50/70 px-3 py-2.5 text-right">
              <div className="flex items-center justify-between gap-1">
                <span className="font-urdu text-xs font-bold text-rose-900">
                  باقی ادھار
                </span>
                <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-rose-700 tabular-nums shadow-2xs" dir="ltr">
                  {udharPct}%
                </span>
              </div>
              <span className="text-[10px] font-medium text-rose-700/80 leading-none">
                Pending Udhar
              </span>
              <span
                className="mt-0.5 text-sm font-extrabold text-rose-950 tabular-nums"
                dir="ltr"
              >
                Rs. {udharTotal.toLocaleString()}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
