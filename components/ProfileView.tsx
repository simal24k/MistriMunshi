"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import type { JobCard, ThekedarProfile, Trade } from "@/lib/types";
import { totals } from "@/lib/totals";
import {
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  User,
  Phone,
  MapPin,
  Lock,
  LogOut,
  ArrowRight,
  Briefcase,
} from "lucide-react";

interface ProfileViewProps {
  profile: ThekedarProfile;
  jobs: JobCard[];
  onSave: (updates: Partial<Omit<ThekedarProfile, "id">>) => void;
  onLogout: () => void;
}

const TRADE_OPTIONS: Array<{
  id: Trade;
  ur: string;
  en: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "electrician", ur: "الیکٹریشن", en: "Electrical", icon: Zap },
  { id: "plumber", ur: "پلمبر", en: "Plumbing", icon: Wrench },
  { id: "ac", ur: "اے سی", en: "AC Tech", icon: Snowflake },
  { id: "other", ur: "جنرل / دیگر", en: "General", icon: Hammer },
];

export function ProfileView({
  profile,
  jobs,
  onSave,
  onLogout,
}: ProfileViewProps) {
  const [name, setName] = useState(profile.name);
  const [primaryTrade, setPrimaryTrade] = useState<Trade>(profile.primaryTrade);
  const [location, setLocation] = useState(profile.location);
  const [phone, setPhone] = useState(profile.phone);
  const [pin, setPin] = useState(profile.pin ?? "");
  const [error, setError] = useState<string | null>(null);

  let settledCount = 0;
  let pendingUdhaar = 0;
  for (const job of jobs) {
    const { balance } = totals(job);
    if (job.paid || balance <= 0) {
      settledCount += 1;
    } else {
      pendingUdhaar += balance;
    }
  }

  const currentTradeMeta =
    TRADE_OPTIONS.find((t) => t.id === primaryTrade) ?? TRADE_OPTIONS[3];
  const TradeIcon = currentTradeMeta.icon;

  const initials = (name.trim() || profile.name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "MM";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Name cannot be empty • نام درج کرنا ضروری ہے");
      return;
    }

    const cleanPin = pin.trim();
    if (cleanPin && !/^\d{4}$/.test(cleanPin)) {
      setError("PIN must be 4 digits • پن کوڈ 4 ہندسوں کا ہونا چاہیے");
      return;
    }

    onSave({
      name: name.trim(),
      primaryTrade,
      location: location.trim() || "Karachi",
      phone: phone.trim(),
      pin: cleanPin,
    });

    toast.success("پروفائل محفوظ ہو گیا • Profile changes saved");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-4"
      dir="ltr"
    >
      {/* Profile Aurora Summary Card (Reference Image 5) */}
      <div className="rounded-[30px] bg-white border border-slate-200/80 p-3 shadow-[0_8px_28px_-8px_rgba(15,23,42,0.08)]">
        {/* Soft Green Aurora Mesh Header Banner */}
        <div
          className="h-28 w-full rounded-[22px] relative overflow-hidden"
          style={{
            background:
              "radial-gradient(circle at 20% 25%, #6EE7B7 0%, transparent 45%), radial-gradient(circle at 82% 20%, #10B981 0%, transparent 50%), radial-gradient(circle at 50% 95%, #047857 0%, transparent 55%), linear-gradient(135deg, #065F46 0%, #34D399 60%, #A7F3D0 100%)",
          }}
        >
          <div className="absolute top-3 right-3 rounded-full bg-white/20 backdrop-blur-md border border-white/30 px-2.5 py-1 text-[10px] font-bold text-white flex items-center gap-1">
            <TradeIcon className="w-3 h-3" />
            <span>{currentTradeMeta.en}</span>
          </div>
        </div>

        {/* Overlapping Circular Avatar Badge */}
        <div className="px-2 flex items-end justify-between -mt-10 relative z-10">
          <div className="w-20 h-20 rounded-full bg-[#0B1F17] text-white border-4 border-white shadow-md flex items-center justify-center text-xl font-extrabold tracking-wide">
            {initials}
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200/80 px-3.5 py-1.5 text-[11px] font-bold transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Account</span>
          </button>
        </div>

        {/* Display Name, Trade Subtitle & Clean Pill Badges */}
        <div className="px-2 mt-3 flex flex-col gap-1.5">
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {name.trim() || profile.name}
          </h2>
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5 text-emerald-700" />
            <span>
              {currentTradeMeta.en} • {currentTradeMeta.ur}
            </span>
          </p>

          <div className="flex items-center gap-1.5 flex-wrap mt-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
              <MapPin className="w-3 h-3 text-emerald-600" />
              {location.trim() || "Karachi"}
            </span>
            {phone.trim() && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200/80 px-2.5 py-1 text-[10px] font-bold text-slate-700 tabular-nums">
                <Phone className="w-3 h-3 text-slate-500" />
                {phone.trim()}
              </span>
            )}
          </div>
        </div>

        {/* 3-Column Metrics Row */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-3 gap-2 px-1">
          <div className="rounded-2xl bg-slate-50/90 border border-slate-100 p-2.5 text-center flex flex-col">
            <span className="text-base font-extrabold text-slate-900 tabular-nums">
              {jobs.length}
            </span>
            <span className="text-[10px] font-semibold text-slate-500">
              Total Jobs
            </span>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-2.5 text-center flex flex-col">
            <span className="text-base font-extrabold text-emerald-800 tabular-nums">
              {settledCount}
            </span>
            <span className="text-[10px] font-semibold text-emerald-700">
              Settled
            </span>
          </div>

          <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-2.5 text-center flex flex-col">
            <span className="text-sm font-extrabold text-rose-700 tabular-nums truncate">
              Rs. {pendingUdhaar.toLocaleString()}
            </span>
            <span className="text-[10px] font-semibold text-rose-600">
              Pending Udhaar
            </span>
          </div>
        </div>
      </div>

      {/* Frosted Form Cards */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-slate-200/80 p-4 shadow-xs flex flex-col gap-3.5">
          {/* Name */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-teal-700" />
              <span>Name • نام</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ustad Tariq"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Occupation / Primary Trade */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-700">
              Occupation / Primary Trade • شعبہ
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {TRADE_OPTIONS.map((t) => {
                const Icon = t.icon;
                const isSelected = primaryTrade === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPrimaryTrade(t.id)}
                    className={`rounded-2xl py-2 px-1 border flex flex-col items-center justify-center gap-0.5 transition-all ${
                      isSelected
                        ? "bg-[#0B1F17] text-white border-[#0B1F17] shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] font-bold leading-tight whitespace-nowrap">
                      {t.en}
                    </span>
                    <span
                      className={`text-[9px] leading-none ${
                        isSelected ? "text-emerald-300" : "text-slate-400"
                      }`}
                    >
                      {t.ur}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Address / Area */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-teal-700" />
              <span>Address / Area • علاقہ</span>
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Gulshan-e-Iqbal, Karachi"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* Contact Number */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-teal-700" />
              <span>Contact Number • فون نمبر</span>
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0300-8214590"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          {/* 4-digit PIN */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-teal-700" />
              <span>4-Digit PIN (Optional Lock)</span>
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="Leave blank for 1-tap login"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-bold tracking-[0.25em] placeholder:tracking-normal placeholder:font-normal text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 text-center">
            {error}
          </div>
        )}

        {/* Full-width Dark Obsidian Pill CTA */}
        <motion.button
          type="submit"
          whileTap={{ scale: 0.98 }}
          className="w-full rounded-full bg-[#0D1012] hover:bg-slate-900 text-white font-bold text-sm py-2.5 px-2.5 pr-5 flex items-center justify-between shadow-lg transition-colors"
        >
          <span className="w-9 h-9 rounded-full bg-white text-[#0D1012] flex items-center justify-center shrink-0">
            <ArrowRight className="w-4 h-4" />
          </span>
          <span>Save Changes • تبدیلیاں محفوظ کریں</span>
          <span className="w-9" />
        </motion.button>

        {/* Secondary Switch Account / Logout Pill */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full rounded-full bg-white hover:bg-rose-50 text-rose-700 border border-rose-200/80 font-bold text-xs py-3 flex items-center justify-center gap-2 shadow-2xs transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Switch Account / Logout • اکاؤنٹ تبدیل کریں</span>
        </button>
      </form>
    </motion.div>
  );
}
