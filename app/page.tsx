"use client";

import { useState, useRef } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import type { JobCard, ThekedarProfile, Trade } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";
import { LoginGate } from "@/components/LoginGate";
import { ProfileView } from "@/components/ProfileView";
import { AskMunshiSheet } from "@/components/AskMunshiSheet";
import { RecordButton } from "@/components/RecordButton";
import { JobCardEditor } from "@/components/JobCardEditor";
import { InvoiceCard } from "@/components/InvoiceCard";
import { ShareBar, shareJobToWhatsApp } from "@/components/ShareBar";
import { AudioPlayer } from "@/components/AudioPlayer";
import { UdharList } from "@/components/UdharList";
import { RateCardEditor } from "@/components/RateCardEditor";
import { PhotoChecklist } from "@/components/PhotoChecklist";
import {
  Zap,
  Wrench,
  Snowflake,
  Hammer,
  Mic,
  Receipt,
  Wallet,
  Tag,
  Camera,
  ArrowRight,
  Plus,
  User,
  Home as HomeIcon,
  Sparkles,
  FileEdit,
} from "lucide-react";

type MainTab = "home" | "receipts" | "udhar" | "tools" | "profile";
type ToolsSubTab = "rates" | "photo";

interface ToastState {
  titleUr: string;
  titleEn: string;
  type: "success" | "info" | "warning";
}

const TRADE_OPTIONS = [
  { id: "electrician", icon: Zap, ur: "الیکٹریشن", en: "Electric" },
  { id: "plumber", icon: Wrench, ur: "پلمبر", en: "Plumber" },
  { id: "ac", icon: Snowflake, ur: "اے سی", en: "AC Tech" },
  { id: "other", icon: Hammer, ur: "دیگر", en: "General" },
] as const;

export default function Home() {
  const {
    isLoaded,
    thekedars,
    activeThekedar,
    jobs,
    loginThekedar,
    registerThekedar,
    updateThekedarProfile,
    logoutThekedar,
    saveJob,
    togglePaid,
  } = useStore();

  if (!isLoaded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 gap-3 min-h-screen bg-[#0B1F17] text-white">
        <div className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <span className="font-urdu font-bold text-sm">منشی لوڈ ہو رہا ہے...</span>
        <span className="text-xs text-emerald-200/80">Loading Mistri Munshi</span>
      </div>
    );
  }

  if (!activeThekedar) {
    return (
      <LoginGate
        thekedars={thekedars}
        onLogin={loginThekedar}
        onRegister={registerThekedar}
      />
    );
  }

  return (
    <ThekedarWorkspace
      key={activeThekedar.id}
      activeThekedar={activeThekedar}
      jobs={jobs}
      saveJob={saveJob}
      togglePaid={togglePaid}
      updateThekedarProfile={updateThekedarProfile}
      logoutThekedar={logoutThekedar}
    />
  );
}

interface ThekedarWorkspaceProps {
  activeThekedar: ThekedarProfile;
  jobs: JobCard[];
  saveJob: (job: JobCard) => JobCard;
  togglePaid: (id: string) => JobCard | null;
  updateThekedarProfile: (
    updates: Partial<Omit<ThekedarProfile, "id">>
  ) => ThekedarProfile | null;
  logoutThekedar: () => void;
}

function ThekedarWorkspace({
  activeThekedar,
  jobs,
  saveJob,
  togglePaid,
  updateThekedarProfile,
  logoutThekedar,
}: ThekedarWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<MainTab>("home");
  const [toolsSubTab, setToolsSubTab] = useState<ToolsSubTab>("rates");
  const [activeTrade, setActiveTrade] = useState<Trade>(
    activeThekedar.primaryTrade
  );

  // State for new/edited job workflow in Receipts
  const [editingJob, setEditingJob] = useState<JobCard | null>(null);
  const [jobParseSeq, setJobParseSeq] = useState(0);

  // State for selected job in Receipts view
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // State for target job to remind in Udhar view
  const [targetRemindJobId, setTargetRemindJobId] = useState<string | null>(null);

  // Voice Drawer & Ask Munshi Sheet states
  const [isAssistantModalOpen, setIsAssistantModalOpen] = useState(false);
  const [assistantSessionKey, setAssistantSessionKey] = useState(0);
  const [isAskOpen, setIsAskOpen] = useState(false);

  const invoiceCardRef = useRef<HTMLDivElement>(null);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  // Compute live totals strictly via totals()
  let totalCollected = 0;
  let totalUdhaar = 0;
  let unpaidCount = 0;

  for (const job of jobs) {
    const { subtotal, balance } = totals(job);
    if (job.paid || balance <= 0) {
      totalCollected += subtotal;
    } else {
      const collected = Math.max(0, Math.min(subtotal, job.advance_paid ?? 0));
      totalCollected += collected;
      totalUdhaar += Math.max(0, balance);
      unpaidCount += 1;
    }
  }

  const unpaidJobs = jobs.filter((j) => !j.paid && totals(j).balance > 0);

  const showToast = (toastData: ToastState) => {
    const message = `${toastData.titleUr} • ${toastData.titleEn}`;
    if (toastData.type === "success") {
      toast.success(message);
    } else if (toastData.type === "warning") {
      toast.warning(message);
    } else {
      toast.info(message);
    }
  };

  const openVoiceDrawer = () => {
    setAssistantSessionKey((prev) => prev + 1);
    setIsAssistantModalOpen(true);
  };

  const handleParsed = (job: JobCard) => {
    setEditingJob(job);
    setJobParseSeq((prev) => prev + 1);
    setActiveTab("receipts");
    toast.success("آواز سے بل تیار ہو گیا • Voice note parsed into job card");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSaveJob = (saved: JobCard) => {
    const committed = saveJob(saved);
    setEditingJob(null);
    if (committed.id) {
      setSelectedJobId(committed.id);
    }
    showToast({
      titleUr: "بل کامیابی سے محفوظ ہو گیا",
      titleEn: "Invoice saved to ledger",
      type: "success",
    });
    setActiveTab("receipts");
  };

  const handleSelectJobFromUdhar = (job: JobCard) => {
    if (job.id) {
      setSelectedJobId(job.id);
    }
    setEditingJob(null);
    setActiveTab("receipts");
  };

  const handleRecordNavigation = (
    tab: "new-job" | "invoices" | "udhar" | "rates" | "photo"
  ) => {
    if (tab === "new-job") setActiveTab("home");
    else if (tab === "invoices") setActiveTab("receipts");
    else if (tab === "udhar") setActiveTab("udhar");
    else if (tab === "rates") {
      setToolsSubTab("rates");
      setActiveTab("tools");
    } else if (tab === "photo") {
      setToolsSubTab("photo");
      setActiveTab("tools");
    }
  };

  // Assistant Intent Action: Clear Udhar
  const handleClearUdharAssistant = (query: string) => {
    const queryLower = query.toLowerCase();

    let matched = unpaidJobs.find((j) => {
      if (!j.customer_name) return false;
      const nameParts = j.customer_name.toLowerCase().split(/[\s/]+/);
      return nameParts.some((part) => part.length >= 3 && queryLower.includes(part));
    });

    if (!matched && unpaidJobs.length > 0) {
      matched = unpaidJobs[0];
    }

    if (matched && matched.id) {
      togglePaid(matched.id);
      return {
        success: true,
        customerName: matched.customer_name,
        balance: totals(matched).balance,
      };
    }

    return { success: false };
  };

  // Assistant Intent Action: Send WhatsApp Reminder
  const handleSendReminderAssistant = (query: string) => {
    const queryLower = query.toLowerCase();

    let matched = unpaidJobs.find((j) => {
      if (!j.customer_name) return false;
      const nameParts = j.customer_name.toLowerCase().split(/[\s/]+/);
      return nameParts.some((part) => part.length >= 3 && queryLower.includes(part));
    });

    if (!matched && unpaidJobs.length > 0) {
      matched = unpaidJobs[0];
    }

    if (matched && matched.id) {
      setTargetRemindJobId(matched.id);
      return { success: true, job: matched };
    }

    return { success: false };
  };

  const thekedarInitials = activeThekedar.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "MM";

  const navTabs: Array<{
    id: MainTab;
    ur: string;
    en: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "home", ur: "ہوم", en: "Home", icon: HomeIcon },
    { id: "receipts", ur: "رسیدیں", en: "Receipts", icon: Receipt },
    { id: "udhar", ur: "ادھار", en: "Udhaar", icon: Wallet },
    { id: "tools", ur: "ریٹس", en: "Rates", icon: Tag },
    { id: "profile", ur: "پروفائل", en: "Profile", icon: User },
  ];

  return (
    <div
      className={`flex-1 flex flex-col min-h-screen relative ${
        activeTab === "home" ? "bg-[#F4F7F5]" : "bg-[#F7FAF8]"
      }`}
    >
      {/* MAIN CONTENT AREA */}
      <main className="flex-1 w-full max-w-md mx-auto pb-28 flex flex-col">
        {/* VIEW 1: HOME (Deep Forest-Obsidian Hero + Frosted Glass Summary) */}
        {activeTab === "home" && (
          <div className="flex flex-col">
            {/* Deep Forest-Obsidian Top Hero (#0B1F17) */}
            <section
              className="bg-[#0B1F17] text-white px-4 pt-5 pb-7 rounded-b-[32px] relative overflow-hidden shadow-lg"
              dir="ltr"
            >
              {/* Iridescent emerald/teal ambient mesh glow */}
              <div
                className="pointer-events-none absolute inset-0 opacity-75"
                style={{
                  background:
                    "radial-gradient(circle at 15% 15%, rgba(16, 185, 129, 0.28) 0%, transparent 45%), radial-gradient(circle at 88% 22%, rgba(20, 184, 166, 0.24) 0%, transparent 45%), radial-gradient(circle at 50% 95%, rgba(163, 230, 53, 0.14) 0%, transparent 50%)",
                }}
              />

              {/* Top Greeting Row */}
              <div className="relative z-10 flex items-center justify-between gap-3 mb-5">
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] font-medium text-emerald-200/80">
                    Assalam-o-Alaikum,
                  </span>
                  <h1 className="text-lg font-extrabold tracking-tight text-white truncate">
                    {activeThekedar.name}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("profile")}
                  aria-label="Open profile"
                  className="w-11 h-11 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white font-extrabold text-xs flex items-center justify-center shrink-0 transition-colors"
                >
                  {thekedarInitials}
                </button>
              </div>

              {/* Frosted-Glass Summary Card with Iridescent Mesh Glow */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28 }}
                className="relative z-10 rounded-[26px] border border-white/20 bg-white/10 backdrop-blur-xl p-4 shadow-[0_20px_50px_-15px_rgba(16,185,129,0.35)] overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full opacity-50 blur-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg, #34D399 0%, #38BDF8 100%)",
                  }}
                />

                <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/15 px-2.5 py-1 text-[10px] font-bold text-emerald-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {activeThekedar.location}
                  </span>

                  <span className="rounded-full bg-amber-400/20 border border-amber-300/30 px-2.5 py-1 text-[10px] font-bold text-amber-200 tabular-nums">
                    {unpaidCount} Unpaid Bills
                  </span>
                </div>

                {/* Full-Width Total Billing Card + 2-Column Collected/Udhaar Grid */}
                <div className="relative z-10 flex flex-col gap-3">
                  <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-emerald-100/90">
                          Total Billing
                        </span>
                        <span className="font-urdu text-[11px] text-emerald-200/85" dir="rtl">
                          کل حساب
                        </span>
                      </div>
                      <span className="text-2xl font-black tracking-tight text-white tabular-nums mt-0.5">
                        Rs. {(totalCollected + totalUdhaar).toLocaleString()}
                      </span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/12 border border-emerald-300/20 px-2.5 py-1 text-[10px] font-bold text-lime-200 tabular-nums shrink-0">
                      <Receipt className="w-3.5 h-3.5 text-lime-300" />
                      <span>{jobs.length} Total Bills</span>
                    </div>
                  </div>

                  {/* Bold Tabular Figures: Total Collected & Pending Udhaar */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-black/25 border border-white/10 p-3 flex flex-col">
                      <span className="text-[10px] font-semibold text-emerald-200/80">
                        Total Collected
                      </span>
                      <span className="text-xl font-black tracking-tight text-emerald-300 tabular-nums mt-0.5">
                        Rs. {totalCollected.toLocaleString()}
                      </span>
                      <span className="font-urdu text-[11px] text-emerald-100/80 text-right mt-0.5" dir="rtl">
                        وصول شدہ
                      </span>
                    </div>

                    <div className="rounded-2xl bg-black/25 border border-white/10 p-3 flex flex-col">
                      <span className="text-[10px] font-semibold text-rose-200/85">
                        Pending Udhaar
                      </span>
                      <span className="text-xl font-black tracking-tight text-white tabular-nums mt-0.5">
                        Rs. {totalUdhaar.toLocaleString()}
                      </span>
                      <span className="font-urdu text-[11px] text-rose-200/90 text-right mt-0.5" dir="rtl">
                        باقی ادھار
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Floating Voice Record Trigger + Morphing Ask Munshi AI Pill Bar */}
              <div className="relative z-10 mt-4 flex flex-col gap-2.5">
                <div className="flex items-center gap-2.5">
                  {/* Voice Record Trigger */}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={openVoiceDrawer}
                    className="flex-1 rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-lime-300 text-[#0B1F17] font-extrabold text-xs px-4 py-3 flex items-center justify-center gap-2 shadow-[0_10px_28px_-6px_rgba(52,211,153,0.65)]"
                  >
                    <Mic className="w-4 h-4 shrink-0" />
                    <span>Voice Bill • آواز سے بل</span>
                  </motion.button>

                  {/* Quick Udhaar Jump */}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setActiveTab("udhar")}
                    className="rounded-full bg-white/12 hover:bg-white/18 backdrop-blur-md border border-white/20 text-white font-bold text-xs px-4 py-3 shrink-0 transition-colors"
                  >
                    Udhaar →
                  </motion.button>
                </div>

                {/* Morphing "Ask Munshi AI →" Emerald-Glass Pill Bar */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsAskOpen(true)}
                  className="w-full rounded-full bg-emerald-400/15 hover:bg-emerald-400/22 backdrop-blur-xl border border-emerald-300/35 px-4 py-3 flex items-center justify-between text-white shadow-inner transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-emerald-400/25 border border-emerald-300/40 flex items-center justify-center text-emerald-200">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div className="flex flex-col text-left leading-tight">
                      <span className="text-xs font-extrabold text-white">
                        Ask Munshi AI →
                      </span>
                      <span className="text-[10px] text-emerald-200/80">
                        Khata summary, udhaar & search
                      </span>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/12 px-2.5 py-1 text-[10px] font-bold text-emerald-100">
                    AI Chat
                  </span>
                </motion.button>
              </div>
            </section>

            {/* Uncluttered Home Lower Workspace */}
            <div className="px-4 pt-4 flex flex-col gap-4" dir="ltr">
              {/* Active Trade Switcher Pill */}
              <div className="rounded-2xl bg-white border border-slate-200/80 p-1.5 shadow-2xs">
                <div className="grid grid-cols-4 gap-1">
                  {TRADE_OPTIONS.map((t) => {
                    const Icon = t.icon;
                    const isSelected = activeTrade === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTrade(t.id)}
                        className={`rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-0.5 transition-all ${
                          isSelected
                            ? "bg-[#0B1F17] text-white shadow-xs"
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            isSelected ? "text-emerald-300" : "text-slate-400"
                          }`}
                        />
                        <span className="text-[10px] font-bold leading-tight">
                          {t.en}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Recent Jobs Preview (Max 3 items) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold text-slate-800">
                    Recent Bills • حالیہ بل
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("receipts")}
                    className="text-[11px] font-bold text-teal-700 hover:underline min-h-[36px]"
                  >
                    See all ({jobs.length})
                  </button>
                </div>

                {jobs.length === 0 ? (
                  <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-6 text-center flex flex-col items-center gap-2">
                    <span className="text-xs font-bold text-slate-700">
                      No bills yet for {activeThekedar.name}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Tap &ldquo;Voice Bill&rdquo; above to create your first job card.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {jobs.slice(0, 3).map((job, idx) => {
                      const { subtotal, balance } = totals(job);
                      const isSettled = Boolean(job.paid) || balance <= 0;
                      return (
                        <motion.button
                          key={job.id || idx}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() => handleSelectJobFromUdhar(job)}
                          className="rounded-2xl bg-white border border-slate-200/80 px-3.5 py-3 flex items-center justify-between gap-3 shadow-2xs hover:border-teal-300 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                isSettled ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                            />
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {job.customer_name || "Gahak"}
                              </span>
                              <span className="text-[10px] text-slate-400 truncate">
                                {job.area || "Karachi"} • {job.trade}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="text-right">
                              <span
                                className={`text-xs font-extrabold tabular-nums block ${
                                  isSettled ? "text-emerald-700" : "text-rose-600"
                                }`}
                              >
                                Rs. {(isSettled ? subtotal : balance).toLocaleString()}
                              </span>
                              <span className="text-[9px] font-semibold text-slate-400">
                                {isSettled ? "Paid" : "Udhaar"}
                              </span>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: RECEIPTS (Clean Job List + Perforated Ticket InvoiceCard + JobCardEditor) */}
        {activeTab === "receipts" && (
          <div className="px-4 pt-4 flex flex-col gap-4" dir="ltr">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                  Receipts • رسیدیں
                </h2>
                <span className="text-[11px] font-medium text-slate-500">
                  {jobs.length} saved bills in {activeThekedar.name}&apos;s ledger
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setEditingJob({
                      trade: activeTrade,
                      items: [
                        {
                          desc: "",
                          qty: 1,
                          unit_price: null,
                          kind: "labor",
                          rate_card_id: null,
                        },
                      ],
                      advance_paid: 0,
                      confidence: "high",
                      unclear: [],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                >
                  <FileEdit className="w-3.5 h-3.5 text-teal-700" />
                  <span>Manual</span>
                </button>
                <button
                  type="button"
                  onClick={openVoiceDrawer}
                  className="inline-flex items-center gap-1 rounded-full bg-[#0B1F17] text-white px-3.5 py-1.5 text-[11px] font-bold hover:bg-emerald-900"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Voice Bill</span>
                </button>
              </div>
            </div>

            {editingJob ? (
              <div dir="rtl">
                <JobCardEditor
                  key={`job-editor-${jobParseSeq}`}
                  job={editingJob}
                  onSave={handleSaveJob}
                  onCancel={() => setEditingJob(null)}
                />
              </div>
            ) : (
              <>
                {/* Clean Job Selector Strip */}
                {jobs.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {jobs.map((j) => {
                      const isActive = selectedJob?.id === j.id;
                      const { balance } = totals(j);
                      const isSettled = Boolean(j.paid) || balance <= 0;
                      return (
                        <button
                          key={j.id}
                          type="button"
                          onClick={() => setSelectedJobId(j.id ?? null)}
                          className={`shrink-0 rounded-2xl px-3.5 py-2 border text-left transition-all flex items-center gap-2 ${
                            isActive
                              ? "bg-[#0B1F17] text-white border-[#0B1F17] shadow-sm"
                              : "bg-white text-slate-700 border-slate-200/80 hover:border-teal-300"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isSettled ? "bg-emerald-400" : "bg-rose-500"
                            }`}
                          />
                          <div className="flex flex-col leading-tight">
                            <span className="text-xs font-bold whitespace-nowrap">
                              {j.customer_name || "Gahak"}
                            </span>
                            <span
                              className={`text-[10px] tabular-nums ${
                                isActive ? "text-emerald-200" : "text-slate-400"
                              }`}
                            >
                              Rs. {totals(j).subtotal.toLocaleString()}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {selectedJob ? (
                  <>
                    <AudioPlayer
                      job={selectedJob}
                      thekedarName={activeThekedar.name}
                    />
                    <InvoiceCard
                      ref={invoiceCardRef}
                      job={selectedJob}
                      thekedarName={activeThekedar.name}
                      thekedarPhone={activeThekedar.phone}
                      onBack={() => setActiveTab("home")}
                      onQuickShare={() =>
                        shareJobToWhatsApp(
                          selectedJob,
                          activeThekedar.name,
                          activeThekedar.phone
                        )
                      }
                    />
                    <ShareBar
                      invoiceRef={invoiceCardRef}
                      job={selectedJob}
                      thekedarName={activeThekedar.name}
                      thekedarPhone={activeThekedar.phone}
                      onStatusMessage={(msg: string) =>
                        showToast({
                          titleUr: msg,
                          titleEn: "Notification",
                          type: "info",
                        })
                      }
                    />
                  </>
                ) : (
                  <div className="rounded-3xl bg-white border border-dashed border-slate-300 p-8 text-center flex flex-col items-center gap-2 text-slate-500">
                    <Receipt className="w-8 h-8 text-slate-300" />
                    <span className="text-sm font-bold text-slate-700">
                      No receipts yet
                    </span>
                    <span className="text-xs text-slate-400">
                      Create a bill via Voice or Manual entry above.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* VIEW 3: UDHAAR */}
        {activeTab === "udhar" && (
          <div className="px-4 pt-4">
            <UdharList
              jobs={jobs}
              thekedarName={activeThekedar.name}
              thekedarPhone={activeThekedar.phone}
              onSelectJob={handleSelectJobFromUdhar}
              onTogglePaid={(id) => {
                togglePaid(id);
                showToast({
                  titleUr: "ادائیگی کا اسٹیٹس تبدیل ہو گیا",
                  titleEn: "Payment status updated",
                  type: "success",
                });
              }}
              initialRemindJobId={targetRemindJobId}
            />
          </div>
        )}

        {/* VIEW 4: RATES & PHOTO (Clean Segmented Switcher) */}
        {activeTab === "tools" && (
          <div className="px-4 pt-4 flex flex-col gap-4">
            <div
              className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs"
              dir="ltr"
            >
              {(
                [
                  {
                    id: "rates",
                    label: "Rate Card",
                    ur: "ریٹ لسٹ",
                    icon: Tag,
                  },
                  {
                    id: "photo",
                    label: "Site Photo",
                    ur: "سیفٹی چیک",
                    icon: Camera,
                  },
                ] as const
              ).map((sub) => {
                const Icon = sub.icon;
                const isSelected = toolsSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setToolsSubTab(sub.id)}
                    className={`relative rounded-xl py-2 px-3 flex items-center justify-center gap-2 transition-colors ${
                      isSelected
                        ? "text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="tools-tab-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-xl bg-[#0B1F17] shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 w-4 h-4 shrink-0" />
                    <div className="relative z-10 flex flex-col items-start leading-none">
                      <span className="text-xs font-bold">{sub.label}</span>
                      <span
                        className={`text-[9px] mt-0.5 ${
                          isSelected ? "text-emerald-200" : "text-slate-400"
                        }`}
                      >
                        {sub.ur}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {toolsSubTab === "rates" ? <RateCardEditor /> : <PhotoChecklist />}
          </div>
        )}

        {/* VIEW 5: DEDICATED PROFILE TAB */}
        {activeTab === "profile" && (
          <div className="px-4 pt-4">
            <ProfileView
              key={`${activeThekedar.id}-${activeThekedar.name}-${activeThekedar.phone}-${activeThekedar.location}-${activeThekedar.primaryTrade}-${activeThekedar.pin ?? ""}`}
              profile={activeThekedar}
              jobs={jobs}
              onSave={updateThekedarProfile}
              onLogout={logoutThekedar}
            />
          </div>
        )}
      </main>

      {/* SWIPEABLE VOICE DRAWER */}
      <RecordButton
        key={`modal-assistant-${assistantSessionKey}`}
        trade={activeTrade}
        onParsed={handleParsed}
        onClearUdhar={handleClearUdharAssistant}
        onSendReminder={handleSendReminderAssistant}
        onNavigate={(tab) => {
          handleRecordNavigation(tab);
          setIsAssistantModalOpen(false);
        }}
        onShowToast={showToast}
        isModal={true}
        open={isAssistantModalOpen}
        onClose={() => setIsAssistantModalOpen(false)}
      />

      {/* MORPHING FULL-SCREEN ASK MUNSHI AI SHEET */}
      <AskMunshiSheet
        open={isAskOpen}
        onClose={() => setIsAskOpen(false)}
        ledger={jobs}
        thekedarName={activeThekedar.name}
      />

      {/* CLEAN FROSTED 5-TAB BOTTOM BAR */}
      <nav
        className="fixed bottom-3 left-3 right-3 z-40 max-w-[412px] mx-auto no-print"
        dir="ltr"
      >
        <div className="bg-white/90 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] rounded-[28px] border border-slate-200/80 px-1.5 py-1.5 flex items-center justify-between gap-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id !== "receipts") {
                    setEditingJob(null);
                  }
                  setActiveTab(tab.id);
                }}
                className={`relative flex-1 flex flex-col items-center justify-center py-1.5 rounded-2xl transition-colors ${
                  isActive
                    ? "text-[#0B1F17] font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-2xl bg-emerald-500/14 border border-emerald-500/25"
                  />
                )}
                <Icon
                  className={`relative z-10 w-4 h-4 ${
                    isActive ? "text-emerald-700" : "text-slate-400"
                  }`}
                />
                <span className="relative z-10 text-[10px] font-bold leading-tight mt-0.5">
                  {tab.en}
                </span>
                <span
                  className={`relative z-10 text-[9px] leading-none ${
                    isActive ? "text-emerald-800" : "text-slate-400"
                  }`}
                >
                  {tab.ur}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
