"use client";

import { useState, useEffect, useCallback } from "react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";
import {
  Send,
  CheckCircle2,
  MapPin,
  Receipt,
  X,
  Sparkles,
} from "lucide-react";

interface UdharListProps {
  jobs?: JobCard[];
  onSelectJob?: (job: JobCard) => void;
  onTogglePaid?: (id: string) => void;
  initialRemindJobId?: string | null;
  thekedarName?: string;
  thekedarPhone?: string;
}

export function UdharList({
  jobs: propsJobs,
  onSelectJob,
  onTogglePaid,
  initialRemindJobId,
  thekedarName: propsThekedarName,
  thekedarPhone: propsThekedarPhone,
}: UdharListProps) {
  const store = useStore();
  const jobs = propsJobs || store.jobs;
  const togglePaid = onTogglePaid || store.togglePaid;
  const thekedarName = propsThekedarName ?? store.activeThekedar?.name;
  const thekedarPhone = propsThekedarPhone ?? store.activeThekedar?.phone;

  const [remindModalJob, setRemindModalJob] = useState<JobCard | null>(null);
  const [remindMessage, setRemindMessage] = useState<string>("");
  const [isSendingRemind, setIsSendingRemind] = useState<boolean>(false);

  // Filter jobs that are not fully paid or have positive balance
  const unpaidJobs = jobs.filter((j) => {
    const { balance } = totals(j);
    return !j.paid && balance > 0;
  });

  const totalOutstanding = unpaidJobs.reduce((sum, j) => {
    return sum + totals(j).balance;
  }, 0);

  const handleOpenRemindModal = useCallback(async (job: JobCard) => {
    const { balance } = totals(job);
    const customer = job.customer_name || "محترم گاہک";

    const signature = thekedarName
      ? `\n— ${thekedarName}${thekedarPhone ? ` (${thekedarPhone})` : ""}`
      : "\nمستری منشی سروسز، کراچی";

    const defaultMsg =
      `السلام علیکم ${customer} صاحب، امید ہے آپ خیریت سے ہوں گے۔\n` +
      `مستری منشی کے ذریعے سروس کے بقیہ واجبات درج ذیل ہیں:\n` +
      `• کل بقایا رقم: Rs. ${balance}\n` +
      `براہ کرم سہولت کے مطابق ادائیگی کر دیجیے۔ شکریہ!` +
      signature;

    setRemindModalJob(job);
    setRemindMessage(defaultMsg);
    setIsSendingRemind(true);

    const daysDiff = job.created
      ? Math.max(1, Math.floor((Date.now() - new Date(job.created).getTime()) / (1000 * 60 * 60 * 24)))
      : 3;

    try {
      const res = await fetch("/api/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customer,
          amount: balance,
          days: daysDiff,
          script: "urdu",
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const generated = data.text || data.message;
        if (generated) {
          setRemindMessage(
            thekedarName ? `${generated.trim()}${signature}` : generated
          );
        }
      }
    } catch (err) {
      console.warn("POST /api/remind not available, using default Urdu reminder:", err);
    } finally {
      setIsSendingRemind(false);
    }
  }, [thekedarName, thekedarPhone]);

  useEffect(() => {
    if (initialRemindJobId) {
      const target = jobs.find((j) => j.id === initialRemindJobId);
      if (target) {
        const timer = setTimeout(() => {
          handleOpenRemindModal(target);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, [initialRemindJobId, jobs, handleOpenRemindModal]);

  const handleSendWhatsApp = () => {
    if (!remindModalJob) return;
    let phone = remindModalJob.customer_phone
      ? remindModalJob.customer_phone.replace(/\D/g, "")
      : "";
    if (phone.startsWith("0")) {
      phone = "92" + phone.slice(1);
    }
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(remindMessage)}`
      : `https://wa.me/?text=${encodeURIComponent(remindMessage)}`;

    window.open(url, "_blank");
    setRemindModalJob(null);
  };

  const getInitials = (name?: string) => {
    if (!name) return "MM";
    const clean = name.replace(/[^a-zA-Z\s]/g, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Header & Outstanding Banner in Obsidian/Emerald Glow */}
      <div className="hero-emerald-card text-white p-5 rounded-3xl shadow-lg flex justify-between items-center relative overflow-hidden">
        <div className="flex flex-col text-right relative z-10">
          <span className="text-xs font-bold text-emerald-200">
            ادھار کھاتہ اور وصولیاں
          </span>
          <span className="text-[10px] text-emerald-300/80">
            Udhar and Outstanding Balances
          </span>
          <span className="text-[11px] text-emerald-100 mt-1 font-medium">
            غیر ادا شدہ بل: {unpaidJobs.length} عدد
          </span>
        </div>

        <div className="text-left relative z-10" dir="ltr">
          <span className="text-[10px] text-emerald-200 uppercase block font-semibold">
            Total Outstanding
          </span>
          <span className="text-2xl font-black text-white px-3 py-1 rounded-xl inline-block bg-white/10 backdrop-blur-xs font-mono tabular-nums border border-white/10 mt-0.5">
            Rs. {totalOutstanding}
          </span>
        </div>
      </div>

      {/* Unpaid List */}
      {unpaidJobs.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-emerald-300 flex flex-col items-center gap-2 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="text-base font-bold text-emerald-800 leading-relaxed">
            کوئی ادھار باقی نہیں ہے
          </div>
          <div className="text-xs text-slate-500 leading-tight">
            تمام گاہکوں نے بل ادا کر دیا ہے All accounts are cleared
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {unpaidJobs.map((job) => {
            const { balance } = totals(job);
            const initials = getInitials(job.customer_name);
            return (
              <div
                key={job.id}
                className="fintech-card rounded-3xl p-4 flex flex-col gap-3 hover:border-teal-300 transition-all overflow-hidden"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-full bg-teal-50 text-teal-900 flex items-center justify-center font-bold text-xs tracking-wider border border-teal-200 shrink-0">
                      {initials}
                    </div>
                    <div className="flex flex-col text-right">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-base text-slate-900 leading-snug">
                          {job.customer_name || "گاہک Customer"}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/80 font-medium">
                          {job.trade}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5" dir="ltr">
                        {job.customer_phone || "فون درج نہیں No Phone"}
                      </div>
                      {job.area && (
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 justify-end">
                          <span>{job.area}</span>
                          <MapPin className="w-3 h-3 text-slate-400" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-left" dir="ltr">
                    <span className="text-[10px] text-slate-400 uppercase block font-semibold">
                      بقایا ادھار
                    </span>
                    <span className="text-base font-bold font-mono text-rose-600 tabular-nums">
                      Rs. {balance}
                    </span>
                  </div>
                </div>

                {/* Job Items Summary */}
                <div className="bg-slate-50 p-2.5 rounded-2xl text-xs text-slate-700 flex flex-col gap-1 border border-slate-100">
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-500 text-[11px]">کام کی تفصیل:</span>
                    <span className="text-slate-800 truncate max-w-[220px]">
                      {job.items.map((i) => i.desc).join(", ")}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleOpenRemindModal(job)}
                    className="py-2.5 px-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>یاد دہانی بھیجیں Remind</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePaid(job.id!)}
                    className="py-2.5 px-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                    <span>ادا ہو گیا Mark Paid</span>
                  </button>
                </div>

                {onSelectJob && (
                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="w-full py-2 rounded-2xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-colors flex items-center justify-center gap-1 border border-teal-200"
                  >
                    <Receipt className="w-3.5 h-3.5 text-teal-700" />
                    <span>رسید دیکھیں View Receipt</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* WhatsApp Reminder Modal */}
      {remindModalJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl border border-slate-100 flex flex-col gap-4 animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center">
                  <Send className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-right">
                  <h3 className="font-bold text-sm text-slate-900 leading-tight">
                    واٹس ایپ یاد دہانی
                  </h3>
                  <span className="text-[10px] text-slate-500">
                    WhatsApp Reminder Message
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRemindModalJob(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-600 flex flex-col gap-1 text-right">
              <div>
                <span className="font-bold text-slate-800">گاہک: </span>
                <span>{remindModalJob.customer_name}</span>
              </div>
              <div>
                <span className="font-bold text-slate-800">فون: </span>
                <span className="font-mono" dir="ltr">
                  {remindModalJob.customer_phone || "درج نہیں"}
                </span>
              </div>
              <div>
                <span className="font-bold text-slate-800">بقایا رقم: </span>
                <span className="font-mono font-bold text-rose-600 tabular-nums">
                  Rs. {totals(remindModalJob).balance}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700 text-right">
                پیغام کی تدوین Edit Message:
              </label>
              <textarea
                rows={5}
                value={remindMessage}
                onChange={(e) => setRemindMessage(e.target.value)}
                disabled={isSendingRemind}
                className="w-full p-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {isSendingRemind && (
                <span className="text-[11px] text-amber-600 text-right animate-pulse">
                  منشی واٹس ایپ میسج ترتیب دے رہا ہے...
                </span>
              )}
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRemindModalJob(null)}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors"
              >
                منسوخ Cancel
              </button>
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="flex-1 py-2.5 rounded-2xl bg-teal-800 hover:bg-teal-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>بھیجیں Send WA</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
