"use client";

import { useState } from "react";
import type { JobCard } from "@/lib/types";
import { totals } from "@/lib/totals";
import { useStore } from "@/lib/store";

interface UdharListProps {
  onSelectJob?: (job: JobCard) => void;
}

export function UdharList({ onSelectJob }: UdharListProps) {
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
      {/* Header & Outstanding Banner */}
      <div className="bg-[#1F2933] text-white p-5 rounded-2xl shadow-md flex justify-between items-center">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold text-[#F5A524] leading-relaxed">
            ادھار کھاتہ اور وصولیاں
          </h2>
          <div className="text-xs text-white/70 leading-tight">
            Udhar / Outstanding Balances
          </div>
          <div className="text-[11px] text-white/60 mt-0.5 leading-snug">
            غیر ادا شدہ بل: {unpaidJobs.length} عدد
          </div>
        </div>

        <div className="text-left" dir="ltr">
          <span className="text-[10px] text-white/60 uppercase block font-semibold">
            Total Outstanding
          </span>
          <span className="text-2xl font-black text-[#DC2626] bg-white px-2.5 py-1 rounded-lg inline-block shadow-inner font-mono">
            Rs. {totalOutstanding}
          </span>
        </div>
      </div>

      {/* Unpaid List */}
      {unpaidJobs.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border-2 border-dashed border-[#16A34A]/40 flex flex-col items-center gap-2">
          <span className="text-4xl">🎉</span>
          <div className="text-lg font-bold text-[#16A34A] leading-relaxed">
            کوئی ادھار باقی نہیں ہے!
          </div>
          <div className="text-xs text-[#1F2933]/70 leading-tight">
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
                className="p-4 bg-white rounded-2xl border-2 border-[#1F2933]/15 shadow-sm hover:border-[#F5A524] transition-all flex flex-col gap-3"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-base text-[#1F2933] flex items-center gap-1.5 leading-relaxed">
                      <span>{job.customer_name || "گاہک"}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                        {job.trade}
                      </span>
                    </h3>
                    <div className="text-xs text-[#1F2933]/70 font-mono mt-0.5" dir="ltr">
                      {job.customer_phone || "فون درج نہیں"}
                    </div>
                    {job.area && (
                      <div className="text-xs text-[#1F2933]/60 mt-0.5 leading-snug">
                        📍 {job.area}
                      </div>
                    )}
                  </div>

                  <div className="text-left" dir="ltr">
                    <span className="text-xs text-[#DC2626] font-bold block">
                      بقایا ادھار:
                    </span>
                    <span className="text-lg font-black text-[#DC2626] font-mono">
                      Rs. {balance}
                    </span>
                  </div>
                </div>

                {/* Items Quick Preview */}
                <div className="text-xs text-[#1F2933]/70 bg-[#FFF8EC] p-2.5 rounded-lg leading-relaxed">
                  <span className="font-semibold">کام: </span>
                  {job.items.map((i) => i.desc).join("، ") || "تفصیل موجود نہیں"}
                </div>

                {/* Action Buttons (>=48px tap targets, py-3 px-2, gap-1.5) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 border-t border-[#1F2933]/10">
                  {/* Mark Paid Toggle */}
                  <button
                    type="button"
                    onClick={() => job.id && togglePaid(job.id)}
                    className="py-3 px-2 bg-[#16A34A]/10 hover:bg-[#16A34A]/20 text-[#16A34A] border border-[#16A34A]/40 rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 min-h-[52px]"
                  >
                    <span className="text-xs leading-relaxed font-bold">ادا ہو گیا ✓</span>
                    <span className="text-[10px] font-normal leading-tight">Mark Paid</span>
                  </button>

                  {/* Send WhatsApp Reminder */}
                  <button
                    type="button"
                    onClick={() => handleOpenRemindModal(job)}
                    className="py-3 px-2 bg-[#F5A524] hover:bg-[#e69816] text-[#1F2933] rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 min-h-[52px]"
                  >
                    <span className="text-xs leading-relaxed font-bold">یاد دہانی بھیجیں</span>
                    <span className="text-[10px] font-normal leading-tight">Remind WA</span>
                  </button>

                  {/* View Invoice */}
                  {onSelectJob && (
                    <button
                      type="button"
                      onClick={() => onSelectJob(job)}
                      className="col-span-2 sm:col-span-1 py-3 px-2 bg-[#1F2933] hover:bg-[#303e4d] text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 min-h-[52px]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-[#1F2933]">
            <div className="flex justify-between items-center border-b pb-2 border-gray-200">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-base font-bold text-[#1F2933] leading-relaxed">
                  واٹس ایپ ادھار یاد دہانی
                </h3>
                <span className="text-[10px] text-gray-500 leading-tight">
                  WhatsApp Reminder Modal
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRemindModalJob(null)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-gray-600 leading-snug">
              گاہک: <b>{remindModalJob.customer_name}</b> ({remindModalJob.customer_phone || "نمبر نہیں ہے"})
            </div>

            <div>
              <label className="block text-xs font-bold mb-1 leading-snug">
                پیغام کا متن (Urdu Message):
              </label>
              <textarea
                rows={5}
                value={remindMessage}
                onChange={(e) => setRemindMessage(e.target.value)}
                className="w-full p-2.5 text-xs bg-gray-50 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#F5A524] text-right leading-relaxed"
                dir="rtl"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSendWhatsApp}
                disabled={isSendingRemind}
                className="flex-1 py-3 px-4 bg-[#16A34A] hover:bg-[#15803d] text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 min-h-[48px]"
              >
                <span className="text-sm leading-relaxed">واٹس ایپ پر بھیجیں</span>
                <span className="text-xs text-white/80 leading-tight font-normal">Open WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => setRemindModalJob(null)}
                className="py-3 px-4 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-xl font-bold flex flex-col items-center justify-center gap-1.5 min-h-[48px]"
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
