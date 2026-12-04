"use client";

import { useState, useRef } from "react";
import type { Trade } from "@/lib/types";
import {
  Camera,
  AlertTriangle,
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  Sparkles,
} from "lucide-react";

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
            mime: "image/jpeg",
            trade,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const items: ChecklistItem[] = [];

          if (data.safety_note) {
            items.push({
              id: "safety-note",
              textUr: data.safety_note,
              textEn: "Mandatory Safety Caution",
              checked: false,
              required: true,
            });
          }

          if (Array.isArray(data.things_to_check)) {
            data.things_to_check.forEach((item: string, idx: number) => {
              items.push({
                id: `check-${idx}`,
                textUr: item,
                textEn: "Diagnostic Check",
                checked: false,
                required: true,
              });
            });
          }

          if (Array.isArray(data.parts_to_bring)) {
            data.parts_to_bring.forEach((part: string, idx: number) => {
              items.push({
                id: `part-${idx}`,
                textUr: `سامان: ${part}`,
                textEn: "Required Tool/Part",
                checked: false,
                required: false,
              });
            });
          }

          if (Array.isArray(data.visible_items)) {
            data.visible_items.forEach((item: string, idx: number) => {
              items.push({
                id: `vis-${idx}`,
                textUr: `مشاہدہ: ${item}`,
                textEn: "Visible Observation",
                checked: true,
                required: false,
              });
            });
          }

          if (items.length > 0) {
            setChecklist(items);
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
    <div className="w-full flex flex-col gap-4">
      {/* Header */}
      <div className="border-b pb-3 border-slate-200 px-1">
        <div className="flex flex-col text-right">
          <h2 className="text-base font-bold text-slate-800 leading-tight">
            فوٹو چیک لسٹ اور معائنہ
          </h2>
          <span className="text-xs text-slate-500">
            Photo Inspection and Safety Checklist
          </span>
        </div>
      </div>

      {/* MANDATORY SAFETY BANNER (Rule 8) */}
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-3xl flex flex-col gap-2 shadow-2xs">
        <div className="flex items-center gap-2 text-rose-800 font-bold">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="text-sm font-bold leading-tight">
            لازمی سیفٹی انتباہ Mandatory Safety Caution
          </span>
        </div>
        <p className="text-xs text-slate-800 font-medium leading-relaxed" dir="rtl">
          مین سوئچ یا گیس والو ہمیشہ پہلے بند کریں۔ لائیو وائر (زندہ تار) یا کھلی گیس کو
          ہرگز ہاتھ نہ لگائیں۔ کسی بھی معائنے سے قبل پاور سپلائی کی تصدیق لازمی ہے۔
        </p>
        <span className="text-[11px] text-slate-500 font-mono leading-tight" dir="ltr">
          Never handle live wires or unsealed gas valves. Ensure breaker or gas cutoff before inspection.
        </span>
      </div>

      {/* Trade Selector */}
      <div className="flex flex-col gap-1.5">
        <label className="block text-xs font-bold text-slate-700 leading-snug px-1">
          کام کا شعبہ Select Trade
        </label>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { id: "electrician", icon: Zap, label: "برقی", en: "Elec" },
              { id: "plumber", icon: Wrench, label: "پلمبر", en: "Plumb" },
              { id: "ac", icon: Snowflake, label: "اے سی", en: "AC" },
              { id: "other", icon: Hammer, label: "دیگر", en: "Other" },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTrade(t.id);
                  if (imagePreview) generateFallbackChecklist(t.id);
                }}
                className={`py-2.5 px-2 rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                  trade === t.id
                    ? "bg-teal-800 text-white shadow-2xs ring-1 ring-teal-900"
                    : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="leading-tight">{t.label}</span>
                <span className="text-[10px] opacity-80 leading-none font-normal">{t.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Photo Capture & Upload Box */}
      <div className="bg-white p-5 rounded-3xl border-2 border-dashed border-teal-600/30 flex flex-col items-center text-center gap-3">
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
            <div className="relative w-full max-h-56 overflow-hidden rounded-2xl border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview}
                alt="Job inspection"
                className="w-full h-auto object-cover max-h-56"
              />
              <span className="absolute bottom-2 left-2 px-2.5 py-0.5 bg-black/70 text-white text-[10px] rounded-full font-mono">
                Max 1024px JPEG (0.75)
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs text-teal-800 underline font-bold mt-1 py-1"
            >
              دوسری تصویر تبدیل کریں Change Photo
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-2">
            <div className="w-14 h-14 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center">
              <Camera className="w-7 h-7" />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-slate-800">
                کام یا سامان کی تصویر کھینچیں
              </span>
              <span className="text-xs text-slate-500">
                Take Photo or Upload Inspection
              </span>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-2 py-2.5 px-5 rounded-2xl bg-teal-800 hover:bg-teal-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
            >
              <Camera className="w-4 h-4" />
              <span>کیمرہ کھولیں یا فائل منتخب کریں Open Camera</span>
            </button>
          </div>
        )}

        {isAnalyzing && (
          <div className="flex items-center gap-2 text-xs text-teal-800 font-bold animate-pulse">
            <Sparkles className="w-4 h-4 animate-spin text-teal-600" />
            <span>تصویر کا تجزیہ ہو رہا ہے Analyzing Photo</span>
          </div>
        )}

        {errorMsg && (
          <div className="text-xs text-rose-600 bg-rose-50 p-2 rounded-xl border border-rose-200 w-full">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Generated Checklist */}
      {checklist.length > 0 && (
        <div className="flex flex-col gap-2.5 bg-white p-4 rounded-3xl border border-slate-200/90 shadow-2xs">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-800">
              سیفٹی چیک لسٹ Safety Checklist
            </span>
            <span className="text-xs font-bold font-mono text-teal-800">
              {completedCount} / {checklist.length} مکمل
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {checklist.map((item) => (
              <label
                key={item.id}
                className="flex items-start gap-2.5 p-2.5 rounded-2xl hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleCheck(item.id)}
                  className="mt-1 w-4 h-4 text-teal-800 rounded focus:ring-teal-700"
                />
                <div className="flex flex-col text-right">
                  <span
                    className={`text-xs font-medium leading-snug ${
                      item.checked ? "line-through text-slate-400" : "text-slate-800"
                    }`}
                  >
                    {item.textUr}
                  </span>
                  <span className="text-[10px] text-slate-400 leading-tight">
                    {item.textEn}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
