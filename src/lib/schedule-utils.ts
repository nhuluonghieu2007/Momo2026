import { ALL_DRUGS } from "@/src/lib/pharmacy-mock";
import type { Drug, MedicationScheduleItem } from "@/src/types/contract";

const DRUG_BY_LOWER_NAME = new Map<string, Drug>(
  ALL_DRUGS.map((d) => [d.name.trim().toLowerCase(), d])
);

export function parseTimeToMinutes(time: string): number {
  const [hStr, mStr] = time.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 8 * 60;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function inferPeriodFromTime(
  time: string
): MedicationScheduleItem["period"] {
  const mins = parseTimeToMinutes(time);
  if (mins >= 5 * 60 && mins < 11 * 60) return "Sáng";
  if (mins >= 11 * 60 && mins < 14 * 60) return "Trưa";
  if (mins >= 14 * 60 && mins < 18 * 60) return "Chiều";
  return "Tối";
}

export function inferDosageForDrug(drugName: string): string {
  const lowerName = drugName.toLowerCase();
  if (lowerName.includes("siro")) return "5 ml";
  if (
    lowerName.includes("cốm") ||
    lowerName.includes("phosphalugel") ||
    lowerName.includes("yumangel") ||
    lowerName.includes("smecta") ||
    lowerName.includes("sorbitol")
  ) {
    return "1 gói";
  }
  if (
    lowerName.includes("xịt") ||
    lowerName.includes("spray") ||
    lowerName.includes("otrivin") ||
    lowerName.includes("natri clorid") ||
    lowerName.includes("refresh") ||
    lowerName.includes("systane") ||
    lowerName.includes("sanlein") ||
    lowerName.includes("rohto")
  ) {
    return "1–2 giọt / nhát";
  }
  if (
    lowerName.includes("gel") ||
    lowerName.includes("cream") ||
    lowerName.includes("ointment") ||
    lowerName.includes("balm") ||
    lowerName.includes("salonpas")
  ) {
    return "Bôi ngoài da";
  }
  if (lowerName.includes("enterogermina") || lowerName.includes("calcium")) {
    return "1 ống";
  }
  return "1 viên";
}

export function getDefaultMinIntervalHours(drugName: string): number {
  const drug = DRUG_BY_LOWER_NAME.get(drugName.trim().toLowerCase());
  const lower = drugName.trim().toLowerCase();

  if (drug) {
    const ingredients = drug.active_ingredients.map((i) => i.toLowerCase());
    if (ingredients.some((i) => i.includes("paracetamol") || i.includes("ibuprofen"))) {
      return 4;
    }
    if (
      ingredients.some(
        (i) =>
          i.includes("loratadine") ||
          i.includes("cetirizine") ||
          i.includes("desloratadine")
      )
    ) {
      return 24;
    }
    if (drug.category.includes("vitamin")) {
      return 24;
    }
    if (drug.category.includes("dị ứng")) {
      return 8;
    }
    if (drug.category.includes("tiêu hóa") || drug.category.includes("hô hấp")) {
      return 4;
    }
  }

  if (
    lower.includes("panadol") ||
    lower.includes("efferalgan") ||
    lower.includes("hapacol") ||
    lower.includes("paracetamol") ||
    lower.includes("ibuprofen") ||
    lower.includes("alaxan")
  ) {
    return 4;
  }

  return 4;
}

export interface DoseIntervalStatus {
  minIntervalHours: number;
  hasConflict: boolean;
  isBlocked: boolean;
  previousTime: string | null;
  earliestValidTime: string | null;
  message: string | null;
}

export function getScheduleItemKey(
  item: MedicationScheduleItem,
  index: number
): string {
  return `${item.period}-${item.time}-${item.drug_name}-${index}`;
}

export function evaluateDoseInterval(
  schedule: MedicationScheduleItem[],
  itemIndex: number,
  takenMap: Record<string, boolean>,
  minIntervalMap: Record<string, number>
): DoseIntervalStatus {
  const item = schedule[itemIndex];
  if (!item) {
    return {
      minIntervalHours: 0,
      hasConflict: false,
      isBlocked: false,
      previousTime: null,
      earliestValidTime: null,
      message: null,
    };
  }

  const normalizedName = item.drug_name.trim().toLowerCase();
  const minIntervalHours =
    minIntervalMap[normalizedName] ?? getDefaultMinIntervalHours(item.drug_name);

  if (minIntervalHours <= 0) {
    return {
      minIntervalHours: 0,
      hasConflict: false,
      isBlocked: false,
      previousTime: null,
      earliestValidTime: null,
      message: null,
    };
  }

  const targetMins = parseTimeToMinutes(item.time);
  const requiredGapMins = minIntervalHours * 60;

  let closestPrevMins = -1;
  let closestPrevTime: string | null = null;
  let closestPrevTaken = false;

  schedule.forEach((other, idx) => {
    if (idx === itemIndex) return;
    if (other.drug_name.trim().toLowerCase() !== normalizedName) return;

    const otherMins = parseTimeToMinutes(other.time);
    if (otherMins <= targetMins && targetMins - otherMins < requiredGapMins) {
      if (otherMins > closestPrevMins) {
        closestPrevMins = otherMins;
        closestPrevTime = other.time;
        closestPrevTaken = Boolean(takenMap[getScheduleItemKey(other, idx)]);
      }
    }
  });

  if (closestPrevTime === null) {
    return {
      minIntervalHours,
      hasConflict: false,
      isBlocked: false,
      previousTime: null,
      earliestValidTime: null,
      message: null,
    };
  }

  const earliestMins = closestPrevMins + requiredGapMins;
  const crossesMidnight = earliestMins >= 24 * 60;
  const earliestValidTime = crossesMidnight
    ? null
    : minutesToTime(earliestMins);

  const isBlocked = closestPrevTaken;
  const nextDoseHint = earliestValidTime
    ? `bạn vui lòng đợi đến ít nhất ${earliestValidTime} hãy uống liều kế tiếp.`
    : "bạn vui lòng chuyển liều kế tiếp sang ngày hôm sau.";

  const message = isBlocked
    ? `Bạn đã uống liều lúc ${closestPrevTime} rồi — ${item.time} vẫn chưa đủ ${minIntervalHours} tiếng đâu nhé, ${nextDoseHint}`
    : `${item.time} vẫn chưa đủ ${minIntervalHours} tiếng từ liều ${closestPrevTime} đâu nhé — ${nextDoseHint}`;

  return {
    minIntervalHours,
    hasConflict: true,
    isBlocked,
    previousTime: closestPrevTime,
    earliestValidTime,
    message,
  };
}
