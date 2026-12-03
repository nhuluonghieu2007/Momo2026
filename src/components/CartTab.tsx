"use client";

import { useState } from "react";
import {
  AlertOctagon,
  Bot,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Info,
  Loader2,
  MessageCircleHeart,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { ConflictCheckModal } from "@/src/components/ConflictCheckModal";
import { DrugIllustration } from "@/src/components/DrugIllustration";
import { detectCartConflicts } from "@/src/lib/conflict-check";
import { formatVnd, getValidHttpUrl } from "@/src/lib/pharmacy-mock";
import type { DrugDetailExplanation } from "@/src/app/api/drug-detail/route";
import type {
  CartConflict,
  CartValidateResponse,
  CheckoutResponse,
  Drug,
} from "@/src/types/contract";

export interface CartItem {
  drug: Drug;
  quantity: number;
}

interface CartTabProps {
  items: CartItem[];
  validation: CartValidateResponse;
  isValidating: boolean;
  isCheckingOut: boolean;
  checkoutSuccess: CheckoutResponse | null;
  onUpdateQuantity: (drugId: string, delta: number) => void;
  onRemoveItem: (drugId: string) => void;
  onResolveConflict?: () => void;
  onLoadSampleConflict: () => void;
  onConfirmMomoPayment: () => Promise<boolean>;
  onDismissCheckoutSuccess: () => void;
  onGoToSchedule: () => void;
  onGoToChat: () => void;
}

export function CartTab({
  items,
  validation,
  isValidating,
  isCheckingOut,
  checkoutSuccess,
  onUpdateQuantity,
  onRemoveItem,
  onResolveConflict,
  onLoadSampleConflict,
  onConfirmMomoPayment,
  onDismissCheckoutSuccess,
  onGoToSchedule,
  onGoToChat,
}: CartTabProps) {
  const [showQrModal, setShowQrModal] = useState(false);
  const [pendingConflicts, setPendingConflicts] = useState<
    CartConflict[] | null
  >(null);
  const [detailDrug, setDetailDrug] = useState<Drug | null>(null);
  const [detailCache, setDetailCache] = useState<
    Record<string, DrugDetailExplanation>
  >({});
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const handleOpenDrugDetail = async (drug: Drug) => {
    setDetailDrug(drug);
    setDetailError(null);
    if (detailCache[drug.id]) return;

    setIsLoadingDetail(true);
    try {
      const res = await fetch("/api/drug-detail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drug_id: drug.id }),
      });
      if (!res.ok) {
        throw new Error("Không thể tải giải thích chi tiết từ Dược sĩ AI.");
      }
      const data = (await res.json()) as DrugDetailExplanation;
      setDetailCache((prev) => ({ ...prev, [drug.id]: data }));
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Không thể tải giải thích chi tiết. Vui lòng thử lại."
      );
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const handleCheckoutClick = () => {
    const conflicts = detectCartConflicts(items.map((item) => item.drug));
    if (conflicts.length > 0) {
      setPendingConflicts(conflicts);
      return;
    }
    setShowQrModal(true);
  };

  const conflictingDrugNameSet = new Set(
    validation.conflicts.flatMap((c) => c.conflicting_drug_names)
  );

  const totalAmount = items.reduce(
    (sum, item) => sum + item.drug.price * item.quantity,
    0
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  if (checkoutSuccess) {
    return (
      <div className="flex h-full items-center justify-center overflow-y-auto px-4 py-6">
        <div className="w-full max-w-md rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-lg">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-10 w-10" />
          </div>

          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            Thanh toán MoMo thành công
          </span>

          <h2 className="mt-3 text-xl font-extrabold text-slate-900">
            Đặt thuốc thành công!
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Hệ thống đã ghi nhận thanh toán và tự động cập nhật{" "}
            <strong className="text-emerald-700">
              {checkoutSuccess.schedule.length} liều thuốc
            </strong>{" "}
            vào lịch uống thuốc của bạn.
          </p>

          <div className="mt-5 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Mã đơn hàng</span>
              <span className="font-mono font-bold text-slate-900">
                {checkoutSuccess.order_id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Số tiền đã thanh toán</span>
              <span className="text-base font-extrabold text-[#a50064]">
                {formatVnd(checkoutSuccess.total_amount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Trạng thái</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Đã thanh toán
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={onGoToSchedule}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <CalendarCheck className="h-4 w-4" />
              Xem lịch uống thuốc
            </button>
            <button
              type="button"
              onClick={onGoToChat}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <MessageCircleHeart className="h-4 w-4" />
              Tiếp tục tư vấn
            </button>
          </div>

          <button
            type="button"
            onClick={onDismissCheckoutSuccess}
            className="mt-3 text-xs font-medium text-slate-400 hover:text-slate-600"
          >
            Đóng thông báo
          </button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h2 className="text-base font-bold text-slate-800 md:text-lg">
          Giỏ thuốc đang trống
        </h2>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500 md:text-sm">
          Hãy sang tab <strong>Tư vấn AI</strong> để chọn thuốc phù hợp, hoặc nạp
          nhanh giỏ mẫu để thử tính năng cảnh báo trùng hoạt chất.
        </p>
        <button
          type="button"
          onClick={onLoadSampleConflict}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 md:text-sm"
        >
          <FlaskConical className="h-4 w-4" />
          Nạp giỏ mẫu (Test trùng Paracetamol)
        </button>
      </div>
    );
  }

  const safetyBanner = isValidating ? (
    <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-600">
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-600" />
      Đang kiểm tra trùng lặp hoạt chất...
    </div>
  ) : !validation.is_safe ? (
    <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3.5 text-amber-950 shadow-xs">
      <div className="flex items-start gap-2.5">
        <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="flex-1 space-y-1.5">
          <p className="text-xs font-bold tracking-wide text-amber-800 uppercase">
            Nguy cơ quá liều do dùng trùng hoạt chất
          </p>
          {validation.conflicts.map((conflict) => (
            <div key={conflict.ingredient} className="text-xs leading-relaxed">
              <p className="font-semibold text-amber-900">
                Hoạt chất trùng: {conflict.ingredient}
              </p>
              <p className="text-amber-800">{conflict.message}</p>
            </div>
          ))}
          {onResolveConflict && (
            <button
              type="button"
              onClick={onResolveConflict}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-800"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa bớt 1 thuốc trùng
            </button>
          )}
        </div>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
      <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
      An toàn: Không phát hiện trùng hoạt chất trong giỏ hàng.
    </div>
  );

  return (
    <div className="flex h-full flex-col md:flex-row">
      <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3 md:px-6 md:py-5">
        <div className="md:hidden">{safetyBanner}</div>

        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {items.map(({ drug, quantity }) => {
            const isConflicting = conflictingDrugNameSet.has(drug.name);
            return (
              <div
                key={drug.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 shadow-xs ${
                  isConflicting
                    ? "border-amber-300 bg-amber-50/40"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <DrugIllustration
                      drugId={drug.id}
                      drugName={drug.name}
                      size="md"
                      showFormLabel
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-bold text-slate-900">
                          {drug.name}
                        </h3>
                        {isConflicting && (
                          <span className="rounded-md bg-amber-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Trùng hoạt chất
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {drug.active_ingredients.map((ing) => (
                          <span
                            key={ing}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(drug.id)}
                    aria-label={`Xóa ${drug.name}`}
                    className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-emerald-700">
                      {formatVnd(drug.price * quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenDrugDetail(drug)}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                    >
                      <Info className="h-3.5 w-3.5" />
                      Chi tiết
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(drug.id, -1)}
                      aria-label="Giảm số lượng"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-5 text-center text-xs font-bold text-slate-800">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(drug.id, 1)}
                      aria-label="Tăng số lượng"
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3 md:flex md:w-80 md:flex-col md:justify-between md:border-t-0 md:border-l md:p-5 lg:w-96">
        <div className="hidden space-y-4 md:block">
          <h2 className="text-base font-bold text-slate-900">
            Kiểm tra an toàn &amp; Thanh toán
          </h2>
          {safetyBanner}
        </div>

        <div className="md:mt-auto md:border-t md:border-slate-100 md:pt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 md:text-sm">
              Tổng thanh toán ({totalQuantity} sản phẩm)
            </span>
            <span className="text-lg font-extrabold text-slate-900 md:text-xl">
              {formatVnd(totalAmount)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCheckoutClick}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#a50064] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#8c0055]"
          >
            <QrCode className="h-4 w-4" />
            Thanh toán bằng Ví MoMo
          </button>
        </div>
      </div>

      {pendingConflicts && pendingConflicts.length > 0 && (
        <ConflictCheckModal
          conflicts={pendingConflicts}
          onClose={() => setPendingConflicts(null)}
          onProceedToCheckout={() => {
            setPendingConflicts(null);
            setShowQrModal(true);
          }}
        />
      )}

      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-[380px] rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#a50064] text-xs font-extrabold text-white">
                  MoMo
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Quét mã QR MoMo
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Cổng thanh toán giả lập (Demo)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                aria-label="Đóng"
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex justify-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Tự động đồng bộ lịch uống thuốc ngay sau khi thanh toán
              </span>
            </div>

            <div className="my-3.5 flex flex-col items-center rounded-2xl border border-pink-100 bg-pink-50/60 p-4">
              <div className="flex h-40 w-40 items-center justify-center rounded-2xl border-2 border-[#a50064] bg-white p-3">
                <svg
                  viewBox="0 0 100 100"
                  className="h-full w-full text-slate-900"
                  aria-label="Mã QR MoMo minh họa"
                >
                  <rect x="6" y="6" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="14" y="14" width="10" height="10" fill="currentColor" />
                  <rect x="68" y="6" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="76" y="14" width="10" height="10" fill="currentColor" />
                  <rect x="6" y="68" width="26" height="26" rx="3" fill="none" stroke="currentColor" strokeWidth="5" />
                  <rect x="14" y="76" width="10" height="10" fill="currentColor" />
                  <rect x="42" y="10" width="8" height="8" fill="currentColor" />
                  <rect x="54" y="14" width="6" height="14" fill="currentColor" />
                  <rect x="40" y="38" width="20" height="20" rx="4" fill="#a50064" />
                  <rect x="10" y="42" width="12" height="8" fill="currentColor" />
                  <rect x="26" y="48" width="8" height="12" fill="currentColor" />
                  <rect x="68" y="42" width="10" height="10" fill="currentColor" />
                  <rect x="82" y="54" width="10" height="10" fill="currentColor" />
                  <rect x="42" y="68" width="10" height="10" fill="currentColor" />
                  <rect x="58" y="72" width="14" height="8" fill="currentColor" />
                  <rect x="76" y="80" width="14" height="12" fill="currentColor" />
                </svg>
              </div>
              <p className="mt-3 text-xs text-slate-500">Số tiền thanh toán</p>
              <p className="text-xl font-extrabold text-[#a50064]">
                {formatVnd(totalAmount)}
              </p>

              <div className="mt-2.5 w-full space-y-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs text-slate-600">
                <div>
                  Mã đơn dự kiến:{" "}
                  <span className="font-mono font-semibold text-slate-900">
                    MOMO-OTC-2026
                  </span>
                </div>
                <div>
                  Nội dung CK:{" "}
                  <span className="font-mono font-semibold text-slate-900">
                    MOMO OTC PHARMACY
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isCheckingOut}
              onClick={async () => {
                const ok = await onConfirmMomoPayment();
                if (ok) {
                  setShowQrModal(false);
                }
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#a50064] py-3 text-sm font-bold text-white transition hover:bg-[#8c0055] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isCheckingOut ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang xử lý thanh toán...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Giả lập thanh toán MoMo thành công
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {detailDrug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-start gap-3">
                <DrugIllustration
                  drugId={detailDrug.id}
                  drugName={detailDrug.name}
                  size="lg"
                  showFormLabel
                />
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <Bot className="h-3.5 w-3.5" />
                    Dược sĩ AI giải thích chi tiết
                  </div>
                  <h3 className="mt-0.5 text-base font-extrabold text-slate-900">
                    {detailDrug.name}
                  </h3>
                  <p className="text-xs text-slate-500">{detailDrug.category}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {detailDrug.active_ingredients.map((ing) => (
                      <span
                        key={ing}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailDrug(null)}
                aria-label="Đóng"
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-slate-700">
              {isLoadingDetail && !detailCache[detailDrug.id] ? (
                <div className="flex flex-col items-center justify-center gap-2 py-8 text-slate-500">
                  <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
                  <span>Dược sĩ AI đang tổng hợp thông tin chi tiết...</span>
                </div>
              ) : detailError && !detailCache[detailDrug.id] ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-rose-800">
                  <p>{detailError}</p>
                  <button
                    type="button"
                    onClick={() => handleOpenDrugDetail(detailDrug)}
                    className="mt-2 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Thử lại
                  </button>
                </div>
              ) : detailCache[detailDrug.id] ? (
                <>
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5">
                    <h4 className="font-bold text-emerald-900">
                      1. Công dụng &amp; Cơ chế tác dụng
                    </h4>
                    <p className="mt-1 text-slate-700">
                      {detailCache[detailDrug.id].overview}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5">
                    <h4 className="font-bold text-sky-900">
                      2. Cách dùng &amp; Liều tham khảo
                    </h4>
                    <p className="mt-1 text-slate-700">
                      {detailCache[detailDrug.id].dosage_guide}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5">
                    <h4 className="font-bold text-amber-900">
                      3. Lưu ý an toàn &amp; Thận trọng
                    </h4>
                    <p className="mt-1 text-slate-700">
                      {detailCache[detailDrug.id].precautions}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5">
                    <h4 className="font-bold text-rose-900">
                      4. Tương tác &amp; Trùng hoạt chất cần tránh
                    </h4>
                    <p className="mt-1 text-slate-700">
                      {detailCache[detailDrug.id].interactions}
                    </p>
                  </div>
                </>
              ) : null}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
              {getValidHttpUrl(detailDrug.source_urls) ? (
                <a
                  href={getValidHttpUrl(detailDrug.source_urls)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Xem nguồn PubMed
                </a>
              ) : (
                <span className="text-[11px] text-slate-400">
                  Thông tin tham khảo OTC
                </span>
              )}
              <button
                type="button"
                onClick={() => setDetailDrug(null)}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
