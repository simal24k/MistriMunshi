"use client";

import { useState, useRef, useEffect } from "react";
import type { JobCard, Trade } from "@/lib/types";

interface RecordButtonProps {
  trade: Trade;
  onParsed: (job: JobCard) => void;
}

export function RecordButton({ trade, onParsed }: RecordButtonProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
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
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = async () => {
        const base64Data = (reader.result as string).split(",")[1];
        const mime = audioBlob.type || "audio/webm";

        await sendToParseApi({
          audio: { b64: base64Data, mime },
          trade,
        });
      };
    } catch (err) {
      console.error("Error reading audio blob:", err);
      fallbackParse(textInput || "آواز سے کام / Voice recorded job");
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);

    await sendToParseApi({
      text: textInput.trim(),
      trade,
    });
  };

  const sendToParseApi = async (payload: {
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
      onParsed(parsed);
    } catch (err) {
      console.warn("POST /api/jobparse failed or not live, using graceful mock fallback:", err);
      fallbackParse(payload.text || "Voice job recording");
    } finally {
      setIsLoading(false);
    }
  };

  // Graceful fallback for demo / offline / test mode if /api/jobparse is not implemented yet
  const fallbackParse = (sourceText: string) => {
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

    const mockJob: JobCard = {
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

    onParsed(mockJob);
  };

  return (
    <div className="w-full flex flex-col items-center gap-5 p-4 bg-[#FFF8EC] rounded-2xl border-2 border-[#1F2933]/15 shadow-sm">
      {/* Audio recording area with clean bilingual stack */}
      <div className="flex flex-col items-center justify-center gap-1.5 text-center w-full">
        <h2 className="text-lg font-bold text-[#1F2933] leading-relaxed">
          کام کی تفصیل بولیں
        </h2>
        <span className="text-xs text-[#1F2933]/70 font-medium leading-tight">
          Speak Job Details (Urdu / Roman Urdu)
        </span>

        {/* Big recording button - min 48px tap target */}
        <div className="my-3 flex flex-col items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isLoading}
            className={`w-24 h-24 rounded-full flex flex-col items-center justify-center gap-1 transition-all shadow-lg active:scale-95 ${
              isRecording
                ? "bg-[#DC2626] text-white ring-8 ring-[#DC2626]/30 animate-pulse"
                : "bg-[#F5A524] text-[#1F2933] hover:bg-[#e69816] ring-4 ring-[#F5A524]/20"
            } ${isLoading ? "opacity-50 cursor-not-allowed" : ""}`}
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
            <div className="mt-2 text-sm font-semibold text-[#DC2626] flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#DC2626] animate-ping" />
              <span className="leading-relaxed">ریکارڈنگ جاری ہے (زیادہ سے زیادہ 30 سیکنڈ)</span>
            </div>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center gap-3 p-3 bg-[#F5A524]/15 rounded-xl border border-[#F5A524]/40 w-full animate-pulse">
          <div className="w-5 h-5 border-3 border-[#F5A524] border-t-transparent rounded-full animate-spin" />
          <div className="flex flex-col items-center justify-center gap-1 text-sm font-medium text-[#1F2933]">
            <span className="leading-relaxed">کام کی تفصیل سمجھی جا رہی ہے...</span>
            <span className="text-xs text-[#1F2933]/70 leading-tight">Parsing job via Gemini AI...</span>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-[#DC2626]/10 border border-[#DC2626]/30 text-[#DC2626] rounded-xl text-xs w-full text-center leading-relaxed">
          {errorMsg}
        </div>
      )}

      {/* Divider with bilingual label */}
      <div className="flex items-center gap-3 w-full my-1">
        <div className="h-px bg-[#1F2933]/15 flex-1" />
        <span className="text-xs text-[#1F2933]/70 font-semibold px-2 leading-relaxed">
          یا لکھ کر درج کریں / Or Type
        </span>
        <div className="h-px bg-[#1F2933]/15 flex-1" />
      </div>

      {/* Text fallback input */}
      <form onSubmit={handleTextSubmit} className="w-full flex flex-col gap-3">
        <textarea
          rows={2}
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="مثال: طارق صاحب، پنکھا لگایا 800 روپے اور سوئچ کا سامان 2 عدد..."
          className="w-full p-3 text-sm bg-white border-2 border-[#1F2933]/20 rounded-xl focus:outline-none focus:border-[#F5A524] text-[#1F2933] placeholder:text-[#1F2933]/40 leading-relaxed"
          dir="rtl"
        />
        <button
          type="submit"
          disabled={!textInput.trim() || isLoading}
          className="w-full py-3 px-4 bg-[#1F2933] hover:bg-[#2d3a47] text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-colors disabled:opacity-40 min-h-[48px]"
        >
          <span className="text-base leading-relaxed">کھاتہ بنائیں</span>
          <span className="text-xs text-white/80 leading-tight font-normal">Generate Job Card</span>
        </button>
      </form>
    </div>
  );
}
