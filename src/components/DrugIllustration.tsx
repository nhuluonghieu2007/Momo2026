"use client";

import drugsData from "@/src/data/drugs.json";
import type { Drug } from "@/src/types/contract";

export type DrugFormType =
  | "tablet"
  | "capsule"
  | "effervescent"
  | "syrup"
  | "gel"
  | "patch"
  | "lozenge"
  | "spray"
  | "bottle"
  | "sachet"
  | "ampoule"
  | "drops";

interface DrugVisualProfile {
  form: DrugFormType;
  formLabel: string;
  primary: string;
  accent: string;
  bgClass: string;
}

const ALL_DRUGS = drugsData as Drug[];

const FORM_LABEL: Record<DrugFormType, string> = {
  tablet: "Viên nén",
  capsule: "Viên nang",
  effervescent: "Viên sủi",
  syrup: "Siro uống",
  gel: "Gel / Kem bôi",
  patch: "Miếng dán",
  lozenge: "Viên ngậm",
  spray: "Xịt mũi",
  bottle: "Dung dịch",
  sachet: "Gói uống",
  ampoule: "Ống uống",
  drops: "Nhỏ mắt",
};

const DRUG_VISUAL_MAP: Record<
  string,
  { form: DrugFormType; primary: string; accent: string; bgClass: string }
> = {
  "drug-01": { form: "tablet", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-02": { form: "tablet", primary: "#dc2626", accent: "#fee2e2", bgClass: "bg-rose-50 border-rose-200" },
  "drug-03": { form: "effervescent", primary: "#ea580c", accent: "#ffedd5", bgClass: "bg-orange-50 border-orange-200" },
  "drug-04": { form: "sachet", primary: "#f59e0b", accent: "#fef3c7", bgClass: "bg-amber-50 border-amber-200" },
  "drug-05": { form: "sachet", primary: "#0ea5e9", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-06": { form: "tablet", primary: "#2563eb", accent: "#dbeafe", bgClass: "bg-blue-50 border-blue-200" },
  "drug-07": { form: "syrup", primary: "#f97316", accent: "#ffedd5", bgClass: "bg-orange-50 border-orange-200" },
  "drug-08": { form: "syrup", primary: "#ec4899", accent: "#fce7f3", bgClass: "bg-pink-50 border-pink-200" },
  "drug-09": { form: "gel", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-10": { form: "tablet", primary: "#dc2626", accent: "#fee2e2", bgClass: "bg-rose-50 border-rose-200" },
  "drug-11": { form: "patch", primary: "#059669", accent: "#d1fae5", bgClass: "bg-emerald-50 border-emerald-200" },
  "drug-12": { form: "syrup", primary: "#16a34a", accent: "#dcfce7", bgClass: "bg-green-50 border-green-200" },
  "drug-13": { form: "capsule", primary: "#15803d", accent: "#dcfce7", bgClass: "bg-emerald-50 border-emerald-200" },
  "drug-14": { form: "sachet", primary: "#d97706", accent: "#fef3c7", bgClass: "bg-amber-50 border-amber-200" },
  "drug-15": { form: "syrup", primary: "#e11d48", accent: "#ffe4e6", bgClass: "bg-rose-50 border-rose-200" },
  "drug-16": { form: "tablet", primary: "#0d9488", accent: "#ccfbf1", bgClass: "bg-teal-50 border-teal-200" },
  "drug-17": { form: "lozenge", primary: "#ef4444", accent: "#fee2e2", bgClass: "bg-red-50 border-red-200" },
  "drug-18": { form: "spray", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-19": { form: "spray", primary: "#7c3aed", accent: "#ede9fe", bgClass: "bg-violet-50 border-violet-200" },
  "drug-20": { form: "spray", primary: "#0891b2", accent: "#cffafe", bgClass: "bg-cyan-50 border-cyan-200" },
  "drug-21": { form: "spray", primary: "#0ea5e9", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-22": { form: "sachet", primary: "#ea580c", accent: "#ffedd5", bgClass: "bg-orange-50 border-orange-200" },
  "drug-23": { form: "bottle", primary: "#b45309", accent: "#fef3c7", bgClass: "bg-amber-50 border-amber-200" },
  "drug-24": { form: "sachet", primary: "#2563eb", accent: "#dbeafe", bgClass: "bg-blue-50 border-blue-200" },
  "drug-25": { form: "sachet", primary: "#eab308", accent: "#fef9c3", bgClass: "bg-yellow-50 border-yellow-200" },
  "drug-26": { form: "tablet", primary: "#059669", accent: "#d1fae5", bgClass: "bg-emerald-50 border-emerald-200" },
  "drug-27": { form: "tablet", primary: "#0891b2", accent: "#cffafe", bgClass: "bg-cyan-50 border-cyan-200" },
  "drug-28": { form: "sachet", primary: "#db2777", accent: "#fce7f3", bgClass: "bg-pink-50 border-pink-200" },
  "drug-29": { form: "tablet", primary: "#16a34a", accent: "#dcfce7", bgClass: "bg-green-50 border-green-200" },
  "drug-30": { form: "tablet", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-31": { form: "sachet", primary: "#ea580c", accent: "#ffedd5", bgClass: "bg-orange-50 border-orange-200" },
  "drug-32": { form: "ampoule", primary: "#2563eb", accent: "#dbeafe", bgClass: "bg-blue-50 border-blue-200" },
  "drug-33": { form: "capsule", primary: "#0d9488", accent: "#ccfbf1", bgClass: "bg-teal-50 border-teal-200" },
  "drug-34": { form: "tablet", primary: "#ca8a04", accent: "#fef9c3", bgClass: "bg-yellow-50 border-yellow-200" },
  "drug-35": { form: "sachet", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-36": { form: "sachet", primary: "#65a30d", accent: "#ecfccb", bgClass: "bg-lime-50 border-lime-200" },
  "drug-37": { form: "tablet", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-38": { form: "tablet", primary: "#1d4ed8", accent: "#dbeafe", bgClass: "bg-blue-50 border-blue-200" },
  "drug-39": { form: "tablet", primary: "#0891b2", accent: "#cffafe", bgClass: "bg-cyan-50 border-cyan-200" },
  "drug-40": { form: "tablet", primary: "#d97706", accent: "#fef3c7", bgClass: "bg-amber-50 border-amber-200" },
  "drug-41": { form: "tablet", primary: "#ea580c", accent: "#ffedd5", bgClass: "bg-orange-50 border-orange-200" },
  "drug-42": { form: "effervescent", primary: "#f97316", accent: "#ffedd5", bgClass: "bg-orange-50 border-orange-200" },
  "drug-43": { form: "tablet", primary: "#dc2626", accent: "#fee2e2", bgClass: "bg-rose-50 border-rose-200" },
  "drug-44": { form: "tablet", primary: "#b91c1c", accent: "#fee2e2", bgClass: "bg-red-50 border-red-200" },
  "drug-45": { form: "ampoule", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-46": { form: "tablet", primary: "#0d9488", accent: "#ccfbf1", bgClass: "bg-teal-50 border-teal-200" },
  "drug-47": { form: "capsule", primary: "#16a34a", accent: "#dcfce7", bgClass: "bg-green-50 border-green-200" },
  "drug-48": { form: "bottle", primary: "#b45309", accent: "#fef3c7", bgClass: "bg-amber-50 border-amber-200" },
  "drug-49": { form: "bottle", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-50": { form: "bottle", primary: "#0891b2", accent: "#cffafe", bgClass: "bg-cyan-50 border-cyan-200" },
  "drug-51": { form: "gel", primary: "#2563eb", accent: "#dbeafe", bgClass: "bg-blue-50 border-blue-200" },
  "drug-52": { form: "gel", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-53": { form: "gel", primary: "#dc2626", accent: "#fee2e2", bgClass: "bg-rose-50 border-rose-200" },
  "drug-54": { form: "gel", primary: "#e11d48", accent: "#ffe4e6", bgClass: "bg-rose-50 border-rose-200" },
  "drug-55": { form: "gel", primary: "#7c3aed", accent: "#ede9fe", bgClass: "bg-violet-50 border-violet-200" },
  "drug-56": { form: "gel", primary: "#d97706", accent: "#fef3c7", bgClass: "bg-amber-50 border-amber-200" },
  "drug-57": { form: "gel", primary: "#059669", accent: "#d1fae5", bgClass: "bg-emerald-50 border-emerald-200" },
  "drug-58": { form: "drops", primary: "#0284c7", accent: "#e0f2fe", bgClass: "bg-sky-50 border-sky-200" },
  "drug-59": { form: "drops", primary: "#0891b2", accent: "#cffafe", bgClass: "bg-cyan-50 border-cyan-200" },
  "drug-60": { form: "drops", primary: "#2563eb", accent: "#dbeafe", bgClass: "bg-blue-50 border-blue-200" },
  "drug-61": { form: "drops", primary: "#0d9488", accent: "#ccfbf1", bgClass: "bg-teal-50 border-teal-200" },
  "drug-62": { form: "drops", primary: "#16a34a", accent: "#dcfce7", bgClass: "bg-green-50 border-green-200" },
};

function inferFormFromName(name: string): DrugFormType {
  const n = name.toLowerCase();
  if (n.includes("siro")) return "syrup";
  if (n.includes("gel") || n.includes("cream") || n.includes("balm") || n.includes("ointment") || n.includes("biafine") || n.includes("remos")) return "gel";
  if (n.includes("xịt") || n.includes("spray")) return "spray";
  if (n.includes("nhỏ mắt") || n.includes("rohto") || n.includes("tears") || n.includes("systane") || n.includes("sanlein") || n.includes("natri clorid")) return "drops";
  if (n.includes("sủi") || n.includes("efferalgan 500") || n.includes("plusssz")) return "effervescent";
  if (n.includes("gói") || n.includes("cốm") || n.includes("smecta") || n.includes("gaviscon") || n.includes("phosphalugel") || n.includes("yumangel") || n.includes("duphalac") || n.includes("sorbitol")) return "sachet";
  if (n.includes("strepsils")) return "lozenge";
  if (n.includes("salonpas")) return "patch";
  if (n.includes("enterogermina") || n.includes("corbiere")) return "ampoule";
  if (n.includes("betadine") || n.includes("cồn") || n.includes("oxy già")) return "bottle";
  return "tablet";
}

export function getDrugVisualProfile(
  drugId?: string,
  drugName?: string
): DrugVisualProfile {
  if (drugId && DRUG_VISUAL_MAP[drugId]) {
    const entry = DRUG_VISUAL_MAP[drugId];
    return { ...entry, formLabel: FORM_LABEL[entry.form] };
  }

  if (drugName) {
    const lower = drugName.trim().toLowerCase();
    const matched = ALL_DRUGS.find(
      (d) =>
        d.name.toLowerCase() === lower ||
        lower.includes(d.name.toLowerCase()) ||
        d.name.toLowerCase().includes(lower)
    );
    if (matched && DRUG_VISUAL_MAP[matched.id]) {
      const entry = DRUG_VISUAL_MAP[matched.id];
      return { ...entry, formLabel: FORM_LABEL[entry.form] };
    }
    const inferred = inferFormFromName(drugName);
    return {
      form: inferred,
      formLabel: FORM_LABEL[inferred],
      primary: "#059669",
      accent: "#d1fae5",
      bgClass: "bg-emerald-50 border-emerald-200",
    };
  }

  return {
    form: "tablet",
    formLabel: FORM_LABEL.tablet,
    primary: "#059669",
    accent: "#d1fae5",
    bgClass: "bg-emerald-50 border-emerald-200",
  };
}

function renderFormSvg(form: DrugFormType, primary: string, accent: string) {
  switch (form) {
    case "tablet":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="10" y="12" width="44" height="40" rx="7" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="14" y="16" width="36" height="32" rx="4" fill={accent} />
          <circle cx="24" cy="25" r="5.5" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <line x1="20" y1="25" x2="28" y2="25" stroke={primary} strokeWidth="1.5" />
          <circle cx="40" cy="25" r="5.5" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <line x1="36" y1="25" x2="44" y2="25" stroke={primary} strokeWidth="1.5" />
          <circle cx="24" cy="39" r="5.5" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <line x1="20" y1="39" x2="28" y2="39" stroke={primary} strokeWidth="1.5" />
          <circle cx="40" cy="39" r="5.5" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <line x1="36" y1="39" x2="44" y2="39" stroke={primary} strokeWidth="1.5" />
        </svg>
      );
    case "capsule":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="10" y="12" width="44" height="40" rx="7" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="14" y="16" width="36" height="32" rx="4" fill={accent} />
          <g transform="rotate(-30 24 26)">
            <rect x="17" y="21" width="14" height="8" rx="4" fill="#ffffff" stroke={primary} strokeWidth="1.8" />
            <rect x="24" y="21" width="7" height="8" rx="3.5" fill={primary} />
          </g>
          <g transform="rotate(-30 40 38)">
            <rect x="33" y="33" width="14" height="8" rx="4" fill="#ffffff" stroke={primary} strokeWidth="1.8" />
            <rect x="40" y="33" width="7" height="8" rx="3.5" fill={primary} />
          </g>
        </svg>
      );
    case "effervescent":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="20" y="16" width="24" height="38" rx="4" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="18" y="10" width="28" height="8" rx="3" fill={primary} />
          <rect x="23" y="23" width="18" height="22" rx="2" fill={accent} />
          <circle cx="29" cy="31" r="2" fill={primary} />
          <circle cx="35" cy="28" r="1.5" fill={primary} />
          <circle cx="33" cy="36" r="2.2" fill={primary} />
          <circle cx="28" cy="39" r="1.3" fill={primary} />
        </svg>
      );
    case "syrup":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="24" y="9" width="16" height="7" rx="2" fill={primary} />
          <path d="M25 16h14l4 8v26a5 5 0 0 1-5 5H26a5 5 0 0 1-5-5V24l4-8z" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="24" y="29" width="16" height="16" rx="2" fill={accent} />
          <path d="M32 33v8M28 37h8" stroke={primary} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "gel":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <path d="M16 14h32l-4 32H20L16 14z" fill="#ffffff" stroke={primary} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="14" y="10" width="36" height="5" rx="2" fill={primary} />
          <rect x="26" y="46" width="12" height="8" rx="2" fill={primary} />
          <rect x="22" y="22" width="20" height="15" rx="2" fill={accent} />
          <path d="M32 26v7M28.5 29.5h7" stroke={primary} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "patch":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <g transform="rotate(-25 32 32)">
            <rect x="10" y="21" width="44" height="22" rx="11" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
            <rect x="22" y="24" width="20" height="16" rx="3" fill={accent} stroke={primary} strokeWidth="1.5" />
            <circle cx="16" cy="29" r="1.2" fill={primary} />
            <circle cx="16" cy="35" r="1.2" fill={primary} />
            <circle cx="48" cy="29" r="1.2" fill={primary} />
            <circle cx="48" cy="35" r="1.2" fill={primary} />
          </g>
        </svg>
      );
    case "lozenge":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="10" y="14" width="44" height="36" rx="8" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="14" y="18" width="36" height="28" rx="5" fill={accent} />
          <circle cx="24" cy="32" r="6" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <circle cx="40" cy="32" r="6" fill="#ffffff" stroke={primary} strokeWidth="2" />
          <circle cx="24" cy="32" r="2.2" fill={primary} />
          <circle cx="40" cy="32" r="2.2" fill={primary} />
        </svg>
      );
    case "spray":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <path d="M29 9h6l2 11H27l2-11z" fill={primary} />
          <rect x="21" y="20" width="22" height="5" rx="2" fill={primary} />
          <rect x="19" y="25" width="26" height="28" rx="6" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="23" y="31" width="18" height="15" rx="3" fill={accent} />
          <path d="M40 12l6-3M41 15l7 0" stroke={primary} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "bottle":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="24" y="9" width="16" height="7" rx="2" fill={primary} />
          <rect x="18" y="16" width="28" height="38" rx="6" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="22" y="25" width="20" height="20" rx="3" fill={accent} />
          <path d="M32 30v10M27 35h10" stroke={primary} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "sachet":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <rect x="16" y="10" width="32" height="44" rx="4" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <line x1="16" y1="17" x2="48" y2="17" stroke={primary} strokeWidth="2" strokeDasharray="3 2" />
          <rect x="20" y="22" width="24" height="24" rx="3" fill={accent} />
          <path d="M32 29v10M27 34h10" stroke={primary} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "ampoule":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <path d="M20 18c0-4 4-7 4-7h4s4 3 4 7v30a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V18z" fill="#ffffff" stroke={primary} strokeWidth="2.3" />
          <rect x="22" y="30" width="8" height="16" rx="2" fill={accent} />
          <path d="M36 18c0-4 4-7 4-7h4s4 3 4 7v30a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V18z" fill="#ffffff" stroke={primary} strokeWidth="2.3" />
          <rect x="38" y="30" width="8" height="16" rx="2" fill={accent} />
        </svg>
      );
    case "drops":
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
          <path d="M29 9l3-3 3 3v9h-6V9z" fill={primary} />
          <rect x="21" y="18" width="22" height="35" rx="7" fill="#ffffff" stroke={primary} strokeWidth="2.5" />
          <rect x="25" y="26" width="14" height="18" rx="3" fill={accent} />
          <path d="M32 30c-3 4-4 6-4 8a4 4 0 0 0 8 0c0-2-1-4-4-8z" fill={primary} />
        </svg>
      );
  }
}

interface DrugIllustrationProps {
  drugId?: string;
  drugName?: string;
  size?: "sm" | "md" | "lg";
  showFormLabel?: boolean;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-11 w-11 p-1.5 rounded-xl",
  md: "h-14 w-14 p-2 rounded-2xl",
  lg: "h-20 w-20 p-2.5 rounded-2xl",
};

export function DrugIllustration({
  drugId,
  drugName,
  size = "md",
  showFormLabel = false,
}: DrugIllustrationProps) {
  const profile = getDrugVisualProfile(drugId, drugName);

  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <div
        title={`Dạng bào chế: ${profile.formLabel}`}
        className={`flex items-center justify-center border shadow-2xs ${profile.bgClass} ${SIZE_CLASSES[size]}`}
      >
        {renderFormSvg(profile.form, profile.primary, profile.accent)}
      </div>
      {showFormLabel && (
        <span className="text-[10px] font-semibold text-slate-500">
          {profile.formLabel}
        </span>
      )}
    </div>
  );
}
