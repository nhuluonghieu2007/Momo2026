import type { CartConflict, Drug } from "@/src/types/contract";

export type PurchasePurposeOption =
  | "SAME_PERSON_SAME_COURSE"
  | "DIFFERENT_FAMILY_MEMBERS"
  | "FAMILY_MEDICINE_CABINET"
  | "OTHER";

export const PURCHASE_PURPOSE_OPTIONS: {
  id: PurchasePurposeOption;
  label: string;
}[] = [
  {
    id: "SAME_PERSON_SAME_COURSE",
    label: "Mua dùng chung cho 1 người trong cùng một đợt điều trị.",
  },
  {
    id: "DIFFERENT_FAMILY_MEMBERS",
    label: "Mua cho nhiều người khác nhau trong gia đình sử dụng.",
  },
  {
    id: "FAMILY_MEDICINE_CABINET",
    label: "Mua dự trữ cho tủ thuốc gia đình (không uống cùng lúc).",
  },
  {
    id: "OTHER",
    label: "Lý do khác",
  },
];

export interface ConflictEvaluationResult {
  decision: "ALLOW" | "REJECT";
  title: string;
  message: string;
  safety_note: string;
}

export function detectCartConflicts(drugs: Drug[]): CartConflict[] {
  const uniqueDrugs = Array.from(
    new Map(drugs.map((drug) => [drug.id, drug])).values()
  );

  const byIngredient = new Map<
    string,
    { displayName: string; drugNames: Set<string> }
  >();

  for (const drug of uniqueDrugs) {
    for (const rawIngredient of drug.active_ingredients) {
      const normalized = rawIngredient.trim().toLowerCase();
      if (!normalized) continue;

      const existing = byIngredient.get(normalized);
      if (existing) {
        existing.drugNames.add(drug.name);
      } else {
        byIngredient.set(normalized, {
          displayName: rawIngredient.trim(),
          drugNames: new Set([drug.name]),
        });
      }
    }
  }

  const conflicts: CartConflict[] = [];
  for (const entry of byIngredient.values()) {
    if (entry.drugNames.size >= 2) {
      const conflictingNames = Array.from(entry.drugNames);
      conflicts.push({
        severity: "HIGH",
        ingredient: entry.displayName,
        conflicting_drug_names: conflictingNames,
        message: `Cảnh báo nguy cơ quá liều: ${conflictingNames.join(" và ")} đều chứa cùng hoạt chất ${entry.displayName}. Không nên dùng đồng thời.`,
      });
    }
  }

  return conflicts;
}

export function buildConflictEvaluationPrompt(
  conflicts: CartConflict[],
  purposeOption: PurchasePurposeOption,
  customReason?: string
): string {
  const conflictSummary = conflicts
    .map(
      (c) =>
        `- Hoạt chất trùng: ${c.ingredient} (các thuốc: ${c.conflicting_drug_names.join(", ")})`
    )
    .join("\n");

  const selectedLabel =
    PURCHASE_PURPOSE_OPTIONS.find((opt) => opt.id === purposeOption)?.label ??
    purposeOption;

  const reasonText =
    purposeOption === "OTHER"
      ? `Lý do khác do khách nhập: "${customReason?.trim() || ""}"`
      : `Khách chọn: "${selectedLabel}"`;

  return `Bạn là Dược sĩ AI tại nhà thuốc OTC. Hãy đánh giá an toàn dược lý cho tình huống trùng lặp hoạt chất trong giỏ hàng sau đây:

DANH SÁCH THUỐC TRÙNG HOẠT CHẤT:
${conflictSummary}

MỤC ĐÍCH MUA HÀNG CỦA KHÁCH:
${reasonText}

QUY TẮC ĐÁNH GIÁ BẮT BUỘC:
1. Trường hợp A (decision: "ALLOW" - Cho phép mua):
   - Khi khách mua cho nhiều người khác nhau trong gia đình, mua dự trữ cho tủ thuốc (không uống cùng lúc), hoặc nhập lý do khác hợp lý thể hiện rõ KHÔNG uống gộp cùng 1 người cùng lúc (ví dụ: người lớn dùng viên nén, trẻ em dùng gói bột).
   - "title": Tiêu đề thân thiện xác nhận đủ điều kiện an toàn.
   - "message": Cảm ơn khách hàng đã hợp tác xác nhận thông tin để đảm bảo an toàn sức khỏe.
   - "safety_note": Bắt buộc có nội dung: "Lưu ý: Tuyệt đối không dùng đồng thời các thuốc chứa ${conflicts.map((c) => c.ingredient).join(", ")} cho cùng một người để tránh quá liều."

2. Trường hợp B (decision: "REJECT" - Từ chối thanh toán đồng thời):
   - Khi khách chọn "Mua dùng chung cho 1 người trong cùng một đợt điều trị" hoặc nhập lý do thể hiện ý định uống gộp / uống song song / tăng liều cho cùng 1 người.
   - "title": Tiêu đề nhẹ nhàng nhưng kiên quyết từ chối gộp đơn vì an toàn y tế.
   - "message": Giọng điệu nhẹ nhàng, lịch sự nhưng kiên quyết từ chối giao dịch gộp vì lý do an toàn y tế (cảnh báo nguy cơ ngộ độc/quá liều hoạt chất), đồng thời CẢM ƠN khách hàng đã thông cảm cho quy trình bảo vệ sức khỏe của hệ thống.
   - "safety_note": Gợi ý khách quay lại giỏ hàng bỏ bớt 1 sản phẩm trùng hoạt chất hoặc hỏi Dược sĩ AI để đổi sang thuốc khác hoạt chất.

Trả về JSON đúng schema yêu cầu bằng tiếng Việt tự nhiên, nhẹ nhàng.`;
}

const RISKY_CUSTOM_REASON_KEYWORDS = [
  "uống chung",
  "uống cùng",
  "uống gộp",
  "cùng lúc",
  "song song",
  "cả hai",
  "cả 2",
  "1 người",
  "một người",
  "cho mình",
  "tôi uống",
  "tăng liều",
  "cho nhanh khỏi",
  "uống thêm",
];

export function evaluateConflictFallback(
  conflicts: CartConflict[],
  purposeOption: PurchasePurposeOption,
  customReason?: string
): ConflictEvaluationResult {
  const ingredientList = conflicts.map((c) => c.ingredient).join(", ");
  const drugList = Array.from(
    new Set(conflicts.flatMap((c) => c.conflicting_drug_names))
  ).join(" và ");

  let isUnsafe = purposeOption === "SAME_PERSON_SAME_COURSE";

  if (purposeOption === "OTHER") {
    const lower = (customReason ?? "").toLowerCase();
    const mentionsDifferentPeople =
      lower.includes("nhiều người") ||
      lower.includes("khác nhau") ||
      lower.includes("trẻ em") ||
      lower.includes("người lớn") ||
      lower.includes("dự trữ") ||
      lower.includes("không uống cùng");
    if (
      !mentionsDifferentPeople &&
      RISKY_CUSTOM_REASON_KEYWORDS.some((kw) => lower.includes(kw))
    ) {
      isUnsafe = true;
    }
  }

  if (isUnsafe) {
    return {
      decision: "REJECT",
      title: "Chưa thể thanh toán đồng thời các thuốc trùng hoạt chất",
      message: `Để bảo vệ sức khỏe cho bạn, nhà thuốc xin phép từ chối thanh toán gộp ${drugList} vì đều chứa hoạt chất ${ingredientList}. Việc dùng song song cho một người có thể gây quá liều và ảnh hưởng đến gan/thận. Cảm ơn bạn đã thông cảm cho quy trình kiểm tra an toàn của hệ thống nhé.`,
      safety_note: `Bạn vui lòng quay lại giỏ hàng để bỏ bớt 1 sản phẩm chứa ${ingredientList}, hoặc nhắn Dược sĩ AI gợi ý thuốc thay thế khác hoạt chất.`,
    };
  }

  return {
    decision: "ALLOW",
    title: "Xác nhận an toàn thành công",
    message:
      "Cảm ơn bạn đã hợp tác xác nhận thông tin để đảm bảo an toàn sức khỏe! Bạn có thể tiếp tục hoàn tất thanh toán đơn hàng này.",
    safety_note: `Lưu ý: Tuyệt đối không dùng đồng thời các thuốc chứa ${ingredientList} cho cùng một người để tránh quá liều.`,
  };
}
