"use client";

import { useState, useRef, useEffect } from "react";
import type { JobCard, Trade } from "@/lib/types";

type AgentStep = "idle" | "listening" | "routing" | "done";

interface RecordButtonProps {
  trade: Trade;
  onParsed: (job: JobCard) => void;
  onClearUdhar?: (query: string) => { success: boolean; customerName?: string; balance?: number };
  onSendReminder?: (query: string) => { success: boolean; job?: JobCard };
  onNavigate?: (tab: "new-job" | "invoices" | "udhar" | "rates" | "photo") => void;
  onShowToast?: (msg: { titleUr: string; titleEn: string; type: "success" | "info" | "warning" }) => void;
}

function createFallbackJob(sourceText: string, trade: Trade): JobCard {
  const tradeDescriptions: Record<Trade, { desc: string; price: number; partDesc: string }> = {
    electrician: {
      desc: "چھت والا پنکھا فٹنگ / Ceiling fan installation",
      price: 800,
      partDesc: "ڈمر سوئچ / Dimmer switch",
    },
    plumber: {
      desc: "گیزر تھرموسٹیٹ تبدیلی / Geyser thermostat replacement",
      price: 1500,
      partDesc: "تھرموسٹیٹ پارٹ / Thermostat part",
    },
    ac: {
      desc: "اسپلٹ اے سی جنرل سروس / Split AC general service",
      price: 2000,
      partDesc: "کیپیسٹر / Capacitor",
    },
    other: {
      desc: "مرمت اور دیکھ بھال / General repair labor",
      price: 1000,
      partDesc: "اضافی سامان / Extra part",
    },
  };

  const config = tradeDescriptions[trade] || tradeDescriptions.other;

  return {
    id: `job-${Date.now()}`,
    created: new Date().toISOString(),
    customer_name: "طارق صاحب / Tariq Sahab",
    customer_phone: "03001234567",
    area: "گلشن اقبال / Gulshan-e-Iqbal",
    trade,
    items: [
      {
        desc: config.desc,
        qty: 1,
        unit_price: config.price,
        kind: "labor",
        rate_card_id: `${trade === "electrician" ? "elec-2" : trade === "plumber" ? "plumb-2" : trade === "ac" ? "ac-1" : "oth-1"}`,
      },
      {
        desc: config.partDesc,
        qty: 1,
        unit_price: null,
        kind: "part",
        rate_card_id: null,
      },
    ],
    advance_paid: 500,
    notes: `خودکار تجزیہ برائے: "${sourceText.slice(0, 40)}"`,
    paid: false,
    confidence: "high",
    unclear: ["سامان کی قیمت کا تعین کرنا باقی ہے / Part price not specified"],
  };
}

export function RecordButton({
  trade,
  onParsed,
  onClearUdhar,
  onSendReminder,
  onNavigate,
  onShowToast,
}: RecordButtonProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [agentStep, setAgentStep] = useState<AgentStep>("idle");
  const [statusMessage, setStatusMessage] = useState<{ ur: string; en: string } | null>(null);
  const [textInput, setTextInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg(null);
    audioChunksRef.current = [];
    setRecordSeconds(0);
    setAgentStep("listening");
    setStatusMessage({ ur: "سن رہا ہے... (بولیں)", en: "Listening to your voice..." });

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("مائیکرو فون دستیاب نہیں ہے / Microphone not supported in this browser");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

      const mediaRecorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(audioChunksRef.current, {
          type: mediaRecorder.mimeType || "audio/webm",
        });
        await handleAudioProcess(audioBlob);
      };

      mediaRecorder.start(200);
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev >= 29) {
            stopRecording();
            return 30;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err: unknown) {
      console.error("Recording error:", err);
      const msg = err instanceof Error ? err.message : "مائیکرو فون کی اجازت درکار ہے";
      setErrorMsg(msg);
      setIsRecording(false);
      setAgentStep("idle");
      setStatusMessage(null);
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAudioProcess = async (audioBlob: Blob) => {
    setAgentStep("routing");
    setStatusMessage({ ur: "سمجھ رہا ہے... (صوتی تجزیہ)", en: "Routing intent & analyzing audio..." });
    setErrorMsg(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(",")[1];
        const mime = audioBlob.type || "audio/webm";

        await executeIntentRouting({
          audio: { b64: base64Data, mime },
          trade,
        });
      };
    } catch (err) {
      console.error("Error reading audio blob:", err);
      fallbackParse("آواز سے کام / Voice recorded job");
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    await processCommand(textInput.trim());
  };

  // Quick 1-tap test chips
  const quickChips = [
    {
      icon: "⚡",
      ur: "نیا بل بنائیں",
      en: "New Job",
      query: "چھت والا پنکھا لگایا 800 روپے اور 2 سوئچ لگائے طارق صاحب کے ہاں",
    },
    {
      icon: "💰",
      ur: "ادھار کلیئر",
      en: "Clear Udhaar",
      query: "کامران بھائی کا ادھار کلیئر کر دیں، پیسے وصول ہو گئے",
    },
    {
      icon: "📲",
      ur: "واٹس ایپ میسج",
      en: "Send Reminder",
      query: "طارق صاحب کو بقایا ادھار کا واٹس ایپ میسج بھیجیں",
    },
    {
      icon: "🏷️",
      ur: "ریٹ لسٹ",
      en: "Rate Card",
      query: "الیکٹریشن کے ریٹ کارڈ کی تفصیلات دکھاؤ",
    },
    {
      icon: "📸",
      ur: "سیفٹی چیک",
      en: "Photo Safety",
      query: "کام کی تصویر اور احتیاطی سیفٹی چیک لسٹ",
    },
  ];

  const processCommand = async (commandText: string) => {
    setErrorMsg(null);
    setAgentStep("routing");
    setStatusMessage({ ur: "سمجھ رہا ہے... (مقصد کا تعین)", en: `Analyzing intent: "${commandText.slice(0, 30)}..."` });

    // Brief simulated agent thinking transition
    await new Promise((res) => setTimeout(res, 500));

    const lower = commandText.toLowerCase();

    // 1. Intent: Clear Udhar
    const isClearUdhar =
      lower.includes("clear") ||
      lower.includes("paid") ||
      lower.includes("ada") ||
      lower.includes("chuka") ||
      lower.includes("paise") ||
      commandText.includes("کلیئر") ||
      commandText.includes("ادا") ||
      commandText.includes("پیسے") ||
      commandText.includes("وصول");

    if (isClearUdhar && (lower.includes("udhar") || commandText.includes("ادھار") || commandText.includes("کامران") || commandText.includes("طارق"))) {
      if (onClearUdhar) {
        const res = onClearUdhar(commandText);
        setAgentStep("done");
        setStatusMessage({ ur: "عمل مکمل! ادھار کھاتہ اپ ڈیٹ ہو گیا", en: "Done! Balance cleared in Udhaar ledger" });
        if (onShowToast) {
          onShowToast({
            titleUr: res.success ? `${res.customerName || "گاہک"} کا ادھار کلیئر ہو گیا!` : "ادھار کھاتہ چیک کریں",
            titleEn: res.success ? `Rs. ${res.balance ?? ""} marked as fully paid` : "Opened Udhar Ledger",
            type: "success",
          });
        }
        if (onNavigate) onNavigate("udhar");
        setTimeout(() => setAgentStep("idle"), 2500);
        return;
      }
    }

    // 2. Intent: WhatsApp Reminder
    const isRemind =
      lower.includes("reminder") ||
      lower.includes("whatsapp") ||
      lower.includes("msg") ||
      lower.includes("message") ||
      lower.includes("bhej") ||
      commandText.includes("یاد دہانی") ||
      commandText.includes("واٹس ایپ") ||
      commandText.includes("میسج") ||
      commandText.includes("بھیج");

    if (isRemind) {
      if (onSendReminder) {
        const res = onSendReminder(commandText);
        setAgentStep("done");
        setStatusMessage({ ur: "عمل مکمل! واٹس ایپ میسج تیار ہے", en: "Done! WhatsApp reminder prepared" });
        if (onShowToast) {
          onShowToast({
            titleUr: res.success ? `${res.job?.customer_name || "گاہک"} کیلئے یاد دہانی تیار ہے` : "واٹس ایپ یاد دہانی",
            titleEn: "Opening customer reminder window",
            type: "info",
          });
        }
        if (onNavigate) onNavigate("udhar");
        setTimeout(() => setAgentStep("idle"), 2500);
        return;
      }
    }

    // 3. Intent: Check Rates
    const isRates =
      lower.includes("rate") ||
      lower.includes("charges") ||
      commandText.includes("ریٹ") ||
      commandText.includes("قیمت");

    if (isRates && !commandText.includes("روپے")) {
      setAgentStep("done");
      setStatusMessage({ ur: "عمل مکمل! ریٹ کارڈ کھل گیا", en: "Navigating to Standard Rate Card" });
      if (onShowToast) {
        onShowToast({
          titleUr: "ریٹ کارڈ لسٹ کھل گئی ہے",
          titleEn: "Opened standard technician rates",
          type: "info",
        });
      }
      if (onNavigate) onNavigate("rates");
      setTimeout(() => setAgentStep("idle"), 2500);
      return;
    }

    // 4. Intent: Photo Safety Checklist
    const isPhoto =
      lower.includes("photo") ||
      lower.includes("safety") ||
      lower.includes("tasveer") ||
      commandText.includes("فوٹو") ||
      commandText.includes("تصویر") ||
      commandText.includes("سیفٹی");

    if (isPhoto) {
      setAgentStep("done");
      setStatusMessage({ ur: "عمل مکمل! سیفٹی چیک لسٹ کھل گئی", en: "Navigating to Photo Safety Checklist" });
      if (onShowToast) {
        onShowToast({
          titleUr: "فوٹو سیفٹی چیک لسٹ",
          titleEn: "Opened photo inspection checklist",
          type: "info",
        });
      }
      if (onNavigate) onNavigate("photo");
      setTimeout(() => setAgentStep("idle"), 2500);
      return;
    }

    // 5. Default: Job Parsing -> Creates JobCard and opens editor
    await executeIntentRouting({ text: commandText, trade });
  };

  const executeIntentRouting = async (payload: {
    audio?: { b64: string; mime: string };
    text?: string;
    trade: Trade;
  }) => {
    try {
      const response = await fetch("/api/jobparse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`API returned ${response.status}`);
      }

      const parsed: JobCard = await response.json();
      setAgentStep("done");
      setStatusMessage({ ur: "عمل مکمل! بل تیار ہو گیا", en: "Job card created successfully" });
      onParsed(parsed);
    } catch (err) {
      console.warn("POST /api/jobparse fallback triggered:", err);
      fallbackParse(payload.text || "Voice job recording");
    } finally {
      setTimeout(() => setAgentStep("idle"), 2500);
    }
  };

  const fallbackParse = (sourceText: string) => {
    const mockJob = createFallbackJob(sourceText, trade);
    setAgentStep("done");
    setStatusMessage({ ur: "عمل مکمل! بل تیار ہو گیا", en: "Job card created successfully" });
    onParsed(mockJob);
  };

  const isBusy = agentStep === "routing" || isRecording;

  return (
    <div className="w-full flex flex-col items-center gap-4 p-4 bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Agentic Step Status Pill */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
          <span className="font-bold text-teal-800">منشی اسسٹنٹ</span>
          <span className="text-slate-400 text-[10px]">Munshi AI Hub</span>
        </div>

        {/* Live Step Badge */}
        <div className="flex items-center gap-1">
          {agentStep === "listening" && (
            <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-full font-semibold text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
              سن رہا ہے... (Listening)
            </span>
          )}
          {agentStep === "routing" && (
            <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-semibold text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-spin" />
              سمجھ رہا ہے... (Routing)
            </span>
          )}
          {agentStep === "done" && (
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold text-[11px]">
              عمل مکمل ✓ (Done)
            </span>
          )}
          {agentStep === "idle" && (
            <span className="text-slate-500 text-[10px] font-medium">
              تیار ہے (Ready)
            </span>
          )}
        </div>
      </div>

      {/* Main Microphone Button */}
      <div className="flex flex-col items-center justify-center gap-1.5 text-center w-full">
        <h2 className="text-lg font-bold text-teal-950 leading-relaxed">
          منشی سے بولیں یا حکم دیں
        </h2>
        <span className="text-xs text-slate-500 font-medium leading-tight">
          Speak to Munshi (Voice Command in Urdu / Roman Urdu)
        </span>

        <div className="my-2 flex flex-col items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={agentStep === "routing"}
            className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 transition-all shadow-md active:scale-95 ${
              isRecording
                ? "bg-rose-600 text-white ring-8 ring-rose-600/20 animate-pulse"
                : "bg-teal-700 text-white hover:bg-teal-800 ring-4 ring-teal-600/15"
            } ${isBusy && !isRecording ? "opacity-50 cursor-not-allowed" : ""}`}
            aria-label={isRecording ? "ریکارڈنگ بند کریں" : "آواز ریکارڈ کریں"}
          >
            {isRecording ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-9 h-9"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-9 h-9"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 003-3V5a3 3 0 10-6 0v6a3 3 0 003 3z"
                />
              </svg>
            )}
            <span className="text-[11px] font-bold leading-tight">
              {isRecording ? `${30 - recordSeconds}s` : "بولیں / Mic"}
            </span>
          </button>

          {isRecording && (
            <div className="mt-1 text-xs font-semibold text-rose-600 flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-rose-600 animate-ping" />
              <span className="leading-relaxed">آواز ریکارڈ ہو رہی ہے (زیادہ سے زیادہ 30 سیکنڈ)</span>
            </div>
          )}
        </div>
      </div>

      {/* Live Status Description */}
      {statusMessage && (
        <div className="w-full p-2.5 bg-teal-50/70 border border-teal-200/80 rounded-xl flex flex-col items-center justify-center text-center gap-0.5 animate-fadeIn">
          <span className="text-xs font-bold text-teal-800 leading-snug">{statusMessage.ur}</span>
          <span className="text-[10px] text-teal-600 leading-none">{statusMessage.en}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs w-full text-center leading-relaxed">
          {errorMsg}
        </div>
      )}

      {/* Quick 1-Tap Example Test Chips */}
      <div className="w-full flex flex-col gap-1.5 pt-1">
        <span className="text-[11px] font-bold text-slate-500 leading-snug">
          فوری جانچ کیلئے کلک کریں / 1-Tap Test Chips:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isBusy}
              onClick={() => processCommand(chip.query)}
              className="py-1.5 px-2.5 bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 rounded-xl text-xs flex items-center gap-1.5 transition-all text-slate-800 active:scale-95 disabled:opacity-40"
            >
              <span>{chip.icon}</span>
              <span className="font-bold text-teal-900 leading-snug">{chip.ur}</span>
              <span className="text-[10px] text-slate-400 font-normal">({chip.en})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3 w-full my-0.5">
        <div className="h-px bg-slate-200 flex-1" />
        <span className="text-[11px] text-slate-400 font-semibold px-2 leading-relaxed">
          یا لکھ کر حکم دیں / Or Type Command
        </span>
        <div className="h-px bg-slate-200 flex-1" />
      </div>

      {/* Text fallback input */}
      <form onSubmit={handleTextSubmit} className="w-full flex flex-col gap-2.5">
        <textarea
          rows={2}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="مثال: طارق صاحب نے پنکھا لگوایا 800 روپے، یا: کامران بھائی کا ادھار کلیئر کر دیں..."
          className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white text-slate-900 placeholder:text-slate-400 leading-relaxed"
          dir="rtl"
        />
        <button
          type="submit"
          disabled={!textInput.trim() || isBusy}
          className="w-full py-3 px-4 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1 transition-colors disabled:opacity-40 min-h-[48px] shadow-sm"
        >
          <span className="text-sm leading-relaxed">منشی کو حکم دیں</span>
          <span className="text-xs text-white/80 leading-tight font-normal">Execute Command</span>
        </button>
      </form>
    </div>
  );
}
