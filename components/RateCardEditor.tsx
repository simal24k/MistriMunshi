"use client";

import { useState } from "react";
import type { Trade, RateItem } from "@/lib/types";
import { useStore } from "@/lib/store";
import {
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";

export function RateCardEditor() {
  const { rateCards, updateRateItem, addRateItem, deleteRateItem, resetToSeed } = useStore();
  const [activeTab, setActiveTab] = useState<Trade>("electrician");

  // New item form state
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState<RateItem["unit"]>("job");
  const [newPrice, setNewPrice] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const tabs: { id: Trade; labelUr: string; labelEn: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "electrician", labelUr: "الیکٹریشن", labelEn: "Electrician", icon: Zap },
    { id: "plumber", labelUr: "پلمبر", labelEn: "Plumber", icon: Wrench },
    { id: "ac", labelUr: "اے سی", labelEn: "AC Tech", icon: Snowflake },
    { id: "other", labelUr: "دیگر", labelEn: "Other", icon: Hammer },
  ];

  const currentRates: RateItem[] = rateCards[activeTab] || [];

  const handlePriceChange = (item: RateItem, val: string) => {
    const num = val === "" ? null : parseFloat(val);
    updateRateItem(activeTab, { ...item, price: num });
  };

  const handleNameChange = (item: RateItem, val: string) => {
    updateRateItem(activeTab, { ...item, name: val });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    addRateItem(activeTab, {
      name: newName.trim(),
      unit: newUnit,
      price: newPrice ? parseFloat(newPrice) : null,
    });

    setNewName("");
    setNewPrice("");
    setSuccessMsg("نیا ریٹ کامیابی سے شامل کر لیا گیا");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  return (
    <div className="w-full max-w-full overflow-hidden flex flex-col gap-4">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-3 border-slate-200 px-1">
        <div className="flex flex-col text-right">
          <h2 className="text-base font-bold text-slate-800 leading-tight">
            مستری ریٹ کارڈ
          </h2>
          <span className="text-xs text-slate-500">
            Standard Rate Card Catalog
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            if (confirm("کیا آپ تمام ریٹ کارڈ اصل حالت میں واپس لانا چاہتے ہیں؟")) {
              resetToSeed();
            }
          }}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-teal-800 p-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>ری سیٹ کریں Reset</span>
        </button>
      </div>

      {/* Trade Selector Tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100/80 rounded-2xl border border-slate-200/80">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-2.5 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                isActive
                  ? "bg-teal-800 text-white shadow-2xs ring-1 ring-teal-900"
                  : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-xs font-bold leading-tight">{tab.labelUr}</span>
              <span className="text-[10px] opacity-80 leading-none font-normal">{tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs text-center font-medium leading-relaxed flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Rates List */}
      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between text-xs font-bold text-slate-600 px-2">
          <span>سروس کا نام و تفصیل Service</span>
          <span>ریٹ روپے Rate PKR</span>
        </div>

        {currentRates.length === 0 ? (
          <div className="p-6 text-center text-slate-400 bg-white rounded-2xl border border-slate-200 text-xs">
            کوئی ریٹ موجود نہیں ہے۔ نیا ریٹ شامل کریں۔
          </div>
        ) : (
          currentRates.map((item) => (
            <div
              key={item.id}
              className="p-3 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col gap-2 w-full max-w-full overflow-hidden"
            >
              {/* Row 1: Delete Button & Name Input */}
              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  onClick={() => deleteRateItem(activeTab, item.id)}
                  title="حذف کریں / Delete item"
                  className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 border border-rose-200 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>

                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => handleNameChange(item, e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 font-medium focus:outline-none focus:ring-1 focus:ring-teal-700 bg-slate-50/50"
                  placeholder="سروس کا نام"
                />
              </div>

              {/* Row 2: Price Input & Unit Pill */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-teal-800 font-mono">Rs.</span>
                  <input
                    type="number"
                    value={item.price ?? ""}
                    onChange={(e) => handlePriceChange(item, e.target.value)}
                    className="w-24 px-2.5 py-1 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-700 bg-slate-50/50 tabular-nums"
                    placeholder="ریٹ درج کریں"
                  />
                </div>

                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 font-medium text-slate-700">
                    {item.unit === "point"
                      ? "فی پوائنٹ Point"
                      : item.unit === "piece"
                      ? "فی عدد Piece"
                      : item.unit === "visit"
                      ? "فی چکر Visit"
                      : "فی جاب Job"}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add New Rate Item Form */}
      <form
        onSubmit={handleAdd}
        className="p-4 bg-white rounded-3xl border border-teal-200/80 shadow-2xs flex flex-col gap-3 mt-1"
      >
        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900 border-b border-slate-100 pb-2">
          <Plus className="w-4 h-4 text-teal-700" />
          <span>نیا ریٹ شامل کریں Add New Rate Item</span>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-slate-700 text-right">
            سروس یا کام کا نام Service Name:
          </label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="مثال: واشنگ مشین موٹر وائنڈنگ"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-700 bg-slate-50/50"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 text-right">
              یونٹ Unit:
            </label>
            <select
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as RateItem["unit"])}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-700 bg-slate-50/50"
            >
              <option value="job">فی جاب Per Job</option>
              <option value="point">فی پوائنٹ Point</option>
              <option value="piece">فی عدد Piece</option>
              <option value="visit">فی چکر Visit</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 text-right">
              ریٹ PKR:
            </label>
            <input
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="مثال: 1200"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-700 bg-slate-50/50 tabular-nums"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-2xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs mt-1"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>ریٹ کارڈ میں محفوظ کریں Save to Rate Card</span>
        </button>
      </form>
    </div>
  );
}
