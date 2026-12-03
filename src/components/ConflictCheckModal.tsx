"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  PURCHASE_PURPOSE_OPTIONS,
  type ConflictEvaluationResult,
  type PurchasePurposeOption,
} from "@/src/lib/conflict-check";
import type { CartConflict } from "@/src/types/contract";

interface ConflictCheckModalProps {
  conflicts: CartConflict[];
  onClose: () => void;
  onProceedToCheckout: () => void;
}

export function ConflictCheckModal({
  conflicts,
  onClose,
  onProceedToCheckout,
}: ConflictCheckModalProps) {
  const [selectedPurpose, setSelectedPurpose] =
    useState<PurchasePurposeOption>("SAME_PERSON_SAME_COURSE");
  const [customReason, setCustomReason] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] =
    useState<ConflictEvaluationResult | null>(null);

  const ingredientNames = conflicts.map((c) => c.ingredient).join(", ");

  const handleSubmitStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (selectedPurpose === "OTHER" && !customReason.trim()) {
      setValidationError(
        "Vui lòng nhập rõ lý do sử dụng để Dược sĩ AI kiểm tra an toàn nhé."
      );
      return;
    }

    setIsEvaluating(true);
    try {
      const res = await fetch("/api/cart-conflict-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conflicts,
          purpose_option: selectedPurpose,
          custom_reason:
            selectedPurpose === "OTHER" ? customReason.trim() : undefined,
        }),
      });

      const data = (await res.json()) as Partial<ConflictEvaluationResult> & {
        error?: string;
      };

      if (!res.ok || !data.decision || !data.message) {
        throw new Error(
          data.error || "Không thể đánh giá an toàn lúc này. Vui lòng thử lại."
        );
      }

      setEvaluationResult({
        decision: data.decision,
        title: data.title ?? "Kết quả kiểm tra an toàn",
        message: data.message,
        safety_note: data.safety_note ?? "",
      });
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Có lỗi kết nối khi kiểm tra. Vui lòng thử lại."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl md:p-6">
        {!evaluationResult ? (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    Kiểm tra an toàn dược lý
                  </span>
                  <h3 className="mt-1 text-base font-extrabold text-slate-900">
                    Phát hiện thuốc trùng hoạt chất {ingredientNames}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                disabled={isEvaluating}
                onClick={onClose}
                aria-label="Đóng"
                className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
              {conflicts.map((conflict) => (
                <div key={conflict.ingredient} className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-amber-900">
                      Hoạt chất trùng:
                    </span>
                    <span className="rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                      {conflict.ingredient}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900">
                    Các thuốc đang có trong giỏ:{" "}
                    <strong>{conflict.conflicting_drug_names.join(", ")}</strong>
                  </p>
                </div>
              ))}
            </div>

            <form onSubmit={handleSubmitStep1} className="mt-4 space-y-3.5">
              <p className="text-sm font-semibold text-slate-800">
                Để đảm bảo an toàn sử dụng thuốc, bạn vui lòng cho biết mục đích
                mua các sản phẩm này nhé:
              </p>

              <div className="space-y-2">
                {PURCHASE_PURPOSE_OPTIONS.map((option) => {
                  const isSelected = selectedPurpose === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm transition ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-50/60 text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="purchase_purpose"
                        value={option.id}
                        checked={isSelected}
                        disabled={isEvaluating}
                        onChange={() => {
                          setSelectedPurpose(option.id);
                          setValidationError(null);
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
                      />
                      <span className="text-xs leading-relaxed font-medium md:text-sm">
                        {option.label}
                      </span>
                    </label>
                  );
                })}
              </div>

              {selectedPurpose === "OTHER" && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Vui lòng mô tả cụ thể lý do của bạn{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    disabled={isEvaluating}
                    value={customReason}
                    onChange={(e) => {
                      setCustomReason(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Ví dụ: Người lớn dùng Panadol viên nén, còn mua thêm cho người thân hoặc dùng khi cần..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none disabled:opacity-60"
                  />
                </div>
              )}

              {validationError && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {validationError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
                <button
                  type="button"
                  disabled={isEvaluating}
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isEvaluating}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isEvaluating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Đang phân tích an toàn...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" />
                      Xác nhận &amp; Kiểm tra
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        ) : evaluationResult.decision === "ALLOW" ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <div>
              <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                Đủ điều kiện an toàn
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                {evaluationResult.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {evaluationResult.message}
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-left">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p className="text-xs leading-relaxed font-medium text-amber-900">
                  {evaluationResult.safety_note}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Xem lại giỏ hàng
              </button>
              <button
                type="button"
                onClick={onProceedToCheckout}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Tiếp tục thanh toán
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <ShieldAlert className="h-8 w-8" />
            </div>

            <div>
              <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">
                Cảnh báo an toàn y tế
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                {evaluationResult.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {evaluationResult.message}
              </p>
            </div>

            {evaluationResult.safety_note && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-left text-xs leading-relaxed text-amber-900">
                {evaluationResult.safety_note}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Quay lại giỏ hàng để điều chỉnh
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
