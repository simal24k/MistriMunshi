"use client";

import { useState } from "react";
import type { JobCard, Item, Trade, RateItem } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";

interface JobCardEditorProps {
  initialJob: JobCard;
  onSave: (savedJob: JobCard) => void;
  onCancel: () => void;
}

export function JobCardEditor({ initialJob, onSave, onCancel }: JobCardEditorProps) {
  const { rateCards } = useStore();
  const [job, setJob] = useState<JobCard>({
    ...initialJob,
    customer_name: initialJob.customer_name || "",
    customer_phone: initialJob.customer_phone || "",
    area: initialJob.area || "",
    notes: initialJob.notes || "",
    advance_paid: initialJob.advance_paid ?? 0,
    items: initialJob.items?.length ? initialJob.items : [],
    unclear: initialJob.unclear || [],
    confidence: initialJob.confidence || "high",
  });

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
      desc: kind === "labor" ? "نئی مزدوری / New Labor" : "نیا سامان / New Part",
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
    <div className="w-full flex flex-col gap-5 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-3 border-slate-200">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-teal-800 leading-relaxed">
            کام کا اندراج اور جانچ
          </h2>
          <div className="text-xs text-slate-500 font-medium leading-tight">
            Review & Confirm Job Card
          </div>
        </div>
        <div className="flex items-center gap-2">
          {job.confidence === "low" && (
            <span className="px-2.5 py-1 bg-amber-50 text-amber-800 text-xs font-semibold rounded-md border border-amber-300">
              مشکوک آواز / Low Confidence
            </span>
          )}
        </div>
      </div>

      {/* Unclear Warning Banner */}
      {job.unclear && job.unclear.length > 0 && (
        <div className="p-3.5 bg-amber-50/80 border border-amber-300 rounded-xl flex flex-col gap-2 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 text-amber-600 flex-shrink-0"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-sm font-bold leading-relaxed">توجہ طلب نکات / Unclear Points</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-amber-900 font-medium pr-1 leading-relaxed">
            {job.unclear.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Customer & Trade Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Trade Selector */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 leading-snug">
            شعبہ / Trade
          </label>
          <select
            value={job.trade}
            onChange={(e) => updateField("trade", e.target.value as Trade)}
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-800"
          >
            <option value="electrician">⚡ الیکٹریشن (Electrician)</option>
            <option value="plumber">🔧 پلمبر (Plumber)</option>
            <option value="ac">❄️ اے سی ٹیکنیشن (AC)</option>
            <option value="other">🔨 دیگر کاریگر (Other)</option>
          </select>
        </div>

        {/* Customer Name */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 leading-snug">
            گاہک کا نام / Customer Name
          </label>
          <input
            type="text"
            value={job.customer_name || ""}
            onChange={(e) => updateField("customer_name", e.target.value)}
            placeholder="مثال: طارق صاحب"
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 leading-relaxed"
          />
        </div>

        {/* Customer Phone */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 leading-snug">
            فون نمبر / Phone Number
          </label>
          <input
            type="tel"
            value={job.customer_phone || ""}
            onChange={(e) => updateField("customer_phone", e.target.value)}
            placeholder="03001234567"
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 font-mono"
            dir="ltr"
          />
        </div>

        {/* Area */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 leading-snug">
            علاقہ / Area (Karachi)
          </label>
          <input
            type="text"
            value={job.area || ""}
            onChange={(e) => updateField("area", e.target.value)}
            placeholder="مثال: گلشن بلاک 5، ڈی ایچ اے، ناظم آباد"
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 leading-relaxed"
          />
        </div>
      </div>

      {/* Items Section */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between border-b pb-2 border-slate-200">
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-bold text-teal-800 leading-relaxed">
              کام اور سامان کی تفصیل
            </h3>
            <div className="text-xs text-slate-500 font-medium leading-tight">
              Labor & Parts Items
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addItem("labor")}
              className="px-3 py-2 text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white rounded-lg min-h-[40px] leading-snug shadow-sm transition-colors"
            >
              + مزدوری (Labor)
            </button>
            <button
              type="button"
              onClick={() => addItem("part")}
              className="px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-lg min-h-[40px] leading-snug shadow-sm transition-colors"
            >
              + سامان (Part)
            </button>
          </div>
        </div>

        {job.items.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300 leading-relaxed">
            کوئی تفصیل درج نہیں ہے۔ اوپر بٹن سے مزدوری یا سامان شامل کریں۔
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {job.items.map((item, idx) => {
              const isMissingPrice = item.unit_price == null;
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border transition-all ${
                    isMissingPrice
                      ? "border-amber-400 bg-amber-50/60 ring-2 ring-amber-400/20"
                      : "border-slate-200 bg-slate-50/70"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        item.kind === "labor"
                          ? "bg-teal-100 text-teal-800 border border-teal-200"
                          : "bg-amber-100 text-amber-900 border border-amber-200"
                      }`}
                    >
                      {item.kind === "labor" ? "مزدوری (Labor)" : "سامان (Part)"}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      className="text-rose-500 hover:text-rose-700 text-xs font-bold px-2 py-1 rounded hover:bg-rose-50 transition-colors"
                      aria-label="حذف کریں"
                    >
                      ✕ حذف
                    </button>
                  </div>

                  {/* Rate Card Preset Picker */}
                  {availableRates.length > 0 && item.kind === "labor" && (
                    <div className="mb-2">
                      <select
                        value={item.rate_card_id || ""}
                        onChange={(e) => handleRateCardSelect(idx, e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:ring-1 focus:ring-teal-600"
                      >
                        <option value="">-- ریٹ کارڈ سے منتخب کریں (Select Rate) --</option>
                        {availableRates.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} - {r.price ?? "N/A"} روپے ({r.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Description Input */}
                  <div className="mb-2">
                    <input
                      type="text"
                      value={item.desc}
                      onChange={(e) => handleItemChange(idx, { desc: e.target.value })}
                      placeholder="کام یا سامان کی تفصیل..."
                      className="w-full p-2 text-sm bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 leading-relaxed text-slate-900"
                    />
                  </div>

                  {/* Qty & Unit Price */}
                  <div className="grid grid-cols-2 gap-2.5 items-center">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 leading-snug">
                        تعداد / Qty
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
                        className="w-full p-1.5 text-sm bg-white border border-slate-200 rounded-lg font-bold text-slate-900"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-slate-600 leading-snug">
                          فی یونٹ قیمت / Price
                        </label>
                        {isMissingPrice && (
                          <span className="text-[10px] text-rose-600 font-bold animate-pulse">
                            قیمت درج کریں!
                          </span>
                        )}
                      </div>
                      <input
                        type="number"
                        placeholder="روپے (PKR)"
                        value={item.unit_price ?? ""}
                        onChange={(e) =>
                          handleItemChange(idx, {
                            unit_price:
                              e.target.value === ""
                                ? null
                                : Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className={`w-full p-1.5 text-sm rounded-lg font-bold font-mono ${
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
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 leading-snug">
            ایڈوانس رقم (وصول شدہ) / Advance Paid
          </label>
          <div className="relative">
            <input
              type="number"
              min={0}
              value={job.advance_paid}
              onChange={(e) =>
                updateField("advance_paid", Math.max(0, parseFloat(e.target.value) || 0))
              }
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-emerald-700 focus:ring-2 focus:ring-teal-600 font-mono"
            />
            <span className="absolute left-3 top-2.5 text-xs text-slate-400 font-semibold">
              PKR
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5 leading-snug">
            اضافی نوٹس / Notes
          </label>
          <input
            type="text"
            value={job.notes || ""}
            onChange={(e) => updateField("notes", e.target.value)}
            placeholder="مثال: کام چیک کر کے تسلی کر دی ہے"
            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-teal-600 leading-relaxed text-slate-900"
          />
        </div>
      </div>

      {/* Totals Summary (exclusively via totals()) */}
      <div className="p-4 bg-teal-900 text-white rounded-xl flex flex-col gap-2.5 shadow-sm">
        <div className="flex justify-between items-center text-xs text-teal-100">
          <span>کل رقم / Subtotal:</span>
          <span className="font-bold text-sm text-white font-mono">Rs. {subtotal}</span>
        </div>
        <div className="flex justify-between items-center text-xs text-emerald-300">
          <span>وصول شدہ ایڈوانس / Advance:</span>
          <span className="font-bold text-sm font-mono">- Rs. {job.advance_paid}</span>
        </div>
        <div className="h-px bg-teal-700/50 my-0.5" />
        <div className="flex justify-between items-center text-sm font-bold">
          <div className="flex flex-col gap-0.5">
            <span className="text-base text-amber-300 leading-relaxed font-bold">
              باقی واجب الادا
            </span>
            <span className="text-xs text-teal-200 leading-tight">Net Balance Payable</span>
          </div>
          <span className="text-xl font-black text-amber-300 font-mono">
            Rs. {balance}
          </span>
        </div>

        {missingPrices.length > 0 && (
          <div className="mt-1 pt-2 border-t border-teal-800 text-xs text-amber-300 leading-relaxed">
            ⚠️ توجہ: درج ذیل آئٹمز کی قیمت درج نہیں ہے: {missingPrices.join("، ")}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 py-3 px-4 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1 transition-all active:scale-98 shadow-sm min-h-[48px]"
        >
          <span className="text-base leading-relaxed font-bold">محفوظ کریں اور رسید دیکھیں</span>
          <span className="text-xs font-normal text-white/80 leading-tight">
            Save & Generate Invoice
          </span>
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors"
        >
          <span className="text-sm leading-relaxed">منسوخ کریں</span>
          <span className="text-xs font-normal text-slate-500 leading-tight">Cancel</span>
        </button>
      </div>
    </div>
  );
}
