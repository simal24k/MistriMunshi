"use client";

import { useState } from "react";
import type { Trade, RateItem } from "@/lib/types";
import { useStore } from "@/lib/store";

export function RateCardEditor() {
  const { rateCards, updateRateItem, addRateItem, deleteRateItem, resetToSeed } = useStore();
  const [activeTab, setActiveTab] = useState<Trade>("electrician");

  // New item form state
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState<RateItem["unit"]>("job");
  const [newPrice, setNewPrice] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const tabs: { id: Trade; labelUr: string; labelEn: string; icon: string }[] = [
    { id: "electrician", labelUr: "الیکٹریشن", labelEn: "Electrician", icon: "⚡" },
    { id: "plumber", labelUr: "پلمبر", labelEn: "Plumber", icon: "🔧" },
    { id: "ac", labelUr: "اے سی", labelEn: "AC Tech", icon: "❄️" },
    { id: "other", labelUr: "دیگر", labelEn: "Other", icon: "🔨" },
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
    setSuccessMsg("نیا ریٹ کامیابی سے شامل کر لیا گیا! / New rate added successfully");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  return (
    <div className="w-full max-w-full overflow-hidden flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-3 border-slate-200">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-teal-800 leading-relaxed">
            مستری ریٹ کارڈ
          </h2>
          <div className="text-xs text-slate-500 leading-tight">
            Standard Rate Card Catalog
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (confirm("کیا آپ تمام ریٹ کارڈ اصل حالت میں واپس لانا چاہتے ہیں؟")) {
              resetToSeed();
            }
          }}
          className="text-xs text-slate-500 hover:text-teal-700 underline p-1.5 transition-colors"
        >
          ری سیٹ کریں (Reset)
        </button>
      </div>

      {/* Tabs / Trade Selector Cards */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all min-h-[52px] ${
                isActive
                  ? "bg-teal-700 text-white shadow-sm ring-1 ring-teal-800"
                  : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80"
              }`}
            >
              <span className="text-lg">{tab.icon}</span>
              <span className="text-xs font-bold leading-relaxed">{tab.labelUr}</span>
              <span className="text-[10px] opacity-80 leading-tight font-normal">{tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-xl text-xs text-center font-medium leading-relaxed shadow-sm">
          {successMsg}
        </div>
      )}

      {/* Rates List */}
      <div className="flex flex-col gap-2.5 w-full">
        <div className="flex justify-between items-center text-xs font-bold text-slate-500 px-1">
          <span>سروس کا نام و تفصیل / Service Name</span>
          <span>ریٹ (روپے) / Rate (PKR)</span>
        </div>

        {currentRates.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-white rounded-xl border border-dashed border-slate-300 leading-relaxed shadow-sm">
            اس شعبے کیلئے کوئی ریٹ درج نہیں ہے۔ نیچے فارم سے شامل کریں۔
          </div>
        ) : (
          currentRates.map((item) => (
            <div
              key={item.id}
              className="p-3.5 bg-white rounded-xl border border-slate-200/90 shadow-sm flex flex-col gap-2.5 overflow-hidden w-full max-w-full"
            >
              {/* Row 1: Name input and cleanly placed delete button inside top-left corner in RTL */}
              <div className="flex items-center justify-between gap-2 w-full min-w-0">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => handleNameChange(item, e.target.value)}
                  className="flex-1 min-w-0 p-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 leading-relaxed"
                />
                <button
                  type="button"
                  onClick={() => deleteRateItem(activeTab, item.id)}
                  className="shrink-0 w-8 h-8 flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-sm font-bold transition-colors"
                  title="حذف کریں / Delete"
                  aria-label="Delete rate item"
                >
                  ✕
                </button>
              </div>

              {/* Row 2: Unit description badge and formatted rate input */}
              <div className="flex items-center justify-between gap-2 w-full min-w-0 text-xs">
                <div className="flex items-center gap-1.5 text-slate-600 shrink-0">
                  <span>یونٹ:</span>
                  <span className="font-semibold bg-slate-100 px-2 py-0.5 rounded text-slate-800 leading-snug">
                    {item.unit === "job"
                      ? "مکمل کام (Job)"
                      : item.unit === "piece"
                      ? "فی عدد (Piece)"
                      : item.unit === "point"
                      ? "فی پوائنٹ (Point)"
                      : "وزٹ فیس (Visit)"}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
                  <span className="font-bold text-teal-800">Rs.</span>
                  <input
                    type="number"
                    value={item.price ?? ""}
                    onChange={(e) => handlePriceChange(item, e.target.value)}
                    placeholder="قیمت"
                    className="w-20 sm:w-24 p-1.5 text-sm font-bold text-left bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 font-mono"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add New Rate Item Form */}
      <form
        onSubmit={handleAdd}
        className="p-4 bg-white border border-slate-200/90 rounded-2xl flex flex-col gap-3.5 shadow-sm mt-2 overflow-hidden w-full"
      >
        <div className="flex flex-col gap-0.5">
          <div className="text-base font-bold text-teal-800 leading-relaxed">
            نیا ریٹ شامل کریں
          </div>
          <div className="text-xs text-slate-500 leading-tight">
            Add New Rate to Catalog
          </div>
        </div>

        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="کام کا نام، مثلاً: واشنگ مشین موٹر وائنڈنگ"
          className="w-full p-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 leading-relaxed"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-bold mb-1 leading-snug text-slate-700">یونٹ کی قسم / Unit:</label>
            <select
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as RateItem["unit"])}
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:ring-2 focus:ring-teal-600"
            >
              <option value="job">مکمل کام (Per Job)</option>
              <option value="piece">فی عدد (Per Piece)</option>
              <option value="point">فی پوائنٹ (Per Point)</option>
              <option value="visit">صرف وزٹ فیس (Visit Fee)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1 leading-snug text-slate-700">قیمت / Price (PKR):</label>
            <input
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="مثلاً: 1200"
              className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-bold font-mono text-slate-900 focus:ring-2 focus:ring-teal-600"
              dir="ltr"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={!newName.trim()}
          className="py-3 px-4 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 disabled:opacity-40 min-h-[48px] shadow-sm transition-colors"
        >
          <span className="text-sm leading-relaxed">+ ریٹ لسٹ میں شامل کریں</span>
          <span className="text-xs text-white/80 leading-tight font-normal">Add To Rate Card</span>
        </button>
      </form>
    </div>
  );
}
