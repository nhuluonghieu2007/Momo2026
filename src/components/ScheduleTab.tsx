"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckSquare,
  Clock,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  Square,
  Sun,
  Sunset,
  Trash2,
  X,
} from "lucide-react";
import { DrugIllustration } from "@/src/components/DrugIllustration";
import { ALL_DRUGS } from "@/src/lib/pharmacy-mock";
import {
  evaluateDoseInterval,
  getDefaultMinIntervalHours,
  getScheduleItemKey,
  inferDosageForDrug,
  inferPeriodFromTime,
  parseTimeToMinutes,
} from "@/src/lib/schedule-utils";
import type { MedicationScheduleItem } from "@/src/types/contract";

export { getScheduleItemKey };

interface ScheduleTabProps {
  schedule: MedicationScheduleItem[];
  takenMap: Record<string, boolean>;
  minIntervalMap: Record<string, number>;
  lastOrderId: string | null;
  onToggleTaken: (itemKey: string) => void;
  onAddScheduleItem: (
    item: MedicationScheduleItem,
    minIntervalHours: number
  ) => void;
  onRemoveScheduleItem: (index: number) => void;
  onUpdateScheduleTime: (index: number, newTime: string) => void;
  onUpdateMinInterval: (drugName: string, hours: number) => void;
  onResetDay?: () => void;
}

const PERIOD_CONFIG: {
  period: MedicationScheduleItem["period"];
  label: string;
  icon: typeof Sun;
  badgeClass: string;
}[] = [
  {
    period: "Sáng",
    label: "Buổi Sáng",
    icon: Sun,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    period: "Trưa",
    label: "Buổi Trưa",
    icon: Sunset,
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
  },
  {
    period: "Chiều",
    label: "Buổi Chiều",
    icon: Sun,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    period: "Tối",
    label: "Buổi Tối",
    icon: Moon,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
];

const INTERVAL_OPTIONS = [
  { value: 0, label: "Không giới hạn" },
  { value: 4, label: "Tối thiểu 4 tiếng" },
  { value: 6, label: "Tối thiểu 6 tiếng" },
  { value: 8, label: "Tối thiểu 8 tiếng" },
  { value: 12, label: "Tối thiểu 12 tiếng" },
  { value: 24, label: "Tối thiểu 24 tiếng (1 lần/ngày)" },
];

export function ScheduleTab({
  schedule,
  takenMap,
  minIntervalMap,
  lastOrderId,
  onToggleTaken,
  onAddScheduleItem,
  onRemoveScheduleItem,
  onUpdateScheduleTime,
  onResetDay,
}: ScheduleTabProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingTime, setEditingTime] = useState("08:00");

  const [showAddModal, setShowAddModal] = useState(false);
  const [drugSearch, setDrugSearch] = useState("");
  const [selectedDrugName, setSelectedDrugName] = useState("");
  const [customDrugName, setCustomDrugName] = useState("");
  const [useCustomDrug, setUseCustomDrug] = useState(false);
  const [newTime, setNewTime] = useState("08:00");
  const [newDosage, setNewDosage] = useState("1 viên");
  const [newInterval, setNewInterval] = useState(4);
  const [newNote, setNewNote] = useState("Thuốc đang sử dụng");

  const totalCount = schedule.length;
  const takenCount = schedule.filter((item, idx) =>
    Boolean(takenMap[getScheduleItemKey(item, idx)])
  ).length;
  const progressPercent =
    totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;

  const filteredDrugs = useMemo(() => {
    const q = drugSearch.trim().toLowerCase();
    if (!q) return ALL_DRUGS.slice(0, 12);
    return ALL_DRUGS.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.active_ingredients.some((ing) => ing.toLowerCase().includes(q))
    ).slice(0, 12);
  }, [drugSearch]);

  const effectiveNewDrugName = useCustomDrug
    ? customDrugName.trim()
    : selectedDrugName.trim();

  const addModalConflict = useMemo(() => {
    if (!effectiveNewDrugName) return null;
    const previewItem: MedicationScheduleItem = {
      time: newTime,
      period: inferPeriodFromTime(newTime),
      drug_name: effectiveNewDrugName,
      dosage: newDosage || "1 viên",
      note: newNote,
    };
    const previewList = [...schedule, previewItem];
    const previewMinMap = {
      ...minIntervalMap,
      [effectiveNewDrugName.toLowerCase()]: newInterval,
    };
    return evaluateDoseInterval(
      previewList,
      previewList.length - 1,
      takenMap,
      previewMinMap
    );
  }, [
    effectiveNewDrugName,
    newTime,
    newDosage,
    newNote,
    newInterval,
    schedule,
    takenMap,
    minIntervalMap,
  ]);

  const openAddModal = () => {
    setDrugSearch("");
    setSelectedDrugName(ALL_DRUGS[0]?.name ?? "");
    setCustomDrugName("");
    setUseCustomDrug(false);
    setNewTime("08:00");
    setNewDosage(inferDosageForDrug(ALL_DRUGS[0]?.name ?? ""));
    setNewInterval(getDefaultMinIntervalHours(ALL_DRUGS[0]?.name ?? ""));
    setNewNote("Thuốc đang sử dụng theo liều còn lại");
    setShowAddModal(true);
  };

  const handleSelectCatalogDrug = (name: string) => {
    setSelectedDrugName(name);
    setUseCustomDrug(false);
    setNewDosage(inferDosageForDrug(name));
    setNewInterval(getDefaultMinIntervalHours(name));
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveNewDrugName) return;

    onAddScheduleItem(
      {
        time: newTime,
        period: inferPeriodFromTime(newTime),
        drug_name: effectiveNewDrugName,
        dosage: newDosage.trim() || "1 đơn vị",
        note: newNote.trim() || "Uống đúng giờ theo hướng dẫn",
      },
      newInterval
    );
    setShowAddModal(false);
  };

  return (
    <div className="h-full space-y-4 overflow-y-auto px-3 py-3 md:px-6 md:py-5">
      <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 md:text-base">
              Tiến độ uống thuốc hôm nay
            </h2>
            <p className="text-xs text-slate-500">
              {lastOrderId
                ? `Đơn hàng ${lastOrderId} • Có thể thêm/sửa giờ chủ động`
                : "Lịch uống thuốc cá nhân • Chủ động thêm, xóa & chỉnh giờ"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700">
              {takenCount}/{totalCount} liều
            </span>
            {onResetDay && schedule.length > 0 && (
              <button
                type="button"
                onClick={onResetDay}
                title="Đặt lại trạng thái chưa uống cho ngày mới"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Đặt lại
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Thêm thuốc
            </button>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {schedule.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <CalendarPlus className="mb-2 h-10 w-10 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">
            Chưa có thuốc nào trong lịch uống
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Nhấn &ldquo;Thêm thuốc&rdquo; để thêm các thuốc bạn đang sử dụng hoặc
            đặt mua từ Tư vấn AI.
          </p>
        </div>
      ) : (
        PERIOD_CONFIG.map(({ period, label, icon: Icon, badgeClass }) => {
          const entries = schedule
            .map((item, idx) => ({ item, idx }))
            .filter(({ item }) => item.period === period)
            .sort(
              (a, b) =>
                parseTimeToMinutes(a.item.time) -
                parseTimeToMinutes(b.item.time)
            );

          if (entries.length === 0) return null;

          return (
            <section key={period} className="space-y-2.5">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badgeClass}`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {entries.map(({ item, idx }) => {
                  const key = getScheduleItemKey(item, idx);
                  const isTaken = Boolean(takenMap[key]);
                  const intervalStatus = evaluateDoseInterval(
                    schedule,
                    idx,
                    takenMap,
                    minIntervalMap
                  );
                  const isEditingThis = editingIndex === idx;

                  return (
                    <div
                      key={key}
                      className={`flex flex-col justify-between rounded-2xl border p-3.5 transition ${
                        intervalStatus.isBlocked && !isTaken
                          ? "border-rose-300 bg-rose-50/40"
                          : isTaken
                            ? "border-emerald-200 bg-emerald-50/60"
                            : "border-slate-200 bg-white hover:border-emerald-300"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          disabled={intervalStatus.isBlocked && !isTaken}
                          onClick={() => onToggleTaken(key)}
                          aria-label={
                            isTaken ? "Bỏ đánh dấu đã uống" : "Đánh dấu đã uống"
                          }
                          className={`mt-0.5 shrink-0 transition ${
                            intervalStatus.isBlocked && !isTaken
                              ? "cursor-not-allowed text-rose-300"
                              : "text-emerald-600 hover:scale-105"
                          }`}
                        >
                          {isTaken ? (
                            <CheckSquare className="h-5 w-5" />
                          ) : (
                            <Square
                              className={`h-5 w-5 ${
                                intervalStatus.isBlocked
                                  ? "text-rose-300"
                                  : "text-slate-400"
                              }`}
                            />
                          )}
                        </button>

                        <DrugIllustration drugName={item.drug_name} size="sm" />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-sm font-bold ${
                                isTaken
                                  ? "text-slate-400 line-through"
                                  : "text-slate-900"
                              }`}
                            >
                              {item.drug_name}
                            </span>

                            <div className="flex shrink-0 items-center gap-1">
                              {isEditingThis ? (
                                <div className="flex items-center gap-1">
                                  <input
                                    type="time"
                                    value={editingTime}
                                    onChange={(e) =>
                                      setEditingTime(e.target.value)
                                    }
                                    className="rounded-lg border border-emerald-300 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-800 focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (editingTime) {
                                        onUpdateScheduleTime(idx, editingTime);
                                      }
                                      setEditingIndex(null);
                                    }}
                                    aria-label="Lưu giờ"
                                    className="rounded-md bg-emerald-600 p-1 text-white hover:bg-emerald-700"
                                  >
                                    <Check className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingIndex(null)}
                                    aria-label="Hủy"
                                    className="rounded-md bg-slate-100 p-1 text-slate-600 hover:bg-slate-200"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingIndex(idx);
                                    setEditingTime(item.time);
                                  }}
                                  title="Chỉnh sửa giờ uống"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                                >
                                  <Clock className="h-3 w-3" />
                                  {item.time}
                                  <Pencil className="h-2.5 w-2.5 opacity-60" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onRemoveScheduleItem(idx)}
                                aria-label={`Xóa ${item.drug_name}`}
                                title="Xóa khỏi lịch"
                                className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-0.5 text-xs font-medium text-emerald-700">
                            Liều dùng: {item.dosage}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.note}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                isTaken
                                  ? "bg-emerald-100 text-emerald-700"
                                  : intervalStatus.isBlocked
                                    ? "bg-rose-100 text-rose-700"
                                    : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isTaken
                                ? "Đã uống"
                                : intervalStatus.isBlocked
                                  ? "Chưa đủ giờ giãn cách"
                                  : "Chưa uống"}
                            </span>

                            {intervalStatus.minIntervalHours > 0 && (
                              <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                Cách liều ≥ {intervalStatus.minIntervalHours}h
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {intervalStatus.hasConflict && !isTaken && (
                        <div
                          className={`mt-2.5 rounded-xl border p-2.5 text-xs ${
                            intervalStatus.isBlocked
                              ? "border-rose-200 bg-rose-50 text-rose-900"
                              : "border-amber-200 bg-amber-50 text-amber-900"
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            {intervalStatus.isBlocked ? (
                              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                            ) : (
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            )}
                            <div className="flex-1 space-y-1.5">
                              <p className="leading-relaxed">
                                {intervalStatus.message}
                              </p>
                              {intervalStatus.earliestValidTime && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateScheduleTime(
                                      idx,
                                      intervalStatus.earliestValidTime!
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-white transition ${
                                    intervalStatus.isBlocked
                                      ? "bg-rose-600 hover:bg-rose-700"
                                      : "bg-amber-600 hover:bg-amber-700"
                                  }`}
                                >
                                  <Clock className="h-3 w-3" />
                                  Đổi sang {intervalStatus.earliestValidTime}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Thêm thuốc vào lịch uống
                </h3>
                <p className="text-xs text-slate-500">
                  Chọn thuốc OTC trong danh mục hoặc nhập thuốc bạn đang dùng dở
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Đóng"
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
              <div className="flex gap-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setUseCustomDrug(false)}
                  className={`flex-1 rounded-lg py-1.5 transition ${
                    !useCustomDrug
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  Chọn từ danh mục OTC
                </button>
                <button
                  type="button"
                  onClick={() => setUseCustomDrug(true)}
                  className={`flex-1 rounded-lg py-1.5 transition ${
                    useCustomDrug
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  Nhập tên thuốc khác
                </button>
              </div>

              {!useCustomDrug ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tìm thuốc OTC
                  </label>
                  <input
                    type="text"
                    value={drugSearch}
                    onChange={(e) => setDrugSearch(e.target.value)}
                    placeholder="Gõ tên thuốc hoặc hoạt chất (VD: Panadol, Paracetamol...)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                  <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-1.5">
                    {filteredDrugs.map((drug) => {
                      const active = selectedDrugName === drug.name;
                      return (
                        <button
                          key={drug.id}
                          type="button"
                          onClick={() => handleSelectCatalogDrug(drug.name)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                            active
                              ? "bg-emerald-50 font-bold text-emerald-800"
                              : "text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{drug.name}</span>
                          <span className="text-[11px] text-slate-400">
                            {drug.active_ingredients.slice(0, 2).join(", ")}
                          </span>
                        </button>
                      );
                    })}
                    {filteredDrugs.length === 0 && (
                      <p className="py-3 text-center text-xs text-slate-400">
                        Không tìm thấy thuốc phù hợp
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tên thuốc đang sử dụng
                  </label>
                  <input
                    type="text"
                    required
                    value={customDrugName}
                    onChange={(e) => setCustomDrugName(e.target.value)}
                    placeholder="VD: Vitamin D3, Thuốc bổ gan..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Giờ uống
                  </label>
                  <input
                    type="time"
                    required
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Liều dùng
                  </label>
                  <input
                    type="text"
                    value={newDosage}
                    onChange={(e) => setNewDosage(e.target.value)}
                    placeholder="VD: 1 viên, 5 ml..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Khoảng cách tối thiểu giữa các liều
                </label>
                <select
                  value={newInterval}
                  onChange={(e) => setNewInterval(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                >
                  {INTERVAL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ghi chú (tùy chọn)
                </label>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="VD: Uống sau ăn 30 phút"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>

              {addModalConflict?.hasConflict && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Cảnh báo giãn cách liều: {addModalConflict.message}
                      </p>
                      {addModalConflict.earliestValidTime && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewTime(addModalConflict.earliestValidTime!)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
                        >
                          <Clock className="h-3 w-3" />
                          Dùng giờ hợp lệ ({addModalConflict.earliestValidTime})
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={!effectiveNewDrugName}
                  className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Thêm vào lịch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
