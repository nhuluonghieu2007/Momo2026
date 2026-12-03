"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Database,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";

interface TermsDisclaimerModalProps {
  isOpen: boolean;
  isMandatory: boolean;
  acceptedAt: string | null;
  onAccept: () => void;
  onResetAcceptance: () => void;
  onClose: () => void;
}

const DISCLAIMER_ITEMS = [
  {
    icon: Stethoscope,
    iconColor: "text-emerald-600",
    bgColor: "bg-emerald-50",
    title: "Chỉ hỗ trợ tham khảo thuốc OTC",
    description:
      "Trợ lý AI chỉ hỗ trợ tham khảo thông tin thuốc không kê đơn (OTC) và chăm sóc sau mua, không thay thế chẩn đoán của bác sĩ hay tư vấn trực tiếp của dược sĩ; tuyệt đối không tự ý dùng thuốc kê đơn (Rx) khi chưa có đơn.",
  },
  {
    icon: ClipboardCheck,
    iconColor: "text-sky-600",
    bgColor: "bg-sky-50",
    title: "Phụ thuộc thông tin bạn cung cấp",
    description:
      "Kết quả tư vấn phụ thuộc vào tính đầy đủ và trung thực của thông tin người dùng tự cung cấp (tuổi, cân nặng, dị ứng, mang thai/cho con bú, thuốc hoặc bệnh nền đang dùng).",
  },
  {
    icon: AlertTriangle,
    iconColor: "text-rose-600",
    bgColor: "bg-rose-50",
    title: "Xử trí khi có dấu hiệu khẩn cấp",
    description:
      "Khi có dấu hiệu nguy hiểm/khẩn cấp (khó thở, sưng mặt/môi/lưỡi, đau tức ngực, sốt cao kéo dài, phản ứng nặng...), cần đến cơ sở y tế gần nhất thay vì chỉ dựa vào AI.",
  },
  {
    icon: Database,
    iconColor: "text-amber-600",
    bgColor: "bg-amber-50",
    title: "Lưu trữ dữ liệu trải nghiệm",
    description:
      "Thông tin phiên chat, giỏ hàng hoặc lịch sử đơn có thể được lưu trên trình duyệt (localStorage) hoặc tài khoản/database (nếu đăng nhập) để phục vụ trải nghiệm.",
  },
] as const;

function formatAcceptedAt(isoString: string | null): string | null {
  if (!isoString) return null;
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return null;
  }
}

export function TermsDisclaimerModal({
  isOpen,
  isMandatory,
  acceptedAt,
  onAccept,
  onResetAcceptance,
  onClose,
}: TermsDisclaimerModalProps) {
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    if (!isOpen || isMandatory) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isMandatory, onClose]);

  if (!isOpen) return null;

  const formattedTime = formatAcceptedAt(acceptedAt);

  const handleConfirm = () => {
    if (!isChecked) return;
    setIsChecked(false);
    onAccept();
  };

  const handleReset = () => {
    setIsChecked(false);
    onResetAcceptance();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
      onClick={(e) => {
        if (!isMandatory && e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-4"
    >
      <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 to-teal-50/50 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="terms-modal-title"
                className="text-base font-extrabold text-slate-900 sm:text-lg"
              >
                Điều khoản sử dụng &amp; Miễn trừ trách nhiệm y tế
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Vui lòng đọc kỹ 4 lưu ý quan trọng trước khi sử dụng Trợ lý Dược
                sĩ AI.
              </p>
            </div>
          </div>

          {!isMandatory && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại điều khoản"
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-4 sm:px-6">
          {DISCLAIMER_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3"
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${item.bgColor} ${item.iconColor}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs font-bold text-slate-900 sm:text-[13px]">
                    {idx + 1}. {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
          {isMandatory ? (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-emerald-300 hover:bg-emerald-50/40">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => setIsChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs leading-snug font-semibold text-slate-800 select-none">
                  Tôi đã đọc, hiểu và đồng ý với Điều khoản sử dụng &amp; Lưu ý
                  miễn trừ trách nhiệm y tế
                </span>
              </label>

              <button
                type="button"
                disabled={!isChecked}
                onClick={handleConfirm}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
              >
                <CheckCircle2 className="h-4 w-4" />
                Bắt đầu sử dụng
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  {formattedTime
                    ? `Đã đồng ý lúc ${formattedTime}`
                    : "Đã xác nhận đồng ý điều khoản"}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Đặt lại xác nhận
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
