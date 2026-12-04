"use client";

import { useState, useRef, useEffect } from "react";
import { toast } from "sonner";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";
import { Volume2, Square, Loader2 } from "lucide-react";

interface AudioPlayerProps {
  job: JobCard;
  thekedarName?: string;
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

export function AudioPlayer({ job, thekedarName: propsThekedarName }: AudioPlayerProps) {
  const { activeThekedar } = useStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { subtotal, balance } = totals(job);
  const advance = job.advance_paid ?? 0;
  const trimmedCustomer = (job.customer_name ?? "").trim();
  const customerName = trimmedCustomer.length > 0 ? trimmedCustomer : "Gahak";

  const trimmedThekedar = (propsThekedarName ?? activeThekedar?.name ?? "").trim();
  const thekedarName = trimmedThekedar.length > 0 ? trimmedThekedar : "Mistri";

  const isSettled = Boolean(job.paid) || balance <= 0;

  const speakText = isSettled
    ? `${customerName} کی رسید، وصول کنندہ ${thekedarName}۔ کل بل ${subtotal} روپے ہے، اور پوری رقم ادا ہو چکی ہے۔ کوئی بقایا نہیں۔`
    : advance > 0
      ? `${customerName} کی رسید، وصول کنندہ ${thekedarName}۔ کل بل ${subtotal} روپے، ایڈوانس ${advance} روپے، اور ${balance} روپے بقایا ہیں۔`
      : `${customerName} کی رسید، وصول کنندہ ${thekedarName}۔ کل بل ${subtotal} روپے، اور ${balance} روپے بقایا ہیں۔`;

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
      const romanCustomer = /[A-Za-z0-9]/.test(customerName)
        ? customerName.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim() || "Gahak"
        : "Gahak";
      const romanThekedar = /[A-Za-z0-9]/.test(thekedarName)
        ? thekedarName.replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim() || "Mistri"
        : "Mistri";

      const romanSpeakText = isSettled
        ? `${romanCustomer} ki raseed, wasool kuninda ${romanThekedar}. Kul bill ${subtotal} rupay hai, aur poori raqam ada ho chuki hai. Koi baqaya nahi.`
        : `${romanCustomer} ki raseed, wasool kuninda ${romanThekedar}. Kul bill ${subtotal} rupay, advance ${advance} rupay, baqaya ${balance} rupay.`;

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
    <div
      className="w-full bg-white/95 border border-emerald-200/80 rounded-2xl p-3 flex items-center justify-between gap-3 shadow-xs no-print"
      dir="rtl"
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSpeak}
          disabled={isLoading}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shadow-sm active:scale-95 min-h-[48px] min-w-[48px] ${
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

        <div className="flex flex-col gap-0.5 text-right">
          <span className="font-urdu text-sm font-bold text-slate-900">
            {isPlaying ? "رسید سنائی جا رہی ہے..." : "رسید بول کر سنائیں"}
          </span>
          <span className="text-[11px] text-slate-500 font-medium leading-tight">
            {isPlaying
              ? `Reading ${customerName} • ${thekedarName}`
              : `Voice Receipt • ${customerName}`}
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
