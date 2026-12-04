"use client";

import { useState, useRef } from "react";
import type { JobCard, Trade } from "@/lib/types";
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

export default function Home() {
  const { jobs, saveJob, isLoaded } = useStore();
  const [activeTab, setActiveTab] = useState<NavTab>("new-job");
  const [activeTrade, setActiveTrade] = useState<Trade>("electrician");

  // State for new job workflow
  const [editingJob, setEditingJob] = useState<JobCard | null>(null);

  // State for selected job in invoices view
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  // Ref for Invoice card snapshot
  const invoiceCardRef = useRef<HTMLDivElement>(null);

  // Default to first job if none selected
  const selectedJob = jobs.find((j) => j.id === selectedJobId) || jobs[0] || null;

  const handleParsed = (job: JobCard) => {
    setEditingJob(job);
  };

  const handleSaveJob = (saved: JobCard) => {
    const committed = saveJob(saved);
    setEditingJob(null);
    if (committed.id) {
      setSelectedJobId(committed.id);
    }
    setActiveTab("invoices");
  };

  const handleSelectJobFromUdhar = (job: JobCard) => {
    if (job.id) {
      setSelectedJobId(job.id);
    }
    setActiveTab("invoices");
  };

  if (!isLoaded) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 gap-3 min-h-screen">
        <div className="w-10 h-10 border-4 border-[#F5A524] border-t-transparent rounded-full animate-spin" />
        <div className="text-lg font-bold text-[#1F2933] leading-relaxed">
          مستری منشی لوڈ ہو رہا ہے...
        </div>
        <div className="text-xs text-[#1F2933]/60 leading-tight">Loading Karachi Tech Ledger...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen pb-24 relative bg-[#FFF8EC]">
      {/* Top Application Header */}
      <header className="sticky top-0 z-30 bg-[#1F2933] text-white px-4 py-2.5 shadow-md flex items-center justify-between no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#F5A524] flex items-center justify-center text-[#1F2933] font-black text-xl shadow">
            م
          </div>
          <div className="flex flex-col">
            {/* Main brand title: Noto_Nastaliq_Urdu with leading-[2.3] py-1 */}
            <h1 className="font-nastaliq text-2xl font-bold leading-[2.3] py-1 text-[#F5A524]">
              مستری منشی
            </h1>
            <div className="text-[10px] text-white/70 font-semibold tracking-wider leading-tight">
              MISTRI MUNSHI • KARACHI
            </div>
          </div>
        </div>

        {/* Quick Trade Badge */}
        <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-full text-xs font-semibold">
          <span className="text-sm">
            {activeTrade === "electrician"
              ? "⚡"
              : activeTrade === "plumber"
              ? "🔧"
              : activeTrade === "ac"
              ? "❄️"
              : "🔨"}
          </span>
          <span className="text-white/90 leading-snug">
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
        {/* VIEW 1: NEW JOB (RECORD + EDITOR) */}
        {activeTab === "new-job" && (
          <div className="p-4 flex flex-col gap-4">
            {!editingJob ? (
              <>
                {/* Trade Selector Tabs */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#1F2933] leading-snug">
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
                        className={`py-3 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 transition-all min-h-[52px] ${
                          activeTrade === t.id
                            ? "bg-[#1F2933] text-white shadow-md ring-2 ring-[#F5A524]"
                            : "bg-white text-[#1F2933] border border-[#1F2933]/15 hover:bg-[#FFF8EC]"
                        }`}
                      >
                        <span className="text-lg">{t.icon}</span>
                        <span className="text-xs font-bold leading-relaxed">{t.ur}</span>
                        <span className="text-[10px] opacity-75 font-normal leading-tight">{t.en}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Record Button Component */}
                <RecordButton trade={activeTrade} onParsed={handleParsed} />

                {/* Quick Helper Banner */}
                <div className="p-3.5 bg-amber-500/10 border border-[#F5A524]/30 rounded-xl text-xs text-[#1F2933] flex items-start gap-2.5 leading-relaxed">
                  <span className="text-base mt-0.5">💡</span>
                  <div>
                    <span className="font-bold">رہنمائی: </span>
                    مائیک کا بٹن دبا کر بولیں، جیسے: &quot;فین انسٹال کیا 800 روپے اور 2 سوئچ لگائے&quot;۔
                    کمپیوٹر خودکار بل تیار کرے گا۔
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
                  <label className="text-xs font-bold text-[#1F2933] leading-snug">
                    رسید منتخب کریں / Select Invoice:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJob(null);
                      setActiveTab("new-job");
                    }}
                    className="text-xs font-bold text-[#1F2933] hover:text-[#F5A524] underline py-1"
                  >
                    + نیا بل بنائیں (New)
                  </button>
                </div>
                <select
                  value={selectedJob?.id || ""}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="w-full p-2.5 bg-white border-2 border-[#1F2933]/20 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-[#F5A524]"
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
                <div className="no-print pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJob(selectedJob);
                      setActiveTab("new-job");
                    }}
                    className="flex-1 py-3 px-4 bg-white border border-[#1F2933]/30 hover:bg-gray-50 text-[#1F2933] rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 min-h-[48px]"
                  >
                    <span className="text-xs leading-relaxed font-bold">اس بل میں ترمیم کریں</span>
                    <span className="text-[10px] text-[#1F2933]/70 leading-tight font-normal">Edit This Job</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-white rounded-2xl border-2 border-dashed border-gray-300 flex flex-col items-center gap-3">
                <span className="text-4xl">📄</span>
                <div className="text-lg font-bold text-[#1F2933] leading-relaxed">
                  کوئی رسید موجود نہیں ہے
                </div>
                <div className="text-xs text-[#1F2933]/60 leading-relaxed">
                  نیا کام درج کرنے کیلئے &quot;نیا کام&quot; ٹیب کا انتخاب کریں۔
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("new-job")}
                  className="mt-2 py-3 px-5 bg-[#F5A524] text-[#1F2933] font-bold rounded-xl text-xs min-h-[48px] flex items-center justify-center leading-snug"
                >
                  + نیا بل بنائیں (New Job)
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: UDHAR TRACKER */}
        {activeTab === "udhar" && (
          <UdharList onSelectJob={handleSelectJobFromUdhar} />
        )}

        {/* VIEW 4: RATE CARD EDITOR */}
        {activeTab === "rates" && <RateCardEditor />}

        {/* VIEW 5: PHOTO SAFETY CHECKLIST */}
        {activeTab === "photo" && <PhotoChecklist />}
      </main>

      {/* BOTTOM NAVIGATION BAR: py-2.5, Noto_Naskh_Arabic at text-sm leading-snug, mt-1 text-[11px] leading-none, >=48px tap targets */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#1F2933] text-white border-t-2 border-[#F5A524]/30 shadow-2xl no-print py-2.5">
        <div className="w-full max-w-md mx-auto grid grid-cols-5 px-1.5">
          {/* Tab 1: New Job */}
          <button
            type="button"
            onClick={() => {
              setEditingJob(null);
              setActiveTab("new-job");
            }}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "new-job"
                ? "bg-[#F5A524] text-[#1F2933] font-bold shadow-md"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="text-base leading-none">🎙️</span>
            <span className="text-sm leading-snug font-bold">نیا کام</span>
            <span className="mt-1 text-[11px] leading-none font-normal opacity-85">New Job</span>
          </button>

          {/* Tab 2: Invoices */}
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "invoices"
                ? "bg-[#F5A524] text-[#1F2933] font-bold shadow-md"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="text-base leading-none">📋</span>
            <span className="text-sm leading-snug font-bold">رسیدیں</span>
            <span className="mt-1 text-[11px] leading-none font-normal opacity-85">Invoices</span>
          </button>

          {/* Tab 3: Udhar */}
          <button
            type="button"
            onClick={() => setActiveTab("udhar")}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "udhar"
                ? "bg-[#F5A524] text-[#1F2933] font-bold shadow-md"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="text-base leading-none">💰</span>
            <span className="text-sm leading-snug font-bold">ادھار</span>
            <span className="mt-1 text-[11px] leading-none font-normal opacity-85">Udhar</span>
          </button>

          {/* Tab 4: Rates */}
          <button
            type="button"
            onClick={() => setActiveTab("rates")}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "rates"
                ? "bg-[#F5A524] text-[#1F2933] font-bold shadow-md"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="text-base leading-none">🏷️</span>
            <span className="text-sm leading-snug font-bold">ریٹ کارڈ</span>
            <span className="mt-1 text-[11px] leading-none font-normal opacity-85">Rates</span>
          </button>

          {/* Tab 5: Photo */}
          <button
            type="button"
            onClick={() => setActiveTab("photo")}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-xl transition-all min-h-[48px] ${
              activeTab === "photo"
                ? "bg-[#F5A524] text-[#1F2933] font-bold shadow-md"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <span className="text-base leading-none">📸</span>
            <span className="text-sm leading-snug font-bold">فوٹو چیک</span>
            <span className="mt-1 text-[11px] leading-none font-normal opacity-85">Photo</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
