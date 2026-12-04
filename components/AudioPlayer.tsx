"use client";

import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { Volume2, Square, Loader2 } from "lucide-react";

interface AudioPlayerProps {
  job: JobCard;
}

const MAX_AUDIO_CACHE_ENTRIES = 20;
const speakAudioCache = new Map<string, string>();

function getCachedAudio(text: string): string | undefined {
  const cached = speakAudioCache.get(text);
  if (!cached) return undefined;
  speakAudioCache.delete(text);
  speakAudioCache.set(text, cached);
  return cached;
}

function setCachedAudio(text: string, dataUrl: string): void {
  if (speakAudioCache.has(text)) {
    speakAudioCache.delete(text);
  } else if (speakAudioCache.size >= MAX_AUDIO_CACHE_ENTRIES) {
    const oldestKey = speakAudioCache.keys().next().value;
    if (oldestKey !== undefined) {
      speakAudioCache.delete(oldestKey);
    }
  }
  speakAudioCache.set(text, dataUrl);
}

export function AudioPlayer({ job }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { subtotal, balance } = totals(job);
  const advance = job.advance_paid ?? 0;
  const customer = job.customer_name || "گاہک";
  const customerHonorific = /صاحب|sahab/i.test(customer)
    ? `محترم ${customer}`
    : `محترم ${customer} صاحب`;

  const speakText =
    `${customerHonorific}، آپ کی کل رقم ${subtotal} روپے ہے، ` +
    `ایڈوانس ${advance} روپے وصول ہوئے، ` +
    (job.paid || balance <= 0
      ? "اور تمام رقم ادا ہو چکی ہے۔ شکریہ۔"
      : `اور باقی واجب الادا رقم ${balance} روپے ہے۔ شکریہ۔`);

  const stopPlayback = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.src = "";
      audioRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  const playAudioUrl = async (audioUrl: string) => {
    stopPlayback();
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      setIsPlaying(false);
    };
    audio.onerror = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      fallbackBrowserSpeech();
    };
    await audio.play();
    setIsPlaying(true);
  };

  const handleSpeak = async () => {
    if (isPlaying) {
      stopPlayback();
      setIsPlaying(false);
      return;
    }

    const cachedAudioUrl = getCachedAudio(speakText);
    if (cachedAudioUrl) {
      try {
        toast.success("محفوظ شدہ آواز چلائی جا رہی ہے • Replaying cached Urdu audio");
        await playAudioUrl(cachedAudioUrl);
      } catch (err) {
        console.warn("Cached audio playback failed, using browser speechSynthesis fallback:", err);
        fallbackBrowserSpeech();
      }
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: speakText }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          const mime = data.mimeType || "audio/wav";
          const dataUrl = `data:${mime};base64,${data.audioBase64}`;
          setCachedAudio(speakText, dataUrl);
          await playAudioUrl(dataUrl);
          return;
        }
      }
      fallbackBrowserSpeech();
    } catch (err) {
      console.warn("POST /api/speak not live or failed, using browser speechSynthesis fallback:", err);
      fallbackBrowserSpeech();
    } finally {
      setIsLoading(false);
    }
  };

  const fallbackBrowserSpeech = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("آواز کی سہولت دستیاب نہیں ہے • Voice playback unavailable");
      setIsPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const urduVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ur"));

    let utterance: SpeechSynthesisUtterance;
    if (urduVoice) {
      utterance = new SpeechSynthesisUtterance(speakText);
      utterance.lang = "ur-PK";
      utterance.voice = urduVoice;
    } else {
      const romanCustomerRaw = /[A-Za-z]/.test(customer)
        ? customer.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim()
        : "Gahak";
      const romanHonorific = /sahab/i.test(romanCustomerRaw)
        ? `Mohtaram ${romanCustomerRaw}`
        : `Mohtaram ${romanCustomerRaw} sahab`;
      const romanSpeakText =
        `${romanHonorific}, aap ki kul raqam ${subtotal} rupay hai, ` +
        `advance ${advance} rupay wasool hue, ` +
        (job.paid || balance <= 0
          ? "aur tamam raqam ada ho chuki hai. Shukriya."
          : `aur baqi raqam ${balance} rupay hai. Shukriya.`);

      utterance = new SpeechSynthesisUtterance(romanSpeakText);
      utterance.lang = "en-PK";
    }
    utterance.rate = 0.95;

    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = (e) => {
      console.error("SpeechSynthesis error:", e);
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="w-full bg-emerald-50/60 border border-emerald-200/60 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-sm no-print" dir="rtl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSpeak}
          disabled={isLoading}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-sm active:scale-95 min-h-[44px] min-w-[44px] ${
            isPlaying
              ? "bg-rose-600 text-white ring-4 ring-rose-600/20"
              : "bg-emerald-700 text-white hover:bg-emerald-800 ring-2 ring-emerald-600/20"
          }`}
          aria-label={isPlaying ? "آواز بند کریں" : "رسید بول کر سنائیں"}
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isPlaying ? (
            <Square className="w-4 h-4 fill-white" />
          ) : (
            <Volume2 className="w-5 h-5" />
          )}
        </button>

        <div className="flex flex-col">
          <span className="font-urdu text-sm font-bold text-slate-900 leading-loose">
            {isPlaying ? "رسید سنائی جا رہی ہے..." : "رسید بول کر سنائیں"}
          </span>
          <span className="text-[10px] text-slate-400 font-medium leading-none">
            {isPlaying ? "Playing voice receipt" : "Voice Invoice Reader Urdu"}
          </span>
        </div>
      </div>

      {isPlaying && (
        <div className="flex items-center gap-1 pl-2">
          <span className="w-1 h-3.5 bg-emerald-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1 h-5 bg-emerald-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1 h-2.5 bg-emerald-600 rounded-full animate-bounce" />
        </div>
      )}
    </div>
  );
}