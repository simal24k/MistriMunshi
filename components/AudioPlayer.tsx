"use client";

import { useState, useRef, useEffect } from "react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";

interface AudioPlayerProps {
  job: JobCard;
}

export function AudioPlayer({ job }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { subtotal, balance } = totals(job);
  const customer = job.customer_name || "گاہک";

  const speakText =
    `محترم ${customer} صاحب، آپ کا کل بل ${subtotal} روپے بنا۔ ` +
    (job.advance_paid > 0 ? `${job.advance_paid} روپے ایڈوانس وصول ہو چکا ہے۔ ` : "") +
    (balance > 0
      ? `بقایا ${balance} روپے واجب الادا ہے۔ `
      : "ساری رقم ادا ہو چکی ہے۔ ") +
    "مستری منشی کے ذریعے کام کروانے کا شکریہ۔";

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handleSpeak = async () => {
    if (isPlaying) {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: speakText, trade: job.trade }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.audioBase64) {
          const audio = new Audio(`data:audio/mp3;base64,${data.audioBase64}`);
          audioRef.current = audio;
          audio.onended = () => setIsPlaying(false);
          audio.onerror = () => fallbackBrowserSpeech();
          await audio.play();
          setIsPlaying(true);
          setIsLoading(false);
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
      alert("آواز کی سہولت دستیاب نہیں ہے / Speech synthesis not supported");
      setIsPlaying(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(speakText);
    utterance.lang = "ur-PK";
    utterance.rate = 0.95;

    const voices = window.speechSynthesis.getVoices();
    const urduVoice =
      voices.find((v) => v.lang.includes("ur") || v.lang.includes("PK")) ||
      voices.find((v) => v.lang.includes("ar")) ||
      voices[0];

    if (urduVoice) {
      utterance.voice = urduVoice;
    }

    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = (e) => {
      console.error("SpeechSynthesis error:", e);
      setIsPlaying(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="w-full bg-teal-50/70 border border-teal-200/80 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm no-print">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSpeak}
          disabled={isLoading}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-sm active:scale-95 min-h-[48px] min-w-[48px] ${
            isPlaying
              ? "bg-rose-600 text-white ring-4 ring-rose-600/20"
              : "bg-teal-700 text-white hover:bg-teal-800 ring-2 ring-teal-600/20"
          }`}
          aria-label={isPlaying ? "آواز بند کریں" : "رسید بول کر سنائیں"}
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : isPlaying ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-6 h-6"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <rect x="6" y="6" width="12" height="12" rx="1.5" />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-6 h-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
              />
            </svg>
          )}
        </button>

        <div className="flex flex-col gap-0.5">
          <div className="text-base font-bold text-teal-900 leading-relaxed">
            {isPlaying ? "رسید سنائی جا رہی ہے..." : "رسید بول کر سنائیں"}
          </div>
          <div className="text-xs text-teal-700/80 font-medium leading-tight">
            {isPlaying ? "Playing voice receipt..." : "Voice Invoice Reader (Urdu)"}
          </div>
        </div>
      </div>

      {isPlaying && (
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-4 bg-teal-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
          <span className="w-1.5 h-6 bg-teal-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
          <span className="w-1.5 h-3 bg-teal-600 rounded-full animate-bounce" />
        </div>
      )}
    </div>
  );
}
