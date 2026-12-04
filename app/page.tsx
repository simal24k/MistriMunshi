"use client";

import { useState, useRef } from "react";
import type { JobCard, Trade } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";
import { RecordButton } from "@/components/RecordButton";
import { JobCardEditor } from "@/components/JobCardEditor";
import { InvoiceCard } from "@/components/InvoiceCard";
import { ShareBar } from "@/components/ShareBar";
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
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Plus,
  X,
  CreditCard,
} from "lucide-react";

type NavTab = "new-job" | "invoices" | "udhar" | "rates" | "photo";

interface ToastState {
  titleUr: string;
  titleEn: string;
  type: "success" | "info" | "warning";
}

export default function Home() {
  const { jobs, saveJob, togglePaid, isLoaded } = useStore();
  const [activeTab, setActiveTab] = useState<NavTab>("new-job");
  const [activeTrade, setActiveTrade] = useState<Trade>("electrician");

  // State for new job workflow
  const [editingJob, setEditingJob] = useState<JobCard | null>(null);
  const [jobParseSeq, setJobParseSeq] = useState(0);

  // State for selected job in invoices view
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // State for target job to remind in Udhar view
  const [targetRemindJobId, setTargetRemindJobId] = useState<string | null>(null);

  // Assistant modal state (triggered by center raised mic)
  const [isAssistantModalOpen, setIsAssistantModalOpen] = useState(false);
  const [assistantSessionKey, setAssistantSessionKey] = useState(0);

  // Toast notification state
  const [toast, setToast] = useState<ToastState | null>(null);

  // Ref for Invoice card snapshot
  const invoiceCardRef = useRef<HTMLDivElement>(null);

  // Default to first job if none selected
  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  // Calculate live totals strictly via totals()
  const unpaidJobs = jobs.filter((j) => {
    const { balance } = totals(j);
    return !j.paid && balance > 0;
  });
  const totalUdhar = unpaidJobs.reduce((acc, j) => acc + totals(j).balance, 0);

  const showToast = (toastData: ToastState) => {
    setToast(toastData);
    setTimeout(() => {
      setToast((current) => (current === toastData ? null : current));
    }, 4000);
  };

  const openAssistantModal = () => {
    setAssistantSessionKey((prev) => prev + 1);
    setIsAssistantModalOpen(true);
  };

  const handleParsed = (job: JobCard) => {
    setEditingJob(job);
    setJobParseSeq((prev) => prev + 1);
    setActiveTab("new-job");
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
    setActiveTab("invoices");
  };

  const handleSelectJobFromUdhar = (job: JobCard) => {
    if (job.id) {
      setSelectedJobId(job.id);
    }
    setActiveTab("invoices");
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

  if (!isLoaded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 gap-3 min-h-screen text-slate-800">
        <div className="w-10 h-10 border-4 border-teal-700 border-t-transparent rounded-full animate-spin" />
        <span className="font-bold text-sm">منشی لوڈ ہو رہا ہے...</span>
        <span className="text-xs text-slate-500">Loading Mistri Munshi</span>
      </div>
    );
  }

  // Helper for customer avatar initials
  const getInitials = (name?: string) => {
    if (!name) return "MM";
    const clean = name.replace(/[^a-zA-Z\s]/g, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    if (parts.length === 1 && parts[0].length >= 2) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-28 relative">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-3 left-4 right-4 z-50 max-w-md mx-auto transition-all transform animate-in fade-in slide-in-from-top duration-300">
          <div
            className={`p-3.5 rounded-2xl shadow-xl border flex items-center justify-between gap-3 ${
              toast.type === "success"
                ? "bg-emerald-800 text-white border-emerald-900"
                : toast.type === "warning"
                ? "bg-amber-700 text-white border-amber-800"
                : "bg-teal-900 text-white border-teal-950"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-full bg-white/20">
                {toast.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-white" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-white" />
                )}
              </span>
              <div className="flex flex-col text-right">
                <span className="text-xs font-bold leading-snug">{toast.titleUr}</span>
                <span className="text-[10px] text-white/80 leading-tight">{toast.titleEn}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-white/70 hover:text-white p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Sleek Minimal Header */}
      <header className="sticky top-0 z-30 bg-[#EEF5F0]/80 backdrop-blur-md px-4 py-2.5 flex items-center justify-between no-print border-b border-emerald-100/60">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-teal-800 text-white flex items-center justify-center font-bold text-sm shadow-xs">
            م
          </div>
          <div className="flex flex-col text-right">
            <h1 className="font-nastaliq text-2xl font-bold leading-[2.2] py-0.5 text-teal-950">
              مستری منشی
            </h1>
            <span className="text-[9px] text-teal-700 font-semibold tracking-wider leading-none">
              MISTRI MUNSHI KARACHI
            </span>
          </div>
        </div>

        {/* Active Trade Pill */}
        <div className="flex items-center gap-1.5 bg-white/90 border border-slate-200/80 px-2.5 py-1 rounded-full text-xs font-medium shadow-2xs">
          {activeTrade === "electrician" && <Zap className="w-3.5 h-3.5 text-amber-600" />}
          {activeTrade === "plumber" && <Wrench className="w-3.5 h-3.5 text-teal-700" />}
          {activeTrade === "ac" && <Snowflake className="w-3.5 h-3.5 text-sky-600" />}
          {activeTrade === "other" && <Hammer className="w-3.5 h-3.5 text-slate-600" />}
          <span className="font-bold text-slate-800">
            {activeTrade === "electrician"
              ? "الیکٹریشن"
              : activeTrade === "plumber"
              ? "پلمبر"
              : activeTrade === "ac"
              ? "اے سی"
              : "کاریگر"}
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-md mx-auto px-4 pt-3 flex flex-col gap-4">
        {/* VIEW 1: HOME & NEW JOB */}
        {activeTab === "new-job" && (
          <div className="flex flex-col gap-4">
            {!editingJob ? (
              <>
                {/* GREETING & STATUS ROW (Matching Reference Image 1) */}
                <div className="flex items-center justify-between px-1 text-slate-800">
                  <div className="flex flex-col text-right">
                    <span className="text-[11px] text-slate-400 font-medium leading-tight">
                      خوش آمدید Welcome back
                    </span>
                    <span className="text-sm font-bold text-slate-800 leading-tight">
                      استاد جی Ustad Ji
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full text-[11px] font-semibold border border-emerald-200/60 shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>آن لائن Active</span>
                  </div>
                </div>

                {/* FLOATING HERO LEDGER CARD (Obsidian/Emerald Depth matching Reference Images 1, 2 & 3) */}
                <div className="hero-emerald-card text-white rounded-3xl p-5 relative overflow-hidden flex flex-col justify-between min-h-[185px]">
                  {/* Subtle background glow circles */}
                  <div className="absolute -top-12 -left-12 w-44 h-44 rounded-full bg-teal-400/10 blur-2xl pointer-events-none" />
                  <div className="absolute -bottom-12 -right-12 w-44 h-44 rounded-full bg-emerald-500/15 blur-2xl pointer-events-none" />

                  {/* Card Header Row */}
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center backdrop-blur-xs">
                        <CreditCard className="w-3.5 h-3.5 text-emerald-200" />
                      </div>
                      <span className="text-xs font-medium text-emerald-100">
                        کھاتہ منشی Ledger
                      </span>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-emerald-100 border border-white/10">
                      Karachi PK
                    </span>
                  </div>

                  {/* Balance Display */}
                  <div className="relative z-10 my-2 flex flex-col text-right">
                    <span className="text-[11px] text-emerald-200 font-medium">
                      کل بقایا ادھار Total Udhaar Balance
                    </span>
                    <div className="text-3xl font-black tracking-tight tabular-nums mt-0.5 text-white flex items-baseline gap-1.5 justify-end">
                      <span className="text-sm font-bold text-emerald-300">Rs.</span>
                      <span>{totalUdhar.toLocaleString()}</span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-200/70 tracking-widest mt-1">
                      •••• 7860  کراچی ایڈیشن
                    </span>
                  </div>

                  {/* Card Footer Row */}
                  <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/15 text-xs text-emerald-100">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span>{unpaidJobs.length} بل غیر ادا شدہ</span>
                    </div>

                    {/* Pagination dots (matching Reference Image 1) */}
                    <div className="flex items-center gap-1 opacity-60">
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab("udhar")}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-white hover:text-emerald-200 transition-colors"
                    >
                      <span>کھاتہ دیکھیں View Khata</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* 4-CIRCLE QUICK ACTION ROW */}
                <div className="grid grid-cols-4 gap-2.5">
                  {[
                    {
                      id: "new-bill",
                      ur: "نیا بل",
                      en: "New Bill",
                      icon: Receipt,
                      action: openAssistantModal,
                    },
                    {
                      id: "udhar",
                      ur: "ادھار",
                      en: "Udhar",
                      icon: Wallet,
                      action: () => setActiveTab("udhar"),
                    },
                    {
                      id: "rates",
                      ur: "ریٹ لسٹ",
                      en: "Rates",
                      icon: Tag,
                      action: () => setActiveTab("rates"),
                    },
                    {
                      id: "photo",
                      ur: "سیفٹی چیک",
                      en: "Safety",
                      icon: Camera,
                      action: () => setActiveTab("photo"),
                    },
                  ].map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={act.action}
                        className="fintech-card rounded-2xl p-2.5 flex flex-col items-center justify-center gap-1.5 hover:border-teal-300 transition-all active:scale-95 group"
                      >
                        <div className="w-11 h-11 rounded-full bg-teal-50 group-hover:bg-teal-100/80 flex items-center justify-center text-teal-800 transition-colors">
                          <Icon className="w-5 h-5 text-teal-700" />
                        </div>
                        <span className="text-xs font-bold text-slate-800 leading-tight">
                          {act.ur}
                        </span>
                        <span className="text-[10px] text-slate-400 leading-none">
                          {act.en}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* CUSTOMER AVATAR QUICK-CHIPS ROW */}
                {unpaidJobs.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
                      <span>گاہک کھاتہ دار Recent Customers</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("udhar")}
                        className="text-teal-700 text-[11px] font-normal hover:underline"
                      >
                        سب دیکھیں
                      </button>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none">
                      {/* Dashed Add Customer Button matching Reference Image 2 */}
                      <button
                        type="button"
                        onClick={openAssistantModal}
                        className="border-2 border-dashed border-teal-600/40 hover:border-teal-600 bg-teal-50/40 hover:bg-teal-50 rounded-2xl p-2.5 min-w-[85px] flex flex-col items-center justify-center gap-1 shrink-0 transition-all active:scale-95 text-center group"
                      >
                        <div className="w-10 h-10 rounded-full border border-teal-600/40 group-hover:bg-teal-700 group-hover:text-white text-teal-700 flex items-center justify-center font-bold text-sm transition-colors">
                          <Plus className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-bold text-teal-800 leading-tight">نیا گاہک</span>
                        <span className="text-[9px] text-teal-600 font-medium leading-none">+ Add</span>
                      </button>

                      {unpaidJobs.slice(0, 5).map((job) => {
                        const { balance } = totals(job);
                        const initials = getInitials(job.customer_name);
                        return (
                          <button
                            key={job.id}
                            type="button"
                            onClick={() => handleSelectJobFromUdhar(job)}
                            className="fintech-card rounded-2xl p-2.5 min-w-[130px] flex flex-col items-center gap-1.5 shrink-0 hover:border-teal-300 transition-all active:scale-95 text-center"
                          >
                            <div className="w-10 h-10 rounded-full bg-emerald-100/80 text-teal-900 flex items-center justify-center font-bold text-xs tracking-wider border border-emerald-200">
                              {initials}
                            </div>
                            <span className="text-xs font-bold text-slate-800 truncate max-w-[110px]">
                              {job.customer_name?.split(/[\s/]+/)[0] || "Customer"}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-rose-600 tabular-nums">
                              Rs. {balance}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Trade Selector Tabs */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-700 leading-snug px-1">
                    کام کا شعبہ Select Trade
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: "electrician", icon: Zap, ur: "الیکٹریشن", en: "Electrician" },
                        { id: "plumber", icon: Wrench, ur: "پلمبر", en: "Plumber" },
                        { id: "ac", icon: Snowflake, ur: "اے سی", en: "AC Tech" },
                        { id: "other", icon: Hammer, ur: "دیگر", en: "Other" },
                      ] as const
                    ).map((t) => {
                      const Icon = t.icon;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActiveTrade(t.id)}
                          className={`py-2.5 px-2 rounded-2xl font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                            activeTrade === t.id
                              ? "bg-teal-800 text-white shadow-sm ring-1 ring-teal-900"
                              : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-xs font-bold leading-tight">{t.ur}</span>
                          <span className="text-[10px] opacity-75 font-normal leading-none">{t.en}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Inline Munshi AI Assistant Card */}
                <RecordButton
                  trade={activeTrade}
                  onParsed={handleParsed}
                  onClearUdhar={handleClearUdharAssistant}
                  onSendReminder={handleSendReminderAssistant}
                  onNavigate={setActiveTab}
                  onShowToast={showToast}
                />
              </>
            ) : (
              /* Editable Job Card parsed view */
              <JobCardEditor
                key={`job-editor-${jobParseSeq}`}
                job={editingJob}
                onSave={handleSaveJob}
                onCancel={() => setEditingJob(null)}
              />
            )}
          </div>
        )}

        {/* VIEW 2: INVOICES / RECEIPTS */}
        {activeTab === "invoices" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex flex-col text-right">
                <h2 className="text-base font-bold text-slate-800">رسید و بل Receipt</h2>
                <span className="text-xs text-slate-500">Customer Invoices & Sharing</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingJob(null);
                  setActiveTab("new-job");
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-teal-50 text-teal-800 text-xs font-bold border border-teal-200 hover:bg-teal-100"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>نیا بل New</span>
              </button>
            </div>

            {/* Invoice Selector */}
            {jobs.length > 1 && (
              <div className="w-full">
                <select
                  value={selectedJobId || (jobs[0] ? jobs[0].id : "")}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full px-3 py-2 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      #{j.id} - {j.customer_name} ({j.trade}) - {j.paid ? "ادا شدہ Paid" : "ادھار Unpaid"}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedJob ? (
              <>
                <AudioPlayer job={selectedJob} />
                <InvoiceCard ref={invoiceCardRef} job={selectedJob} />
                <ShareBar
                  invoiceRef={invoiceCardRef}
                  job={selectedJob}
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
              <div className="fintech-card rounded-3xl p-8 text-center text-slate-500 text-sm">
                کوئی بل موجود نہیں ہے۔
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: UDHAR (OUTSTANDING DEBTS) */}
        {activeTab === "udhar" && (
          <UdharList
            jobs={jobs}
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
        )}

        {/* VIEW 4: RATE CARD CATALOG */}
        {activeTab === "rates" && <RateCardEditor />}

        {/* VIEW 5: PHOTO SAFETY CHECKLIST */}
        {activeTab === "photo" && <PhotoChecklist />}
      </main>

      {/* MODAL DRAWER MUNSHI AI ASSISTANT (Triggered by raised center mic) */}
      {isAssistantModalOpen && (
        <RecordButton
          key={`modal-assistant-${assistantSessionKey}`}
          trade={activeTrade}
          onParsed={handleParsed}
          onClearUdhar={handleClearUdharAssistant}
          onSendReminder={handleSendReminderAssistant}
          onNavigate={(tab) => {
            setActiveTab(tab);
            setIsAssistantModalOpen(false);
          }}
          onShowToast={showToast}
          isModal={true}
          onClose={() => setIsAssistantModalOpen(false)}
        />
      )}

      {/* FLOATING WHITE PILL BOTTOM NAVIGATION WITH RAISED CENTER MIC */}
      <nav className="fixed bottom-3 left-4 right-4 z-40 max-w-[390px] mx-auto no-print">
        <div className="glass-pill-nav rounded-3xl border border-slate-200/90 px-2 py-1.5 flex items-center justify-between relative shadow-xl">
          {/* Tab 1: Home / New Job */}
          <button
            type="button"
            onClick={() => {
              setEditingJob(null);
              setActiveTab("new-job");
            }}
            className={`flex-1 flex flex-col items-center justify-center py-1 rounded-2xl transition-all ${
              activeTab === "new-job"
                ? "text-teal-800 font-bold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Zap className={`w-5 h-5 ${activeTab === "new-job" ? "text-teal-800" : "text-slate-400"}`} />
            <span className="text-[11px] font-bold leading-tight mt-0.5">ہوم</span>
            <span className="text-[9px] text-slate-400 leading-none">Home</span>
          </button>

          {/* Tab 2: Invoices */}
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={`flex-1 flex flex-col items-center justify-center py-1 rounded-2xl transition-all ${
              activeTab === "invoices"
                ? "text-teal-800 font-bold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Receipt className={`w-5 h-5 ${activeTab === "invoices" ? "text-teal-800" : "text-slate-400"}`} />
            <span className="text-[11px] font-bold leading-tight mt-0.5">رسیدیں</span>
            <span className="text-[9px] text-slate-400 leading-none">Invoices</span>
          </button>

          {/* CENTER: RAISED CIRCULAR EMERALD AI MIC BUTTON */}
          <div className="flex-1 flex items-center justify-center -mt-7">
            <button
              type="button"
              onClick={openAssistantModal}
              className="w-14 h-14 rounded-full bg-teal-800 text-white flex flex-col items-center justify-center shadow-lg hover:bg-teal-900 transition-transform active:scale-95 ring-4 ring-white"
            >
              <Mic className="w-6 h-6 text-white" />
              <span className="text-[9px] font-bold leading-none mt-0.5">بولیں</span>
            </button>
          </div>

          {/* Tab 3: Udhar */}
          <button
            type="button"
            onClick={() => setActiveTab("udhar")}
            className={`flex-1 flex flex-col items-center justify-center py-1 rounded-2xl transition-all ${
              activeTab === "udhar"
                ? "text-teal-800 font-bold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Wallet className={`w-5 h-5 ${activeTab === "udhar" ? "text-teal-800" : "text-slate-400"}`} />
            <span className="text-[11px] font-bold leading-tight mt-0.5">ادھار</span>
            <span className="text-[9px] text-slate-400 leading-none">Udhar</span>
          </button>

          {/* Tab 4: Rates */}
          <button
            type="button"
            onClick={() => setActiveTab("rates")}
            className={`flex-1 flex flex-col items-center justify-center py-1 rounded-2xl transition-all ${
              activeTab === "rates"
                ? "text-teal-800 font-bold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Tag className={`w-5 h-5 ${activeTab === "rates" ? "text-teal-800" : "text-slate-400"}`} />
            <span className="text-[11px] font-bold leading-tight mt-0.5">ریٹس</span>
            <span className="text-[9px] text-slate-400 leading-none">Rates</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
