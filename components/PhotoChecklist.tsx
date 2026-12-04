"use client";

import { useState, useRef } from "react";
import type { Trade } from "@/lib/types";

interface ChecklistItem {
  id: string;
  textUr: string;
  textEn: string;
  checked: boolean;
  required: boolean;
}

export function PhotoChecklist() {
  const [trade, setTrade] = useState<Trade>("electrician");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Resize image via HTML <canvas> (max 1024px dimension, JPEG 0.75 quality)
  const resizeImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          const maxDim = 1024;

          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas context not available"));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("Failed to load image"));
        img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setIsAnalyzing(true);

    try {
      const resizedBase64 = await resizeImage(file);
      setImagePreview(resizedBase64);

      const b64Data = resizedBase64.split(",")[1];

      try {
        const res = await fetch("/api/photo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: b64Data,
            trade,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.checklist)) {
            setChecklist(data.checklist);
            setIsAnalyzing(false);
            return;
          }
        }
        generateFallbackChecklist(trade);
      } catch (apiErr) {
        console.warn("POST /api/photo failed or not live, using fallback checklist:", apiErr);
        generateFallbackChecklist(trade);
      }
    } catch (err) {
      console.error("Error processing photo:", err);
      setErrorMsg("تصویر کا سائز تبدیل کرنے میں مسئلہ ہوا۔ دوبارہ کوشش کریں۔");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateFallbackChecklist = (currentTrade: Trade) => {
    const tradeChecks: Record<Trade, ChecklistItem[]> = {
      electrician: [
        {
          id: "e1",
          textUr: "مین ڈی بی / بریکر بند کر کے ٹیسٹر سے تصدیق کی",
          textEn: "Main breaker shut off & verified zero voltage with tester",
          checked: false,
          required: true,
        },
        {
          id: "e2",
          textUr: "تمام تاروں کے جوڑ پر انسولیشن ٹیپ / تھرموفٹ مضبوط لگی ہے",
          textEn: "All wire joints properly insulated and secured",
          checked: false,
          required: true,
        },
        {
          id: "e3",
          textUr: "ارتھنگ اور نیوٹرل کا تعلق درست ہے",
          textEn: "Neutral and earth grounding verified safe",
          checked: false,
          required: false,
        },
        {
          id: "e4",
          textUr: "سوئچ بورڈ پر پیچ مکمل کسے ہوئے ہیں اور لوڈ چیک کر لیا",
          textEn: "Faceplate tightened and load tested under normal current",
          checked: false,
          required: false,
        },
      ],
      plumber: [
        {
          id: "p1",
          textUr: "مین والو بند کر کے لائن میں پانی کا دباؤ فارغ کیا",
          textEn: "Main supply valve shut off and line pressure depressurized",
          checked: false,
          required: true,
        },
        {
          id: "p2",
          textUr: "تھریڈ والے جوڑوں پر ٹیفلون ٹیپ مناسب مقدار میں استعمال کی",
          textEn: "Teflon tape applied properly to all threaded joints",
          checked: false,
          required: true,
        },
        {
          id: "p3",
          textUr: "پانی کا والو کھول کر 5 منٹ تک کوئی لیکیج یا قطرہ نہیں پایا گیا",
          textEn: "Water reopened and checked 5 min for zero leaks or drops",
          checked: false,
          required: true,
        },
        {
          id: "p4",
          textUr: "کام کی جگہ سے کچرا اور پرانے پرزے صاف کر دیے",
          textEn: "Work area cleaned of debris and old replaced washers",
          checked: false,
          required: false,
        },
      ],
      ac: [
        {
          id: "a1",
          textUr: "یونٹ کا الیکٹرک بریکر بند کر کے کیپیسٹر ڈسچارج کیا",
          textEn: "AC breaker turned off and high-voltage capacitor discharged",
          checked: false,
          required: true,
        },
        {
          id: "a2",
          textUr: "انڈور فلٹر اور کولنگ کوائل مکمل دھل کر صاف ہو گئی",
          textEn: "Indoor air filters and evaporator coil washed and cleared",
          checked: false,
          required: false,
        },
        {
          id: "a3",
          textUr: "ڈرین پائپ سے پانی کا اخراج بلارکاوٹ چیک کیا",
          textEn: "Drain pipe tested for smooth uninterrupted gravity water flow",
          checked: false,
          required: true,
        },
        {
          id: "a4",
          textUr: "ایمپیر میٹر سے چلتے ہوئے کرنٹ اور گیس پریشر کی تصدیق کی",
          textEn: "Operating amperage and refrigerant suction pressure logged",
          checked: false,
          required: false,
        },
      ],
      other: [
        {
          id: "o1",
          textUr: "کام شروع کرنے سے قبل خطرات کا جائزہ لے لیا",
          textEn: "Pre-job site risk and utility hazards assessed",
          checked: false,
          required: true,
        },
        {
          id: "o2",
          textUr: "فٹنگ مضبوط اور معیاری اوزاروں سے کی گئی",
          textEn: "Fittings secured with proper tools to specification",
          checked: false,
          required: true,
        },
        {
          id: "o3",
          textUr: "گاہک کو چلا کر کام کا معائنہ کرا دیا",
          textEn: "Customer physically inspected and approved operation",
          checked: false,
          required: false,
        },
      ],
    };

    setChecklist(tradeChecks[currentTrade] || tradeChecks.other);
  };

  const toggleCheck = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const completedCount = checklist.filter((c) => c.checked).length;

  return (
    <div className="w-full flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="border-b pb-3 border-slate-200">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-teal-800 leading-relaxed">
            فوٹو چیک لسٹ اور معائنہ
          </h2>
          <div className="text-xs text-slate-500 leading-tight">
            Photo Inspection & Safety Checklist (Gemini Assisted)
          </div>
        </div>
      </div>

      {/* MANDATORY SAFETY BANNER (Rule 8) */}
      <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl flex flex-col gap-2.5">
        <div className="flex items-center gap-2 text-rose-700 font-bold">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6 flex-shrink-0"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <span className="text-base text-rose-700 font-bold leading-relaxed">
            ⚠️ لازمی سیفٹی انتباہ / MANDATORY SAFETY CAUTION
          </span>
        </div>
        <p className="text-xs text-slate-800 font-medium leading-relaxed" dir="rtl">
          مین سوئچ / گیس والو ہمیشہ پہلے بند کریں۔ لائیو وائر (زندہ تار) یا کھلی گیس کو
          ہرگز ہاتھ نہ لگائیں! کسی بھی معائنے سے قبل پاور سپلائی کی تصدیق لازمی ہے۔
        </p>
        <div className="text-[11px] text-slate-500 font-mono leading-tight" dir="ltr">
          Never handle live wires or unsealed gas valves. Ensure breaker/gas cutoff before inspection.
        </div>
      </div>

      {/* Trade Selector */}
      <div className="flex flex-col gap-1.5">
        <label className="block text-xs font-bold text-slate-700 leading-snug">
          کام کا شعبہ منتخب کریں / Select Trade:
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: "electrician", label: "⚡ برقی", en: "Elec" },
              { id: "plumber", label: "🔧 پلمبر", en: "Plumb" },
              { id: "ac", label: "❄️ اے سی", en: "AC" },
              { id: "other", label: "🔨 دیگر", en: "Other" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTrade(t.id);
                if (imagePreview) generateFallbackChecklist(t.id);
              }}
              className={`py-3 px-2 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 min-h-[52px] transition-all ${
                trade === t.id
                  ? "bg-teal-700 text-white shadow-sm ring-1 ring-teal-800"
                  : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50"
              }`}
            >
              <span className="leading-none">{t.label}</span>
              <span className="text-[10px] opacity-80 leading-tight font-normal">{t.en}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Photo Capture & Upload Box */}
      <div className="bg-white p-4 rounded-2xl border-2 border-dashed border-teal-600/30 flex flex-col items-center text-center gap-3">
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
          id="photo-input"
        />

        {imagePreview ? (
          <div className="flex flex-col items-center gap-2.5 w-full">
            <div className="relative w-full max-h-56 overflow-hidden rounded-xl border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview}
                alt="Job inspection"
                className="w-full h-auto object-cover max-h-56"
              />
              <span className="absolute bottom-2 left-2 px-2.5 py-1 bg-black/70 text-white text-[10px] rounded font-mono">
                Max 1024px JPEG (0.75)
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-teal-700 underline font-bold mt-1 py-1"
            >
              دوسری تصویر لیں / Retake Photo
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5 py-4">
            <div className="w-16 h-16 rounded-full bg-teal-50 border border-teal-200/80 flex items-center justify-center text-2xl text-teal-800">
              📸
            </div>
            <div className="flex flex-col gap-0.5 items-center">
              <div className="text-base font-bold text-slate-900 leading-relaxed">
                کام یا سامان کی تصویر کھینچیں
              </div>
              <div className="text-xs text-slate-500 max-w-xs leading-relaxed">
                تصویر خودکار طور پر 1024px کینوس پر ری سائز ہوگی اور سیفٹی چیک لسٹ بنے گی
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 py-3 px-6 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1 shadow-sm min-h-[48px] transition-colors"
            >
              <span className="text-sm leading-relaxed">کیمرہ کھولیں یا فائل منتخب کریں</span>
              <span className="text-xs leading-tight font-normal text-teal-100">Take Photo / Upload</span>
            </button>
          </div>
        )}
      </div>

      {isAnalyzing && (
        <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 flex items-center justify-center gap-3 animate-pulse">
          <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-teal-800 leading-relaxed">
            تصویر کا تجزیہ اور سیفٹی پوائنٹس تیار ہو رہے ہیں...
          </span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 text-rose-700 rounded-xl text-xs border border-rose-200 leading-relaxed">
          {errorMsg}
        </div>
      )}

      {/* Generated Checklist */}
      {checklist.length > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col gap-3">
          <div className="flex justify-between items-center border-b pb-2 border-slate-100">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-base font-bold text-slate-900 leading-relaxed">
                کام کے بعد تسلی کی چیک لسٹ
              </h3>
              <div className="text-xs text-slate-500 leading-tight">Quality & Safety Check Items</div>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                completedCount === checklist.length
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                  : "bg-teal-100 text-teal-800 border border-teal-200"
              }`}
            >
              {completedCount} / {checklist.length} تصدیق شدہ
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {checklist.map((item) => (
              <label
                key={item.id}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all min-h-[48px] ${
                  item.checked
                    ? "bg-emerald-50/80 border-emerald-300"
                    : "bg-slate-50 border-slate-200 hover:border-teal-400"
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleCheck(item.id)}
                  className="w-5 h-5 mt-1 rounded text-teal-700 focus:ring-teal-600 cursor-pointer"
                />
                <div className="flex-1">
                  <div
                    className={`text-xs font-bold leading-relaxed ${
                      item.checked ? "text-emerald-700 line-through" : "text-slate-900"
                    }`}
                  >
                    {item.textUr}
                    {item.required && (
                      <span className="text-[10px] text-rose-600 mr-1 font-semibold">(لازمی)</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5 leading-tight">
                    {item.textEn}
                  </div>
                </div>
              </label>
            ))}
          </div>

          {completedCount === checklist.length && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-center text-xs font-bold leading-relaxed shadow-sm">
              ✓ تمام سیفٹی اور کوالٹی مراحل مکمل تصدیق ہو چکے ہیں!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
