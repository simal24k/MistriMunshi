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

  // State for selected job in invoices view
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // State for target job to remind in Udhar view
  const [targetRemindJobId, setTargetRemindJobId] = useState<string | null>(null);

  // Toast notification state
  const [toast, setToast] = useState<ToastState | null>(null);

  // Ref for Invoice card snapshot
  const invoiceCardRef = useRef<HTMLDivElement>(null);

  // Default to first job if none selected
  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  const showToast = (toastData: ToastState) => {
    setToast(toastData);
    setTimeout(() => {
      setToast((current) => (current === toastData ? null : current));
    }, 4000);
  };

  const handleParsed = (job: JobCard) => {
    setEditingJob(job);
  };

  const handleSaveJob = (saved: JobCard) => {
    const committed = saveJob(saved);
    setEditingJob(null);
    if (committed.id) {
      setSelectedJobId(committed.id);
    }
    showToast({
      titleUr: "بل کامیابی سے محفوظ ہو گیا!",
      titleEn: "Invoice generated and saved to ledger",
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

    // Look for unpaid jobs where the customer name is mentioned in the query
    const unpaidJobs = jobs.filter((j) => {
      const { balance } = totals(j);
      return !j.paid && balance > 0;
    });

    let matched = unpaidJobs.find((j) => {
      if (!j.customer_name) return false;
      const nameParts = j.customer_name.toLowerCase().split(/[\s/]+/);
      return nameParts.some((part) => part.length >= 3 && queryLower.includes(part));
    });

    // If no direct name match, pick the first unpaid job as a fallback demonstration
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

    const unpaidJobs = jobs.filter((j) => {
      const { balance } = totals(j);
      return !j.paid && balance > 0;
    });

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
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3 min-h-screen bg-[#F8FAFC]">
        <div className="w-10 h-10 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
        <div className="text-lg font-bold text-teal-900 leading-relaxed">
          مستری منشی لوڈ ہو رہا ہے...
        </div>
        <div className="text-xs text-slate-500 leading-tight">Loading Karachi Tech Ledger...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-24 relative bg-[#F8FAFC]">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-3 left-4 right-4 z-50 max-w-md mx-auto transition-all transform animate-in fade-in slide-in-from-top duration-300">
          <div
            className={`p-3.5 rounded-2xl shadow-lg border flex items-center justify-between gap-3 ${
              toast.type === "success"
                ? "bg-emerald-700 text-white border-emerald-800"
                : toast.type === "warning"
                ? "bg-amber-600 text-white border-amber-700"
                : "bg-teal-800 text-white border-teal-900"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="text-lg">
                {toast.type === "success" ? "✓" : toast.type === "warning" ? "⚠️" : "💡"}
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-bold leading-snug">{toast.titleUr}</span>
                <span className="text-[10px] text-white/80 leading-tight">{toast.titleEn}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-white/70 hover:text-white text-sm font-bold p-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Top Application Header: Clean Compact White/Emerald Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 py-2 flex items-center justify-between no-print shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-700 flex items-center justify-center text-white font-black text-lg shadow-xs">
            م
          </div>
          <div className="flex flex-col">
            {/* Main brand title: Noto_Nastaliq_Urdu with leading-[2.2] */}
            <h1 className="font-nastaliq text-2xl font-bold leading-[2.2] py-0.5 text-teal-800">
              مستری منشی
            </h1>
            <div className="text-[9px] text-teal-600 font-semibold tracking-wider leading-none">
              MISTRI MUNSHI • KARACHI
            </div>
          </div>
        </div>

        {/* Quick Trade Badge */}
        <div className="flex items-center gap-1.5 bg-teal-50 border border-teal-200/80 px-2.5 py-1 rounded-full text-xs font-semibold">
          <span className="text-sm">
            {activeTrade === "electrician"
              ? "⚡"
              : activeTrade === "plumber"
              ? "🔧"
              : activeTrade === "ac"
              ? "❄️"
              : "🔨"}
          </span>
          <span className="text-teal-800 leading-snug">
            {activeTrade === "electrician"
              ? "برقی"
              : activeTrade === "plumber"
              ? "پلمبر"
              : activeTrade === "ac"
              ? "اے سی"
              : "کاریگر"}
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-md mx-auto">
        {/* VIEW 1: NEW JOB (ASSISTANT VOICE/COMMAND + EDITOR) */}
        {activeTab === "new-job" && (
          <div className="p-4 flex flex-col gap-4">
            {!editingJob ? (
              <>
                {/* Trade Selector Tabs */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-slate-700 leading-snug">
                    آپ کا شعبہ / Select Your Trade:
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: "electrician", icon: "⚡", ur: "الیکٹریشن", en: "Electrician" },
                        { id: "plumber", icon: "🔧", ur: "پلمبر", en: "Plumber" },
                        { id: "ac", icon: "❄️", ur: "اے سی", en: "AC Tech" },
                        { id: "other", icon: "🔨", ur: "دیگر", en: "Other" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTrade(t.id)}
                        className={`py-3 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1 transition-all min-h-[52px] ${
                          activeTrade === t.id
                            ? "bg-teal-700 text-white shadow-sm ring-1 ring-teal-800"
                            : "bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-50"
                        }`}
                      >
                        <span className="text-lg">{t.icon}</span>
                        <span className="text-xs font-bold leading-relaxed">{t.ur}</span>
                        <span className="text-[10px] opacity-75 font-normal leading-tight">{t.en}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Munshi AI Assistant (Record / Voice / Command Hub) */}
                <RecordButton
                  trade={activeTrade}
                  onParsed={handleParsed}
                  onClearUdhar={handleClearUdharAssistant}
                  onSendReminder={handleSendReminderAssistant}
                  onNavigate={setActiveTab}
                  onShowToast={showToast}
                />

                {/* Quick Helper Banner */}
                <div className="p-3 bg-teal-50/80 border border-teal-200/80 rounded-xl text-xs text-teal-900 flex items-start gap-2.5 leading-relaxed">
                  <span className="text-base mt-0.5">💡</span>
                  <div>
                    <span className="font-bold">منشی اسسٹنٹ رہنمائی: </span>
                    مائیک کا بٹن دبا کر نیا بل بنائیں، ادھار کلیئر کریں یا واٹس ایپ یاد دہانی بھیجیں۔
                    نیچے دیے گئے ٹیسٹ چپس سے 1 کلک میں ٹیسٹ کریں۔
                  </div>
                </div>
              </>
            ) : (
              <JobCardEditor
                initialJob={editingJob}
                onSave={handleSaveJob}
                onCancel={() => setEditingJob(null)}
              />
            )}
          </div>
        )}

        {/* VIEW 2: INVOICES (INVOICECARD + SHAREBAR + AUDIOPLAYER) */}
        {activeTab === "invoices" && (
          <div className="p-4 flex flex-col gap-4">
            {/* Job Selector Dropdown / Scroll list if multiple */}
            {jobs.length > 0 && (
              <div className="flex flex-col gap-1.5 no-print">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 leading-snug">
                    رسید منتخب کریں / Select Invoice:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJob(null);
                      setActiveTab("new-job");
                    }}
                    className="text-xs font-bold text-teal-700 hover:text-teal-800 underline py-1"
                  >
                    + نیا بل بنائیں (New)
                  </button>
                </div>
                <select
                  value={selectedJob?.id || ""}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-teal-600"
                >
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      #{j.id} - {j.customer_name || "گاہک"} ({j.trade}) - {j.paid ? "ادا شدہ" : "ادھار"}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedJob ? (
              <div className="flex flex-col gap-4">
                {/* Voice Audio Reader */}
                <AudioPlayer job={selectedJob} />

                {/* Customer Receipt Card */}
                <InvoiceCard ref={invoiceCardRef} job={selectedJob} />

                {/* Share, Download PNG, Print Bar */}
                <ShareBar cardRef={invoiceCardRef} job={selectedJob} />

                {/* Edit Button for this job */}
                <div className="no-print pt-1 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJob(selectedJob);
                      setActiveTab("new-job");
                    }}
                    className="flex-1 py-3 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[48px] shadow-xs transition-colors"
                  >
                    <span className="text-xs leading-relaxed font-bold">اس بل میں ترمیم کریں</span>
                    <span className="text-[10px] text-slate-500 leading-tight font-normal">Edit This Job</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-300 flex flex-col items-center gap-3 shadow-xs">
                <span className="text-4xl">📄</span>
                <div className="text-lg font-bold text-slate-800 leading-relaxed">
                  کوئی رسید موجود نہیں ہے
                </div>
                <div className="text-xs text-slate-500 leading-relaxed">
                  نیا کام درج کرنے کیلئے &quot;نیا کام&quot; ٹیب کا انتخاب کریں۔
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("new-job")}
                  className="mt-2 py-3 px-5 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-xs min-h-[48px] flex items-center justify-center leading-snug shadow-sm transition-colors"
                >
                  + نیا بل بنائیں (New Job)
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: UDHAR TRACKER */}
        {activeTab === "udhar" && (
          <UdharList
            onSelectJob={handleSelectJobFromUdhar}
            initialRemindJobId={targetRemindJobId}
          />
        )}

        {/* VIEW 4: RATE CARD EDITOR */}
        {activeTab === "rates" && <RateCardEditor />}

        {/* VIEW 5: PHOTO SAFETY CHECKLIST */}
        {activeTab === "photo" && <PhotoChecklist />}
      </main>

      {/* FLOATING GLASSMORPHIC BOTTOM NAVIGATION BAR */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-lg no-print py-2">
        <div className="w-full max-w-md mx-auto grid grid-cols-5 px-1.5 gap-1">
          {/* Tab 1: New Job */}
          <button
            type="button"
            onClick={() => {
              setEditingJob(null);
              setActiveTab("new-job");
            }}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "new-job"
                ? "bg-teal-700 text-white font-bold shadow-xs ring-1 ring-teal-800"
                : "text-slate-600 hover:text-teal-700 hover:bg-slate-50"
            }`}
          >
            <span className="text-base leading-none">🎙️</span>
            <span className="text-sm leading-snug font-bold">نیا کام</span>
            <span className="mt-0.5 text-[10px] leading-none font-normal opacity-85">New Job</span>
          </button>

          {/* Tab 2: Invoices */}
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "invoices"
                ? "bg-teal-700 text-white font-bold shadow-xs ring-1 ring-teal-800"
                : "text-slate-600 hover:text-teal-700 hover:bg-slate-50"
            }`}
          >
            <span className="text-base leading-none">📋</span>
            <span className="text-sm leading-snug font-bold">رسیدیں</span>
            <span className="mt-0.5 text-[10px] leading-none font-normal opacity-85">Invoices</span>
          </button>

          {/* Tab 3: Udhar */}
          <button
            type="button"
            onClick={() => setActiveTab("udhar")}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "udhar"
                ? "bg-teal-700 text-white font-bold shadow-xs ring-1 ring-teal-800"
                : "text-slate-600 hover:text-teal-700 hover:bg-slate-50"
            }`}
          >
            <span className="text-base leading-none">💰</span>
            <span className="text-sm leading-snug font-bold">ادھار</span>
            <span className="mt-0.5 text-[10px] leading-none font-normal opacity-85">Udhar</span>
          </button>

          {/* Tab 4: Rates */}
          <button
            type="button"
            onClick={() => setActiveTab("rates")}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "rates"
                ? "bg-teal-700 text-white font-bold shadow-xs ring-1 ring-teal-800"
                : "text-slate-600 hover:text-teal-700 hover:bg-slate-50"
            }`}
          >
            <span className="text-base leading-none">🏷️</span>
            <span className="text-sm leading-snug font-bold">ریٹ کارڈ</span>
            <span className="mt-0.5 text-[10px] leading-none font-normal opacity-85">Rates</span>
          </button>

          {/* Tab 5: Photo */}
          <button
            type="button"
            onClick={() => setActiveTab("photo")}
            className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "photo"
                ? "bg-teal-700 text-white font-bold shadow-xs ring-1 ring-teal-800"
                : "text-slate-600 hover:text-teal-700 hover:bg-slate-50"
            }`}
          >
            <span className="text-base leading-none">📸</span>
            <span className="text-sm leading-snug font-bold">فوٹو چیک</span>
            <span className="mt-0.5 text-[10px] leading-none font-normal opacity-85">Photo</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
