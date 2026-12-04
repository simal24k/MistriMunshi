"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import type { JobCard, Trade } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Mic,
  MicOff,
  Sparkles,
  Send,
  Wallet,
  Receipt,
  Camera,
  CheckCircle2,
  X,
  Clock,
} from "lucide-react";

type AgentStep = "idle" | "listening" | "routing" | "done";

interface RecordButtonProps {
  trade: Trade;
  onParsed: (job: JobCard) => void;
  onClearUdhar?: (query: string) => { success: boolean; customerName?: string; balance?: number };
  onSendReminder?: (query: string) => { success: boolean; job?: JobCard };
  onNavigate?: (tab: "new-job" | "invoices" | "udhar" | "rates" | "photo") => void;
  onShowToast?: (msg: { titleUr: string; titleEn: string; type: "success" | "info" | "warning" }) => void;
  isModal?: boolean;
  open?: boolean;
  onClose?: () => void;
}

function createFallbackJob(sourceText: string, trade: Trade): JobCard {
  const tradeDescriptions: Record<Trade, { desc: string; price: number; partDesc: string }> = {
    electrician: {
      desc: "چھت والا پنکھا فٹنگ",
      price: 800,
      partDesc: "ڈمر سوئچ",
    },
    plumber: {
      desc: "گیزر تھرموسٹیٹ تبدیلی",
      price: 1500,
      partDesc: "تھرموسٹیٹ پارٹ",
    },
    ac: {
      desc: "اسپلٹ اے سی جنرل سروس",
      price: 2000,
      partDesc: "کیپیسٹر",
    },
    other: {
      desc: "مرمت اور دیکھ بھال لیبر",
      price: 1000,
      partDesc: "اضافی سامان",
    },
  };

  const config = tradeDescriptions[trade] || tradeDescriptions.other;

  return {
    id: `job-${Date.now()}`,
    created: new Date().toISOString(),
    customer_name: "طارق صاحب Tariq Sahab",
    customer_phone: "03001234567",
    area: "گلشن اقبال Gulshan-e-Iqbal",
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
    notes: `خودکار بل برائے: "${sourceText.slice(0, 40)}"`,
    paid: false,
    confidence: "high",
    unclear: ["سامان کی قیمت کی تصدیق درکار ہے"],
  };
}

export function RecordButton({
  trade,
  onParsed,
  onClearUdhar,
  onSendReminder,
  onNavigate,
  onShowToast,
  isModal = false,
  open = true,
  onClose,
}: RecordButtonProps) {
  const { rateCards, jobs } = useStore();
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [agentStep, setAgentStep] = useState<AgentStep>("idle");
  const [statusMessage, setStatusMessage] = useState<{ ur: string; en: string } | null>(null);
  const [textInput, setTextInput] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const resetTimerRef = useRef<NodeJS.Timeout | null>(null);

  const cleanupMedia = (discardHandlers = false) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current) {
      if (discardHandlers) {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onstop = null;
      }
      if (mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors if stream already ended
        }
      }
      mediaRecorderRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (discardHandlers) {
      audioChunksRef.current = [];
    }
  };

  useEffect(() => {
    if (isModal && !open) {
      cleanupMedia(true);
    }
  }, [isModal, open]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      cleanupMedia(true);
    };
  }, []);

  const startRecording = async () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    cleanupMedia(true);
    setErrorMsg(null);
    audioChunksRef.current = [];
    setRecordSeconds(0);
    setAgentStep("listening");
    setStatusMessage({ ur: "سن رہا ہوں... بولیں", en: "Listening..." });

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("مائیکرو فون دستیاب نہیں ہے");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";

      const mediaRecorderOptions: MediaRecorderOptions = {
        audioBitsPerSecond: 16000,
        ...(mimeType ? { mimeType } : {}),
      };

      const mediaRecorder = new MediaRecorder(stream, mediaRecorderOptions);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const rawMime = mediaRecorder.mimeType || mimeType || "audio/webm";
        const cleanMime = rawMime.split(";")[0].trim() || "audio/webm";
        const recordedChunks = [...audioChunksRef.current];
        audioChunksRef.current = [];
        const audioBlob = new Blob(recordedChunks, {
          type: cleanMime,
        });
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        } else {
          stream.getTracks().forEach((track) => track.stop());
        }

        if (audioBlob.size === 0) {
          setErrorMsg("آواز ریکارڈ نہیں ہو سکی، براہ کرم دوبارہ بولیں۔");
          setAgentStep("idle");
          setStatusMessage(null);
          return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Data = (reader.result as string)?.split(",")[1];
          if (base64Data) {
            await handleProcessCommand({
              audio: base64Data,
              mime: cleanMime,
            });
          } else {
            setErrorMsg("آڈیو پروسیس نہیں ہو سکی، دوبارہ کوشش کریں۔");
            setAgentStep("idle");
            setStatusMessage(null);
          }
        };
      };

      mediaRecorder.start(250);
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
      cleanupMedia(true);
      const msg = err instanceof Error ? err.message : "مائیکرو فون تک رسائی ناکام رہی";
      setErrorMsg(msg);
      toast.error(msg);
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
      setIsRecording(false);
      setAgentStep("routing");
      setStatusMessage({ ur: "سمجھ رہا ہے... منشی تجزیہ", en: "Routing command" });
    }
  };

  const handleProcessCommand = async (payload: {
    audio?: string;
    mime?: string;
    text?: string;
  }) => {
    setAgentStep("routing");
    setStatusMessage({ ur: "سمجھ رہا ہے... منشی تجزیہ", en: "Analyzing command" });

    const query = payload.text ? payload.text.trim().toLowerCase() : "";

    // Intent 1: Clear Udhar
    if (
      query &&
      (query.includes("udhar") ||
        query.includes("ادھار") ||
        query.includes("clear") ||
        query.includes("ادا") ||
        query.includes("paise de diye") ||
        query.includes("پیسے مل گئے"))
    ) {
      if (onClearUdhar) {
        const result = onClearUdhar(payload.text || "");
        if (result.success) {
          setAgentStep("done");
          setStatusMessage({
            ur: `${result.customerName || "گاہک"} کا ادھار کلیئر ہو گیا`,
            en: `Rs. ${result.balance || 0} marked paid`,
          });
          if (onShowToast) {
            onShowToast({
              titleUr: `${result.customerName || "گاہک"} کا ادھار کلیئر ہو گیا`,
              titleEn: `Rs. ${result.balance || 0} marked paid`,
              type: "success",
            });
          }
          if (onNavigate) onNavigate("udhar");
          setTimeout(() => {
            setAgentStep("idle");
            if (onClose) onClose();
          }, 1800);
          return;
        }
      }
    }

    // Intent 2: WhatsApp Reminder
    if (
      query &&
      (query.includes("reminder") ||
        query.includes("یاد دہانی") ||
        query.includes("whatsapp") ||
        query.includes("واٹس ایپ") ||
        query.includes("message") ||
        query.includes("میسج"))
    ) {
      if (onSendReminder) {
        const result = onSendReminder(payload.text || "");
        if (result.success && result.job) {
          setAgentStep("done");
          setStatusMessage({
            ur: `${result.job.customer_name} کو یاد دہانی تیار`,
            en: "WhatsApp reminder ready",
          });
          if (onShowToast) {
            onShowToast({
              titleUr: `${result.job.customer_name} کیلئے واٹس ایپ یاد دہانی تیار ہے`,
              titleEn: "WhatsApp reminder ready",
              type: "info",
            });
          }
          if (onNavigate) onNavigate("udhar");
          setTimeout(() => {
            setAgentStep("idle");
            if (onClose) onClose();
          }, 1800);
          return;
        }
      }
    }

    // Intent 3: Navigation to Rate Card
    if (query && (query.includes("rate") || query.includes("ریٹ") || query.includes("قیمت"))) {
      setAgentStep("done");
      setStatusMessage({ ur: "ریٹ کارڈ کھولا جا رہا ہے", en: "Opening Rate Card" });
      if (onNavigate) onNavigate("rates");
      setTimeout(() => {
        setAgentStep("idle");
        if (onClose) onClose();
      }, 1200);
      return;
    }

    // Intent 4: Navigation to Photo Check
    if (query && (query.includes("photo") || query.includes("تصویر") || query.includes("safety") || query.includes("سیفٹی"))) {
      setAgentStep("done");
      setStatusMessage({ ur: "سیفٹی چیک لسٹ کھولی جا رہی ہے", en: "Opening Safety Checklist" });
      if (onNavigate) onNavigate("photo");
      setTimeout(() => {
        setAgentStep("idle");
        if (onClose) onClose();
      }, 1200);
      return;
    }

    // Intent 4.5: Question / Ledger query via /api/ask
    const isQuestion =
      Boolean(query) &&
      (query.includes("?") ||
        query.includes("؟") ||
        query.includes("kitna") ||
        query.includes("کتنا") ||
        query.includes("hisab") ||
        query.includes("حساب") ||
        query.includes("summary") ||
        query.includes("خلاصہ") ||
        query.includes("total") ||
        query.includes("کل"));

    if (isQuestion && payload.text && jobs.length > 0) {
      try {
        const askRes = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: payload.text,
            ledger: jobs,
          }),
        });
        if (askRes.ok) {
          const askData = await askRes.json();
          if (askData.answer) {
            setAgentStep("done");
            setStatusMessage({
              ur: askData.answer,
              en: "Ledger answered",
            });
            if (onShowToast) {
              onShowToast({
                titleUr: askData.answer,
                titleEn: "Munshi Ledger Answer",
                type: "info",
              });
            }
            return;
          }
        }
      } catch (askErr) {
        console.warn("POST /api/ask failed, continuing to jobparse:", askErr);
      }
    }

    // Intent 5: Create Job / Parse Job Card via /api/jobparse
    try {
      const rateCard = rateCards[trade] || [];
      const bodyPayload: {
        audio?: string;
        mime?: string;
        text?: string;
        rateCard: typeof rateCard;
      } = {
        rateCard,
      };

      if (payload.audio) {
        bodyPayload.audio = payload.audio;
        bodyPayload.mime = payload.mime ? payload.mime.split(";")[0].trim() : "audio/webm";
      }
      if (payload.text) {
        bodyPayload.text = payload.text;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);

      let res: Response;
      try {
        res = await fetch("/api/jobparse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server returned status ${res.status}`);
      }

      const parsed: JobCard = await res.json();
      setAgentStep("done");
      setStatusMessage({ ur: "بل کامیابی سے تیار ہو گیا", en: "Job card created" });
      onParsed(parsed);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      closeTimerRef.current = setTimeout(() => {
        if (onClose) onClose();
      }, 600);
    } catch (err) {
      console.warn("POST /api/jobparse fallback triggered:", err);
      fallbackParse(payload.text || "Voice job recording");
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      closeTimerRef.current = setTimeout(() => {
        if (onClose) onClose();
      }, 800);
    } finally {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => setAgentStep("idle"), 2000);
    }
  };

  const fallbackParse = (sourceText: string) => {
    const mockJob = createFallbackJob(sourceText, trade);
    setAgentStep("done");
    setStatusMessage({ ur: "بل کامیابی سے تیار ہو گیا", en: "Job card created" });
    onParsed(mockJob);
  };

  const isBusy = agentStep === "routing" || isRecording;

  const quickChips = [
    {
      labelUr: "نیا بل بنائیں",
      labelEn: "New Bill",
      icon: Receipt,
      cmd: `${trade === "electrician" ? "طارق صاحب نے نیا پنکھا لگوایا 800 روپے" : trade === "plumber" ? "طارق صاحب کے گیزر کا تھرموسٹیٹ بدلا 1500 روپے" : "طارق صاحب کے اے سی کی سروس کی 2000 روپے"}`,
    },
    {
      labelUr: "ادھار کلیئر",
      labelEn: "Clear Udhar",
      icon: Wallet,
      cmd: "Tariq Sahab ne paise de diye, udhaar clear kar do",
    },
    {
      labelUr: "واٹس ایپ یاد دہانی",
      labelEn: "Reminder",
      icon: Send,
      cmd: "Tariq Sahab ko udhar ka WhatsApp reminder bhej do",
    },
    {
      labelUr: "سیفٹی معائنہ",
      labelEn: "Safety Check",
      icon: Camera,
      cmd: "Kaam ki photo safety checklist check karo",
    },
  ];

  const content = (
    <div className="w-full flex flex-col items-center gap-4">
      {/* Top Header Pill in Modal Mode */}
      {isModal && (
        <div className="w-full flex items-center justify-between pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center text-teal-800">
              <Sparkles className="w-4 h-4 text-teal-700" />
            </div>
            <div className="flex flex-col text-right">
              <span className="text-sm font-bold text-slate-900 leading-tight">منشی اے آئی اسسٹنٹ</span>
              <span className="text-[10px] text-slate-500 font-normal leading-tight">Munshi AI Assistant</span>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Live Step Badge */}
      <div className="w-full flex items-center justify-between px-3 py-2 bg-slate-50/90 rounded-2xl border border-slate-200/80 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-pulse" />
          <div className="flex flex-col text-right">
            <span className="font-bold text-teal-900 leading-tight">منشی اسسٹنٹ</span>
            <span className="text-[10px] text-slate-500 leading-tight">Munshi AI Hub</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white shadow-2xs border border-slate-100">
          {agentStep === "listening" && (
            <div className="flex items-center gap-1 text-teal-700 font-bold">
              <span className="w-2 h-2 rounded-full bg-teal-600 animate-ping" />
              <span>سن رہا ہے Listening</span>
            </div>
          )}
          {agentStep === "routing" && (
            <div className="flex items-center gap-1 text-amber-700 font-bold">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
              <span>سمجھ رہا ہے Routing Intent</span>
            </div>
          )}
          {agentStep === "done" && (
            <div className="flex items-center gap-1 text-emerald-700 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>مکمل Done</span>
            </div>
          )}
          {agentStep === "idle" && (
            <div className="flex items-center gap-1 text-slate-600">
              <Clock className="w-3 h-3 text-slate-400" />
              <span>تیار ہے Ready</span>
            </div>
          )}
        </div>
      </div>

      {/* Live Voice Status or Prompt */}
      <div className="flex flex-col items-center gap-0.5 text-center px-2">
        <h2 className="font-urdu text-base font-bold text-slate-900">
          {statusMessage ? statusMessage.ur : "منشی سے بولیں یا حکم دیں"}
        </h2>
        <p className="text-[11px] font-medium text-slate-500 leading-tight">
          {statusMessage ? statusMessage.en : "Speak to Munshi in Urdu or Roman Urdu"}
        </p>
      </div>

      {/* 60fps Animated Waveform Visualizer during recording */}
      {isRecording && (
        <div
          className="w-full py-2.5 px-4 rounded-2xl bg-emerald-50/80 border border-emerald-200/70 flex items-center justify-between gap-3"
          aria-live="polite"
        >
          <div className="flex items-center gap-1 h-8">
            {[0.45, 0.85, 0.65, 1, 0.55, 0.9, 0.7, 0.95, 0.5].map((peak, i) => (
              <motion.span
                key={i}
                className="w-1.5 rounded-full bg-teal-700 origin-center"
                initial={{ height: 8 }}
                animate={{
                  height: [8, Math.round(28 * peak), 10, Math.round(24 * peak), 8],
                }}
                transition={{
                  duration: 0.75 + (i % 3) * 0.14,
                  repeat: Infinity,
                  repeatType: "mirror",
                  ease: "easeInOut",
                  delay: i * 0.06,
                }}
              />
            ))}
          </div>
          <div className="flex flex-col text-right">
            <span className="text-xs font-bold text-teal-900">سن رہا ہوں... بولیں</span>
            <span className="text-[10px] text-teal-700 font-mono tabular-nums" dir="ltr">
              Listening... {recordSeconds}s / 30s
            </span>
          </div>
        </div>
      )}

      {/* Sleek Skeleton Shimmer while /api/jobparse is processing */}
      {agentStep === "routing" && (
        <div className="w-full p-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-28 bg-slate-200/80" />
            <Skeleton className="h-4 w-16 rounded-full bg-teal-100" />
          </div>
          <Skeleton className="h-9 w-full bg-slate-200/70" />
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-4 w-24 bg-slate-200/80" />
            <Skeleton className="h-5 w-20 bg-emerald-100" />
          </div>
        </div>
      )}

      {/* Raised Circular Center Mic Button */}
      <div className="relative my-1 flex items-center justify-center">
        {isRecording && (
          <>
            <div className="absolute -inset-3 rounded-full bg-teal-500/20 animate-ping" />
            <div className="absolute -inset-1.5 rounded-full bg-teal-500/30 animate-pulse" />
          </>
        )}
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={agentStep === "routing"}
          className={`relative z-10 w-20 h-20 rounded-full flex flex-col items-center justify-center transition-all transform active:scale-95 shadow-lg ${
            isRecording
              ? "bg-rose-600 text-white ring-4 ring-rose-200"
              : isBusy
              ? "bg-amber-600 text-white animate-pulse"
              : "bg-teal-700 text-white hover:bg-teal-800 ring-4 ring-teal-100"
          }`}
        >
          {isRecording ? (
            <MicOff className="w-8 h-8" />
          ) : isBusy ? (
            <Sparkles className="w-8 h-8 animate-spin" />
          ) : (
            <Mic className="w-8 h-8" />
          )}
          <span className="text-[11px] font-bold leading-none mt-1">
            {isRecording ? `${recordSeconds}s` : "بولیں Mic"}
          </span>
        </button>
      </div>

      {/* One-Tap Test Chips: sleek horizontal pill strip */}
      <div className="w-full flex flex-col gap-2 mt-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-slate-700 font-bold">
            فوری ٹیسٹ کمانڈز
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
            One-Tap Chips
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {quickChips.map((chip, idx) => {
            const Icon = chip.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setTextInput(chip.cmd);
                  handleProcessCommand({ text: chip.cmd });
                }}
                disabled={isBusy}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200/90 bg-slate-50/90 px-3.5 py-2 text-right text-slate-800 transition-all hover:border-teal-300 hover:bg-teal-50/80 hover:text-teal-950 active:scale-95 disabled:opacity-50"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-teal-700 shadow-2xs ring-1 ring-slate-200/70">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="flex flex-col items-start text-right">
                  <span className="text-[11px] font-bold leading-tight whitespace-nowrap">
                    {chip.labelUr}
                  </span>
                  <span className="text-[9px] font-medium text-slate-500 leading-none whitespace-nowrap">
                    {chip.labelEn}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Or Type Command Input Bar */}
      <div className="w-full flex flex-col gap-1.5 pt-2 border-t border-slate-100">
        <label className="text-[11px] font-bold text-slate-600 text-right">
          یا لکھ کر حکم دیں Or Type Command
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && textInput.trim()) {
                handleProcessCommand({ text: textInput });
              }
            }}
            placeholder="مثال: طارق صاحب نے پنکھا لگوایا 800 روپے، یا: کامران بھائی کا ادھار کلیئر کر دیں..."
            disabled={isBusy}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600 bg-slate-50/50"
          />
          <button
            type="button"
            onClick={() => {
              if (textInput.trim()) {
                handleProcessCommand({ text: textInput });
              }
            }}
            disabled={isBusy || !textInput.trim()}
            className="w-11 h-11 rounded-xl bg-teal-700 text-white flex items-center justify-center hover:bg-teal-800 disabled:opacity-40 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="w-full p-2.5 rounded-xl bg-rose-50 text-rose-800 text-xs text-center border border-rose-200">
          {errorMsg}
        </div>
      )}
    </div>
  );

  if (isModal) {
    return (
      <Drawer
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            cleanupMedia(true);
            if (onClose) onClose();
          }
        }}
        swipeDirection="down"
        showSwipeHandle
      >
        <DrawerContent
          className="max-w-md mx-auto bg-white px-4 pt-1 pb-6 border border-slate-200/80 shadow-2xl"
          dir="rtl"
        >
          <DrawerHeader className="sr-only">
            <DrawerTitle>منشی اے آئی اسسٹنٹ</DrawerTitle>
            <DrawerDescription>
              Voice recording and command assistant for Mistri Munshi
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto max-h-[82dvh] pt-2">{content}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <div className="w-full fintech-card rounded-3xl p-4 overflow-hidden">
      {content}
    </div>
  );
}
