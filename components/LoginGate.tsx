"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import type { ThekedarProfile } from "@/lib/types";
import {
  Wallet,
  Wrench,
  Receipt,
  User,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";

type LangMode = "en" | "ur";
type AuthMode = "login" | "signup";

interface LoginGateProps {
  thekedars: ThekedarProfile[];
  onLogin: (
    id: string,
    pin?: string,
    remember?: boolean
  ) => { success: boolean; error?: string };
  onRegister: (
    profile: Omit<ThekedarProfile, "id">,
    remember?: boolean
  ) => ThekedarProfile;
}

const COPY = {
  en: {
    brand: "Mistri Munshi",
    subtitle: "Smart khata, smarter kaam",
    quickLabel: "Saved Accounts",
    namePlaceholder: "Thekedar Name (e.g. Ustad Tariq)",
    pinPlaceholderLogin: "4-Digit PIN (leave blank if none)",
    pinPlaceholderSignup: "4-Digit PIN (optional)",
    signInBtn: "Sign In",
    signUpBtn: "Create Account",
    noAccountPrompt: "Don't have an account?",
    noAccountAction: "Sign up",
    hasAccountPrompt: "Already have an account?",
    hasAccountAction: "Sign in",
    errEmptyName: "Please enter your name.",
    errNotFound: "Account not found. Tap Sign up below to create one.",
    errPinFormat: "PIN must be exactly 4 digits.",
    errPinWrong: "Incorrect 4-digit PIN. Please try again.",
    welcomeBack: "Welcome back",
    createdSuccess: "Account created",
  },
  ur: {
    brand: "Mistri Munshi",
    subtitle: "آپ کا ڈیجیٹل منشی",
    quickLabel: "محفوظ اکاؤنٹس",
    namePlaceholder: "ٹھیکیدار کا نام (مثلاً Ustad Tariq)",
    pinPlaceholderLogin: "4 ہندسوں کا PIN (اگر لگا ہو)",
    pinPlaceholderSignup: "4 ہندسوں کا PIN (اختیاری)",
    signInBtn: "Sign In • لاگ ان",
    signUpBtn: "Create Account • اکاؤنٹ بنائیں",
    noAccountPrompt: "اکاؤنٹ نہیں ہے؟",
    noAccountAction: "Sign up",
    hasAccountPrompt: "پہلے سے اکاؤنٹ ہے؟",
    hasAccountAction: "Sign in",
    errEmptyName: "براہ کرم اپنا نام درج کریں۔",
    errNotFound: "یہ اکاؤنٹ موجود نہیں۔ نیچے Sign up پر کلک کر کے نیا بنائیں۔",
    errPinFormat: "PIN صرف 4 ہندسوں کا ہونا چاہیے۔",
    errPinWrong: "PIN غلط ہے۔ دوبارہ کوشش کریں۔",
    welcomeBack: "خوش آمدید",
    createdSuccess: "نیا اکاؤنٹ بن گیا",
  },
} as const;

export function LoginGate({ thekedars, onLogin, onRegister }: LoginGateProps) {
  const [lang, setLang] = useState<LangMode>("en");
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const t = COPY[lang];

  const matchedProfile = thekedars.find(
    (item) => item.name.trim().toLowerCase() === name.trim().toLowerCase()
  );

  const handleQuickChipTap = (profile: ThekedarProfile) => {
    setMode("login");
    setName(profile.name);
    setPin("");
    setError(null);

    if (!profile.pin) {
      const res = onLogin(profile.id, undefined, true);
      if (res.success) {
        toast.success(`${t.welcomeBack}, ${profile.name}`);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedPin = pin.trim();

    if (!trimmedName) {
      setError(t.errEmptyName);
      return;
    }

    if (mode === "login") {
      if (!matchedProfile) {
        setError(t.errNotFound);
        return;
      }
      if (matchedProfile.pin && !/^\d{4}$/.test(trimmedPin)) {
        setError(t.errPinFormat);
        return;
      }
      const res = onLogin(matchedProfile.id, trimmedPin, true);
      if (!res.success) {
        setError(t.errPinWrong);
        return;
      }
      toast.success(`${t.welcomeBack}, ${matchedProfile.name}`);
      return;
    }

    if (trimmedPin && !/^\d{4}$/.test(trimmedPin)) {
      setError(t.errPinFormat);
      return;
    }

    const created = onRegister(
      {
        name: trimmedName,
        phone: "",
        location: "Karachi",
        primaryTrade: "other",
        ...(trimmedPin ? { pin: trimmedPin } : {}),
      },
      true
    );
    toast.success(`${t.createdSuccess} • ${created.name}`);
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between bg-[#07130E] text-white px-5 pt-5 pb-7 relative overflow-hidden"
      dir="ltr"
    >
      {/* Top Radial Emerald Glow + Subtle Dark Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 10%, rgba(52, 211, 153, 0.28) 0%, rgba(16, 185, 129, 0.1) 30%, rgba(7, 19, 14, 0) 62%), radial-gradient(circle at 50% 50%, transparent 55%, rgba(3, 9, 6, 0.85) 100%)",
        }}
      />

      {/* Top-Right Bilingual Pill Switcher */}
      <div className="relative z-10 flex items-center justify-end">
        <div className="inline-flex items-center rounded-full bg-[#10281E]/85 backdrop-blur-md p-1 border border-emerald-400/15">
          <button
            type="button"
            onClick={() => setLang("ur")}
            className={`min-h-[36px] px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
              lang === "ur"
                ? "bg-[#92F294] text-[#071911] shadow-xs"
                : "text-emerald-100/70 hover:text-white"
            }`}
          >
            اردو
          </button>
          <button
            type="button"
            onClick={() => setLang("en")}
            className={`min-h-[36px] px-3 py-1 rounded-full text-[11px] font-bold transition-all ${
              lang === "en"
                ? "bg-[#92F294] text-[#071911] shadow-xs"
                : "text-emerald-100/70 hover:text-white"
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Center Stack: Floating Icon Trio, Title & Frosted Dark-Emerald Auth Card */}
      <div className="relative z-10 flex flex-col items-center my-auto py-4">
        {/* Floating Icon Trio */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex items-center justify-center gap-5 mb-5"
        >
          {/* Left Tilted Glass Square (-12deg) */}
          <div className="w-12 h-12 rounded-2xl -rotate-12 bg-[#10281E]/80 backdrop-blur-md border border-emerald-400/20 flex items-center justify-center text-emerald-200/80 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <Wrench className="w-5 h-5" />
          </div>

          {/* Center Glowing Frosted-Emerald Wallet Badge */}
          <div className="w-[74px] h-[74px] rounded-2xl bg-gradient-to-b from-emerald-400/25 to-[#0C2118]/95 backdrop-blur-xl border border-emerald-300/40 flex items-center justify-center shadow-[0_0_38px_rgba(134,239,172,0.38),0_12px_28px_rgba(0,0,0,0.5)]">
            <Wallet className="w-8 h-8 text-white" />
          </div>

          {/* Right Tilted Glass Square (+12deg) */}
          <div className="w-12 h-12 rounded-2xl rotate-12 bg-[#10281E]/80 backdrop-blur-md border border-emerald-400/20 flex items-center justify-center text-emerald-200/80 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <Receipt className="w-5 h-5" />
          </div>
        </motion.div>

        {/* Brand Title & Muted Mint-Gray Bilingual Subtitle */}
        <h1 className="text-[28px] font-extrabold tracking-tight text-white text-center leading-tight">
          {t.brand}
        </h1>
        <p
          className={`mt-1 text-xs font-medium text-emerald-100/65 text-center ${
            lang === "ur" ? "font-urdu" : ""
          }`}
          dir={lang === "ur" ? "rtl" : "ltr"}
        >
          {t.subtitle}
        </p>

        {/* Frosted Dark-Emerald Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06 }}
          className="w-full mt-6 rounded-3xl bg-[#10281E]/85 backdrop-blur-xl border border-emerald-400/15 p-5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.65)] flex flex-col gap-4"
        >
          {/* Saved-Account Quick-Select Pills */}
          {thekedars.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200/60 px-1">
                {t.quickLabel}
              </span>
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
                {thekedars.map((profile) => {
                  const isSelected =
                    name.trim().toLowerCase() === profile.name.trim().toLowerCase();
                  return (
                    <motion.button
                      key={profile.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleQuickChipTap(profile)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors min-h-[40px] ${
                        isSelected
                          ? "bg-[#92F294]/20 border-[#92F294]/60 text-[#92F294]"
                          : "bg-[#081610]/80 border-white/10 text-emerald-100/85 hover:border-emerald-400/35"
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-400/20 text-emerald-200 flex items-center justify-center text-[9px] font-extrabold">
                        {profile.name.slice(0, 2).toUpperCase()}
                      </span>
                      <span>{profile.name}</span>
                      {profile.pin ? (
                        <Lock className="w-3 h-3 text-emerald-200/50" />
                      ) : (
                        <Sparkles className="w-3 h-3 text-[#92F294]" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Two Dark Pill Inputs + Lime-Mint CTA */}
          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSubmit}
              className="flex flex-col gap-3"
            >
              {/* Input 1: Thekedar Name */}
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-emerald-200/50 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                  placeholder={t.namePlaceholder}
                  className="w-full h-12 rounded-xl bg-[#081610]/90 border border-white/10 pl-10 pr-4 text-sm font-medium text-white placeholder:text-emerald-100/40 focus:outline-none focus:ring-2 focus:ring-[#92F294]/60 focus:border-[#92F294]/60"
                />
              </div>

              {/* Input 2: 4-Digit PIN with Show/Hide Toggle */}
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-emerald-200/50 absolute left-3.5 pointer-events-none" />
                <input
                  type={showPin ? "text" : "password"}
                  inputMode="numeric"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, ""));
                    setError(null);
                  }}
                  placeholder={
                    mode === "login"
                      ? t.pinPlaceholderLogin
                      : t.pinPlaceholderSignup
                  }
                  className="w-full h-12 rounded-xl bg-[#081610]/90 border border-white/10 pl-10 pr-12 text-sm font-medium tracking-[0.22em] placeholder:tracking-normal text-white placeholder:text-emerald-100/40 focus:outline-none focus:ring-2 focus:ring-[#92F294]/60 focus:border-[#92F294]/60"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  aria-label={showPin ? "Hide PIN" : "Show PIN"}
                  className="absolute right-0.5 w-11 h-12 flex items-center justify-center text-emerald-100/50 hover:text-emerald-200 transition-colors"
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3 py-2 text-xs font-medium text-rose-200">
                  {error}
                </div>
              )}

              {/* Full-Width Lime-Mint Pill CTA Button */}
              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                className="mt-1 w-full h-12 rounded-full bg-[#92F294] hover:bg-[#7EE880] text-[#071911] font-semibold text-sm shadow-[0_10px_28px_-6px_rgba(146,242,148,0.45)] transition-colors"
              >
                {mode === "login" ? t.signInBtn : t.signUpBtn}
              </motion.button>
            </motion.form>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Bottom Inline Switcher */}
      <div className="relative z-10 flex items-center justify-center gap-1.5 text-xs">
        <span className="text-emerald-100/60">
          {mode === "login" ? t.noAccountPrompt : t.hasAccountPrompt}
        </span>
        <button
          type="button"
          onClick={() => {
            setMode((prev) => (prev === "login" ? "signup" : "login"));
            setError(null);
            setPin("");
          }}
          className="font-bold text-[#92F294] hover:text-[#7EE880] px-1 transition-colors"
        >
          {mode === "login" ? t.noAccountAction : t.hasAccountAction}
        </button>
      </div>
    </div>
  );
}
