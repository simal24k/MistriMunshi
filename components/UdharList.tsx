"use client";

import { useState, useEffect } from "react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";

interface UdharListProps {
  onSelectJob?: (job: JobCard) => void;
  initialRemindJobId?: string | null;
}

export function UdharList({ onSelectJob, initialRemindJobId }: UdharListProps) {
  const { jobs, togglePaid } = useStore();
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

  const handleOpenRemindModal = async (job: JobCard) => {
    const { balance } = totals(job);
    const customer = job.customer_name || "محترم گاہک";

    const defaultMsg =
      `السلام علیکم ${customer} صاحب، امید ہے آپ خیریت سے ہوں گے۔\n` +
      `مستری منشی کے ذریعے سروس کے بقیہ واجبات درج ذیل ہیں:\n` +
      `• کل بقایا رقم: Rs. ${balance}\n` +
      `براہ کرم سہولت کے مطابق ادائیگی کر دیجیے۔ شکریہ!\n` +
      `مستری منشی سروسز، کراچی`;

    setRemindModalJob(job);
    setRemindMessage(defaultMsg);
    setIsSendingRemind(true);

    try {
      const res = await fetch("/api/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          customerName: job.customer_name,
          customerPhone: job.customer_phone,
          balance,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.message) {
          setRemindMessage(data.message);
        }
      }
    } catch (err) {
      console.warn("POST /api/remind not available, using default Urdu reminder:", err);
    } finally {
      setIsSendingRemind(false);
    }
  };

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
  }, [initialRemindJobId, jobs]);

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

  return (
    <div className="w-full flex flex-col gap-4 p-4">
      {/* Header & Outstanding Banner in Emerald Teal */}
      <div className="bg-teal-800 text-white p-5 rounded-2xl shadow-sm border border-teal-900/20 flex justify-between items-center">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-amber-300 leading-relaxed">
            ادھار کھاتہ اور وصولیاں
          </h2>
          <div className="text-xs text-white/80 leading-tight">
            Udhar / Outstanding Balances
          </div>
          <div className="text-[11px] text-white/70 mt-0.5 leading-snug">
            غیر ادا شدہ بل: {unpaidJobs.length} عدد
          </div>
        </div>

        <div className="text-left" dir="ltr">
          <span className="text-[10px] text-white/75 uppercase block font-semibold">
            Total Outstanding
          </span>
          <span className="text-2xl font-black text-rose-600 bg-white px-2.5 py-1 rounded-lg inline-block shadow-sm font-mono">
            Rs. {totalOutstanding}
          </span>
        </div>
      </div>

      {/* Unpaid List */}
      {unpaidJobs.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border-2 border-dashed border-emerald-300 flex flex-col items-center gap-2 shadow-sm">
          <span className="text-4xl">🎉</span>
          <div className="text-lg font-bold text-emerald-700 leading-relaxed">
            کوئی ادھار باقی نہیں ہے!
          </div>
          <div className="text-xs text-slate-500 leading-tight">
            تمام گاہکوں نے بل ادا کر دیا ہے۔ All accounts are cleared!
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {unpaidJobs.map((job) => {
            const { balance } = totals(job);
            return (
              <div
                key={job.id}
                className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:border-teal-400 transition-all flex flex-col gap-3 overflow-hidden"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 flex items-center gap-1.5 leading-relaxed">
                      <span>{job.customer_name || "گاہک"}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200/60 font-medium">
                        {job.trade}
                      </span>
                    </h3>
                    <div className="text-xs text-slate-500 font-mono mt-0.5" dir="ltr">
                      {job.customer_phone || "فون درج نہیں"}
                    </div>
                    {job.area && (
                      <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                        📍 {job.area}
                      </div>
                    )}
                  </div>

                  <div className="text-left" dir="ltr">
                    <span className="text-xs text-rose-600 font-bold block">
                      بقایا ادھار:
                    </span>
                    <span className="text-lg font-black text-rose-600 font-mono">
                      Rs. {balance}
                    </span>
                  </div>
                </div>

                {/* Items Quick Preview */}
                <div className="text-xs text-slate-600 bg-slate-50 border border-slate-100 p-2.5 rounded-xl leading-relaxed">
                  <span className="font-semibold text-slate-800">کام: </span>
                  {job.items.map((i) => i.desc).join("، ") || "تفصیل موجود نہیں"}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-100">
                  {/* Mark Paid Toggle */}
                  <button
                    type="button"
                    onClick={() => job.id && togglePaid(job.id)}
                    className="py-3 px-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[52px] transition-colors"
                  >
                    <span className="text-xs leading-relaxed font-bold">ادا ہو گیا ✓</span>
                    <span className="text-[10px] font-normal leading-tight">Mark Paid</span>
                  </button>

                  {/* Send WhatsApp Reminder */}
                  <button
                    type="button"
                    onClick={() => handleOpenRemindModal(job)}
                    className="py-3 px-2 bg-amber-500 hover:bg-amber-600 text-slate-900 rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[52px] shadow-sm transition-colors"
                  >
                    <span className="text-xs leading-relaxed font-bold">یاد دہانی بھیجیں</span>
                    <span className="text-[10px] font-normal leading-tight">Remind WA</span>
                  </button>

                  {/* View Invoice */}
                  {onSelectJob && (
                    <button
                      type="button"
                      onClick={() => onSelectJob(job)}
                      className="col-span-2 sm:col-span-1 py-3 px-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[52px] shadow-sm transition-colors"
                    >
                      <span className="text-xs leading-relaxed font-bold">رسید دیکھیں</span>
                      <span className="text-[10px] font-normal text-white/80 leading-tight">View Bill</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* WhatsApp Remind Modal */}
      {remindModalJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-slate-900 border border-slate-200">
            <div className="flex justify-between items-center border-b pb-2 border-slate-200">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-base font-bold text-teal-800 leading-relaxed">
                  واٹس ایپ ادھار یاد دہانی
                </h3>
                <span className="text-[10px] text-slate-500 leading-tight">
                  WhatsApp Reminder Modal
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRemindModalJob(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-slate-600 leading-snug">
              گاہک: <b>{remindModalJob.customer_name}</b> ({remindModalJob.customer_phone || "نمبر نہیں ہے"})
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 leading-snug text-slate-700">
                پیغام کا متن (Urdu Message):
              </label>
              <textarea
                rows={5}
                value={remindMessage}
                onChange={(e) => setRemindMessage(e.target.value)}
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-600 focus:bg-white text-right leading-relaxed text-slate-900"
                dir="rtl"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={isSendingRemind}
                className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[48px] shadow-sm transition-colors"
              >
                <span className="text-sm leading-relaxed">واٹس ایپ پر بھیجیں</span>
                <span className="text-xs text-white/80 leading-tight font-normal">Open WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => setRemindModalJob(null)}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors"
              >
                <span className="text-xs leading-relaxed">منسوخ</span>
                <span className="text-[10px] font-normal leading-tight">Cancel</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
