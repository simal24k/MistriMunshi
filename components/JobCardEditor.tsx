"use client";

import { useState } from "react";
import type { JobCard, Item, Trade, RateItem } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";
import {
  AlertTriangle,
  Trash2,
  Plus,
} from "lucide-react";

interface JobCardEditorProps {
  initialJob?: JobCard;
  job?: JobCard;
  onSave: (savedJob: JobCard) => void;
  onCancel: () => void;
}

function normalizeJobState(source?: JobCard): JobCard {
  const baseJob = source || {
    trade: "electrician",
    items: [],
    advance_paid: 0,
    confidence: "high" as const,
    unclear: [],
  };
  return {
    ...baseJob,
    customer_name: baseJob.customer_name || "",
    customer_phone: baseJob.customer_phone || "",
    area: baseJob.area || "",
    notes: baseJob.notes || "",
    advance_paid: baseJob.advance_paid ?? 0,
    items: baseJob.items?.length ? baseJob.items : [],
    unclear: baseJob.unclear || [],
    confidence: baseJob.confidence || "high",
  };
}

export function JobCardEditor({ initialJob, job: propJob, onSave, onCancel }: JobCardEditorProps) {
  const { rateCards } = useStore();
  const incomingJob = propJob || initialJob;
  const [prevIncomingJob, setPrevIncomingJob] = useState<JobCard | undefined>(incomingJob);
  const [job, setJob] = useState<JobCard>(() => normalizeJobState(incomingJob));

  if (incomingJob !== prevIncomingJob) {
    setPrevIncomingJob(incomingJob);
    setJob(normalizeJobState(incomingJob));
  }

  const availableRates: RateItem[] = rateCards[job.trade] || [];
  const { subtotal, balance, missingPrices } = totals(job);

  const updateField = <K extends keyof JobCard>(field: K, value: JobCard[K]) => {
    setJob((prev) => ({ ...prev, [field]: value }));
  };

  const handleItemChange = (index: number, updates: Partial<Item>) => {
    setJob((prev) => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], ...updates };
      return { ...prev, items: newItems };
    });
  };

  const handleRateCardSelect = (index: number, rateId: string) => {
    if (!rateId) {
      handleItemChange(index, { rate_card_id: null });
      return;
    }
    const found = availableRates.find((r) => r.id === rateId);
    if (found) {
      handleItemChange(index, {
        rate_card_id: found.id,
        desc: found.name,
        unit_price: found.price,
      });
    }
  };

  const addItem = (kind: "labor" | "part") => {
    const newItem: Item = {
      desc: kind === "labor" ? "نئی مزدوری" : "نیا سامان",
      qty: 1,
      unit_price: null,
      kind,
      rate_card_id: null,
    };
    setJob((prev) => ({ ...prev, items: [...prev.items, newItem] }));
  };

  const removeItem = (index: number) => {
    setJob((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleSave = () => {
    onSave(job);
  };

  return (
    <div className="w-full flex flex-col gap-5 p-5 bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden text-right" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4 border-slate-100">
        <div className="flex flex-col">
          <h2 className="text-xl font-bold text-slate-900 leading-relaxed font-arabic">
            کام کا اندراج اور جانچ
          </h2>
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Review and Confirm Job Card
          </span>
        </div>
        <div className="flex items-center gap-2">
          {job.confidence === "low" && (
            <span className="px-3 py-1 bg-amber-50 text-amber-800 text-xs font-semibold rounded-full border border-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>کم اعتماد</span>
            </span>
          )}
        </div>
      </div>

      {/* Unclear Warning Banner */}
      {job.unclear && job.unclear.length > 0 && (
        <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-2xl flex flex-col gap-2 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-relaxed font-arabic">توجہ طلب نکات</span>
              <span className="text-[10px] text-amber-700 font-medium">Unclear Items Requiring Confirmation</span>
            </div>
          </div>
          <ul className="list-disc list-inside space-y-1 text-amber-900 font-medium pr-1 leading-relaxed">
            {job.unclear.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Customer & Trade Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Trade Selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 leading-snug flex flex-col">
            <span className="font-arabic">کاریگر کا شعبہ</span>
            <span className="text-[10px] text-slate-400 font-normal">Technician Trade</span>
          </label>
          <div className="relative">
            <select
              value={job.trade}
              onChange={(e) => updateField("trade", e.target.value as Trade)}
              className="w-full p-3 bg-slate-50/80 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-emerald-600 focus:bg-white text-slate-800 appearance-none font-arabic"
            >
              <option value="electrician">الیکٹریشن</option>
              <option value="plumber">پلمبر</option>
              <option value="ac">اے سی ٹیکنیشن</option>
              <option value="other">دیگر کاریگر</option>
            </select>
          </div>
        </div>

        {/* Customer Name */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 leading-snug flex flex-col">
            <span className="font-arabic">گاہک کا نام</span>
            <span className="text-[10px] text-slate-400 font-normal">Customer Name</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={job.customer_name || ""}
              onChange={(e) => updateField("customer_name", e.target.value)}
              placeholder="مثال: طارق صاحب"
              className="w-full p-3 bg-slate-50/80 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-600 focus:bg-white text-slate-900 leading-relaxed font-arabic"
            />
          </div>
        </div>

        {/* Customer Phone */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 leading-snug flex flex-col">
            <span className="font-arabic">فون نمبر</span>
            <span className="text-[10px] text-slate-400 font-normal">Phone Number</span>
          </label>
          <input
            type="tel"
            value={job.customer_phone || ""}
            onChange={(e) => updateField("customer_phone", e.target.value)}
            placeholder="03001234567"
            className="w-full p-3 bg-slate-50/80 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-600 focus:bg-white text-slate-900 font-mono"
            dir="ltr"
          />
        </div>

        {/* Area */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 leading-snug flex flex-col">
            <span className="font-arabic">علاقہ اور پتہ</span>
            <span className="text-[10px] text-slate-400 font-normal">Area and Address Karachi</span>
          </label>
          <input
            type="text"
            value={job.area || ""}
            onChange={(e) => updateField("area", e.target.value)}
            placeholder="مثال: گلشن اقبال، ڈی ایچ اے، ناظم آباد"
            className="w-full p-3 bg-slate-50/80 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-600 focus:bg-white text-slate-900 leading-relaxed font-arabic"
          />
        </div>
      </div>

      {/* Items Section */}
      <div className="flex flex-col gap-3.5 pt-2">
        <div className="flex items-center justify-between border-b pb-3 border-slate-100">
          <div className="flex flex-col">
            <h3 className="text-base font-bold text-slate-900 leading-relaxed font-arabic">
              کام اور سامان کی تفصیل
            </h3>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
              Labor and Parts Breakdown
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addItem("labor")}
              className="px-3.5 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl min-h-[44px] flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="font-arabic">مزدوری</span>
            </button>
            <button
              type="button"
              onClick={() => addItem("part")}
              className="px-3.5 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-xl min-h-[44px] flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="font-arabic">سامان</span>
            </button>
          </div>
        </div>

        {job.items.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50/80 rounded-2xl border border-dashed border-slate-200 leading-relaxed">
            کوئی تفصیل درج نہیں ہے۔ اوپر بٹن سے مزدوری یا سامان شامل کریں۔
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {job.items.map((item, idx) => {
              const isMissingPrice = item.unit_price == null;
              return (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border transition-all ${
                    isMissingPrice
                      ? "border-amber-300 bg-amber-50/40 ring-1 ring-amber-300/40"
                      : "border-slate-200/90 bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span
                      className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                        item.kind === "labor"
                          ? "bg-emerald-100/80 text-emerald-800 border border-emerald-200/70"
                          : "bg-amber-100/80 text-amber-900 border border-amber-200/70"
                      }`}
                    >
                      <span className="font-arabic">{item.kind === "labor" ? "مزدوری" : "سامان"}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors flex items-center gap-1"
                      aria-label="حذف کریں"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف</span>
                    </button>
                  </div>

                  {/* Rate Card Preset Picker */}
                  {availableRates.length > 0 && item.kind === "labor" && (
                    <div className="mb-2.5">
                      <select
                        value={item.rate_card_id || ""}
                        onChange={(e) => handleRateCardSelect(idx, e.target.value)}
                        className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 focus:ring-1 focus:ring-emerald-600 font-arabic"
                      >
                        <option value="">ریٹ کارڈ سے منتخب کریں</option>
                        {availableRates.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} - {r.price ?? "N/A"} روپے ({r.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Description Input */}
                  <div className="mb-2.5">
                    <input
                      type="text"
                      value={item.desc}
                      onChange={(e) => handleItemChange(idx, { desc: e.target.value })}
                      placeholder="کام یا سامان کی تفصیل..."
                      className="w-full p-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-600 leading-relaxed text-slate-900 font-arabic"
                    />
                  </div>

                  {/* Qty & Unit Price */}
                  <div className="grid grid-cols-2 gap-3 items-center">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 leading-snug">
                        <span className="font-arabic">تعداد</span>
                        <span className="text-[10px] text-slate-400 font-normal mr-1">Quantity</span>
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) =>
                          handleItemChange(idx, {
                            qty: Math.max(1, parseInt(e.target.value) || 1),
                          })
                        }
                        className="w-full p-2 text-sm bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-600 leading-snug">
                          <span className="font-arabic">فی یونٹ قیمت</span>
                          <span className="text-[10px] text-slate-400 font-normal mr-1">Price PKR</span>
                        </label>
                        {isMissingPrice && (
                          <span className="text-[10px] text-rose-600 font-bold animate-pulse">
                            قیمت درج کریں
                          </span>
                        )}
                      </div>
                      <input
                        type="number"
                        placeholder="روپے"
                        value={item.unit_price ?? ""}
                        onChange={(e) =>
                          handleItemChange(idx, {
                            unit_price:
                              e.target.value === ""
                                ? null
                                : Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className={`w-full p-2 text-sm rounded-xl font-bold font-mono ${
                          isMissingPrice
                            ? "bg-amber-50 border-2 border-rose-500 text-rose-700"
                            : "bg-white border border-slate-200 text-slate-900"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Advance Paid & Notes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 leading-snug flex flex-col">
            <span className="font-arabic">وصول شدہ ایڈوانس</span>
            <span className="text-[10px] text-slate-400 font-normal">Advance Received</span>
          </label>
          <div className="relative">
            <input
              type="number"
              min={0}
              value={job.advance_paid}
              onChange={(e) =>
                updateField("advance_paid", Math.max(0, parseFloat(e.target.value) || 0))
              }
              className="w-full p-3 bg-slate-50/80 border border-slate-200 rounded-2xl text-sm font-bold text-emerald-700 focus:ring-2 focus:ring-emerald-600 font-mono"
            />
            <span className="absolute left-3 top-3 text-xs text-slate-400 font-semibold font-mono">
              PKR
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 leading-snug flex flex-col">
            <span className="font-arabic">اضافی نوٹس</span>
            <span className="text-[10px] text-slate-400 font-normal">Additional Notes</span>
          </label>
          <input
            type="text"
            value={job.notes || ""}
            onChange={(e) => updateField("notes", e.target.value)}
            placeholder="مثال: کام تسلی بخش مکمل ہوا"
            className="w-full p-3 bg-slate-50/80 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-600 leading-relaxed text-slate-900 font-arabic"
          />
        </div>
      </div>

      {/* Totals Summary (exclusively via totals()) */}
      <div className="p-4 bg-slate-900 text-white rounded-2xl flex flex-col gap-2.5 shadow-sm">
        <div className="flex justify-between items-center text-xs text-slate-300">
          <span className="font-arabic">کل رقم</span>
          <span className="font-bold text-sm text-white font-mono">Rs. {subtotal}</span>
        </div>
        <div className="flex justify-between items-center text-xs text-emerald-400">
          <span className="font-arabic">وصول شدہ ایڈوانس</span>
          <span className="font-bold text-sm font-mono">- Rs. {job.advance_paid}</span>
        </div>
        <div className="h-px bg-slate-800 my-0.5" />
        <div className="flex justify-between items-center text-sm font-bold">
          <div className="flex flex-col">
            <span className="text-base text-amber-300 leading-relaxed font-bold font-arabic">
              باقی واجب الادا
            </span>
            <span className="text-[10px] text-slate-400 font-normal uppercase tracking-wider">
              Net Balance Payable
            </span>
          </div>
          <span className="text-xl font-black text-amber-300 font-mono">
            Rs. {balance}
          </span>
        </div>

        {missingPrices.length > 0 && (
          <div className="mt-1 pt-2 border-t border-slate-800 text-xs text-amber-300 leading-relaxed flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span>توجہ: درج ذیل آئٹمز کی قیمت درج نہیں ہے: {missingPrices.join("، ")}</span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 py-3 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl font-bold flex flex-col items-center justify-center gap-0.5 transition-all active:scale-98 shadow-sm min-h-[48px]"
        >
          <span className="text-base leading-relaxed font-bold font-arabic">محفوظ کریں اور رسید دیکھیں</span>
          <span className="text-[10px] font-normal text-emerald-100 leading-tight">
            Save and Generate Invoice
          </span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl font-bold flex flex-col items-center justify-center gap-0.5 min-h-[48px] transition-colors"
        >
          <span className="text-sm leading-relaxed font-arabic">منسوخ کریں</span>
          <span className="text-[10px] font-normal text-slate-400 leading-tight">Cancel</span>
        </button>
      </div>
    </div>
  );
}