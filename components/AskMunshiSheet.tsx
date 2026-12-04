"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import {
  Sparkles,
  X,
  Send,
  Wallet,
  TrendingUp,
  MapPin,
  AlertCircle,
  Calculator,
  CheckCircle2,
} from "lucide-react";

interface AskMunshiSheetProps {
  open: boolean;
  onClose: () => void;
  ledger: JobCard[];
  thekedarName?: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  toolsUsed?: string[];
}

let msgCounter = 0;
function nextMsgId(prefix: "u" | "a"): string {
  msgCounter += 1;
  return `${prefix}-${msgCounter}`;
}

const SUGGESTIONS = [
  {
    q: "Kis ne paise dene hain?",
    ur: "کس نے پیسے دینے ہیں؟",
    icon: Wallet,
  },
  {
    q: "Is haftay ki kamai?",
    ur: "اس ہفتے کی کمائی؟",
    icon: TrendingUp,
  },
  {
    q: "Gulshan ke pending bills",
    ur: "گلشن کے بقایا بل",
    icon: MapPin,
  },
  {
    q: "Sab se bara udhaar?",
    ur: "سب سے بڑا ادھار؟",
    icon: AlertCircle,
  },
  {
    q: "Total kitna udhaar baqi hai?",
    ur: "کل کتنا ادھار باقی ہے؟",
    icon: Calculator,
  },
  {
    q: "Kitne bills ada ho chuke hain?",
    ur: "کتنے بل ادا ہو چکے ہیں؟",
    icon: CheckCircle2,
  },
] as const;

function buildLocalFallbackAnswer(question: string, ledger: JobCard[]): string {
  const q = question.toLowerCase();
  const unpaid = ledger.filter((j) => !j.paid && totals(j).balance > 0);
  const totalPending = unpaid.reduce((s, j) => s + totals(j).balance, 0);
  const totalBilled = ledger.reduce((s, j) => s + totals(j).subtotal, 0);

  if (q.includes("gulshan")) {
    const gulshanJobs = unpaid.filter((j) =>
      (j.area ?? "").toLowerCase().includes("gulshan")
    );
    if (gulshanJobs.length === 0) {
      return "Gulshan mein koi pending bill nahi hai.";
    }
    return gulshanJobs
      .map((j) => `${j.customer_name || "Gahak"}: Rs. ${totals(j).balance.toLocaleString()}`)
      .join(" • ");
  }

  if (q.includes("bara")) {
    if (unpaid.length === 0) return "Koi pending udhaar nahi hai.";
    const top = [...unpaid].sort((a, b) => totals(b).balance - totals(a).balance)[0];
    return `Sab se bara udhaar ${top.customer_name || "Gahak"} ka hai: Rs. ${totals(top).balance.toLocaleString()}.`;
  }

  if (q.includes("kamai") || q.includes("revenue") || q.includes("ada")) {
    const collected = Math.max(0, totalBilled - totalPending);
    return `Kul ${ledger.length} bills mein se Rs. ${collected.toLocaleString()} wasool hue hain aur Rs. ${totalPending.toLocaleString()} baqi hain.`;
  }

  if (unpaid.length === 0) {
    return "Mubarak! Tamam gahakon ne bills ada kar diye hain.";
  }

  const names = unpaid
    .slice(0, 4)
    .map((j) => `${j.customer_name || "Gahak"} (Rs. ${totals(j).balance.toLocaleString()})`)
    .join(", ");
  return `${unpaid.length} gahakon ke zimme kul Rs. ${totalPending.toLocaleString()} baqi hain: ${names}.`;
}

export function AskMunshiSheet({
  open,
  onClose,
  ledger,
  thekedarName,
}: AskMunshiSheetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAsking]);

  const askQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || isAsking) return;

    const userMsg: ChatMessage = {
      id: nextMsgId("u"),
      role: "user",
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsAsking(true);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, ledger }),
      });

      if (res.ok) {
        const data = await res.json();
        const answer =
          typeof data.answer === "string" && data.answer.trim()
            ? data.answer.trim()
            : buildLocalFallbackAnswer(q, ledger);
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId("a"),
            role: "assistant",
            text: answer,
            toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : undefined,
          },
        ]);
        return;
      }

      throw new Error(`Status ${res.status}`);
    } catch {
      const fallback = buildLocalFallbackAnswer(q, ledger);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("a"),
          role: "assistant",
          text: fallback,
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-center bg-slate-950/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: "100%", scale: 0.96, borderRadius: "32px" }}
            animate={{ y: 0, scale: 1, borderRadius: "0px" }}
            exit={{ y: "100%", scale: 0.96, borderRadius: "32px" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="w-full max-w-md h-full flex flex-col bg-gradient-to-b from-[#0B1F17] via-[#0F2A20] to-[#F6FAF8] text-slate-900 overflow-hidden shadow-2xl"
          >
            {/* Airy Top Header */}
            <div className="px-5 pt-5 pb-4 text-white flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-400/20 border border-emerald-300/30 flex items-center justify-center text-emerald-300 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="flex flex-col text-right" dir="rtl">
                  <h2 className="text-base font-extrabold text-white leading-snug">
                    Ask anything about your khata
                  </h2>
                  <span className="font-urdu text-xs text-emerald-200/90">
                    اپنے کھاتے کے بارے میں کچھ بھی پوچھیں
                  </span>
                  {thekedarName && (
                    <span className="text-[10px] text-emerald-300/75 mt-0.5">
                      {thekedarName} • {ledger.length} jobs in ledger
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Ask Munshi"
                className="w-10 h-10 rounded-full bg-white/12 hover:bg-white/20 text-white flex items-center justify-center border border-white/15 shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Frosted 2x3 Suggestion Cards */}
            <div className="px-4 pb-4 shrink-0">
              <div className="grid grid-cols-2 gap-2">
                {SUGGESTIONS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.button
                      key={item.q}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={isAsking}
                      onClick={() => askQuestion(item.q)}
                      className="rounded-2xl bg-white/12 hover:bg-white/18 backdrop-blur-md border border-white/15 p-3 text-left flex flex-col gap-1.5 text-white transition-colors disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between">
                        <span className="w-7 h-7 rounded-xl bg-emerald-400/20 text-emerald-200 flex items-center justify-center">
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-[10px] text-emerald-200/80 font-medium" dir="rtl">
                          {item.ur}
                        </span>
                      </div>
                      <span className="text-xs font-bold leading-snug text-white">
                        {item.q}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Conversational Chat Thread */}
            <div className="flex-1 bg-[#F6FAF8] rounded-t-[28px] px-4 pt-4 pb-3 overflow-y-auto flex flex-col gap-3">
              {messages.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-8 gap-2 text-slate-500">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-700">
                    Tap any card above or type a question in Urdu / Roman Urdu
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Munshi reads your exact saved bills using verified totals.
                  </p>
                </div>
              ) : (
                messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex flex-col max-w-[88%] ${
                      msg.role === "user"
                        ? "self-end items-end"
                        : "self-start items-start"
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                        msg.role === "user"
                          ? "bg-[#0B1F17] text-white rounded-br-md"
                          : "bg-white border border-slate-200/90 text-slate-800 rounded-bl-md"
                      }`}
                    >
                      {msg.text}
                    </div>
                    {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        {Array.from(new Set(msg.toolsUsed)).map((tool) => (
                          <span
                            key={tool}
                            className="rounded-full bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 text-[9px] font-semibold text-emerald-800"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))
              )}

              {isAsking && (
                <div className="self-start rounded-2xl rounded-bl-md bg-white border border-slate-200 px-4 py-3 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce" />
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Bottom Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askQuestion(input);
              }}
              className="bg-white border-t border-slate-200/80 px-4 py-3 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Munshi (e.g. Tariq ka kitna baqi hai?)"
                disabled={isAsking}
                className="flex-1 rounded-2xl bg-slate-100/90 border border-slate-200/80 px-3.5 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="submit"
                disabled={isAsking || !input.trim()}
                aria-label="Send question"
                className="w-12 h-12 rounded-2xl bg-[#0B1F17] hover:bg-emerald-900 text-white flex items-center justify-center disabled:opacity-40 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
