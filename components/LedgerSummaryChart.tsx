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
    label: "وصول شدہ Paid",
    color: "#0F766E",
  },
  udhar: {
    label: "ادھار Unpaid",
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

  const chartData = [
    {
      category: "paid",
      label: "وصول شدہ Paid",
      amount: paidTotal,
      fill: "#0F766E",
    },
    {
      category: "udhar",
      label: "ادھار Unpaid",
      amount: udharTotal,
      fill: "#E11D48",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card size="sm" className="rounded-3xl border border-slate-200/80 bg-white shadow-sm ring-0">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col text-right" dir="rtl">
              <CardTitle className="font-urdu text-base font-bold leading-loose text-slate-900">
                آمدنی اور ادھار کا خلاصہ
              </CardTitle>
              <CardDescription className="text-[11px] text-slate-500">
                Paid vs. Udhar Ledger Summary
              </CardDescription>
            </div>
            <div className="flex flex-col items-end gap-1 text-left" dir="ltr">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-teal-800">
                <span className="h-2 w-2 rounded-full bg-teal-700" />
                <span className="tabular-nums font-mono">
                  Rs. {paidTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-600" />
                <span className="tabular-nums font-mono">
                  Rs. {udharTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <ChartContainer
            config={chartConfig}
            initialDimension={{ width: 320, height: 140 }}
            className="h-[140px] w-full aspect-auto"
          >
            <BarChart
              accessibilityLayer
              data={chartData}
              margin={{ top: 8, right: 12, left: 12, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E2E8F0" />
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
                      <span className="font-mono font-bold tabular-nums" dir="ltr">
                        Rs. {Number(value).toLocaleString()}
                      </span>
                    )}
                  />
                }
              />
              <Bar dataKey="amount" radius={[10, 10, 4, 4]} barSize={46}>
                {chartData.map((entry) => (
                  <Cell key={entry.category} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </motion.div>
  );
}
