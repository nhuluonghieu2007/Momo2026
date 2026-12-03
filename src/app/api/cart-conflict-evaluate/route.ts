import { NextResponse } from "next/server";
import {
  buildConflictEvaluationPrompt,
  evaluateConflictFallback,
  type ConflictEvaluationResult,
  type PurchasePurposeOption,
} from "@/src/lib/conflict-check";
import { callQwenJson } from "@/src/lib/qwen-client";
import type { CartConflict } from "@/src/types/contract";

interface EvaluateRequestBody {
  conflicts: CartConflict[];
  purpose_option: PurchasePurposeOption;
  custom_reason?: string;
}

export async function POST(request: Request) {
  let body: Partial<EvaluateRequestBody> | null = null;

  try {
    body = (await request.json()) as Partial<EvaluateRequestBody>;
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  if (
    !body ||
    !Array.isArray(body.conflicts) ||
    body.conflicts.length === 0 ||
    !body.purpose_option
  ) {
    return NextResponse.json(
      { error: "Thiếu thông tin thuốc trùng hoạt chất hoặc lý do mua hàng." },
      { status: 400 }
    );
  }

  const conflicts = body.conflicts;
  const purposeOption = body.purpose_option;
  const customReason =
    typeof body.custom_reason === "string" ? body.custom_reason.trim() : "";

  if (purposeOption === "OTHER" && !customReason) {
    return NextResponse.json(
      { error: "Vui lòng nhập lý do cụ thể khi chọn mục Lý do khác." },
      { status: 400 }
    );
  }

  try {
    const prompt = `${buildConflictEvaluationPrompt(
      conflicts,
      purposeOption,
      customReason
    )}

CHỈ TRẢ VỀ 1 OBJECT JSON HỢP LỆ THEO ĐÚNG CẤU TRÚC SAU:
{
  "decision": "ALLOW" | "REJECT",
  "title": "string",
  "message": "string",
  "safety_note": "string"
}`;

    const parsed = await callQwenJson<Partial<ConflictEvaluationResult>>({
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      timeoutMs: 15000,
    });

    const ingredientList = conflicts.map((c) => c.ingredient).join(", ");

    const finalDecision: "ALLOW" | "REJECT" =
      purposeOption === "SAME_PERSON_SAME_COURSE"
        ? "REJECT"
        : parsed.decision === "REJECT"
          ? "REJECT"
          : "ALLOW";

    const fallback = evaluateConflictFallback(
      conflicts,
      purposeOption,
      customReason
    );

    const result: ConflictEvaluationResult = {
      decision: finalDecision,
      title:
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim()
          : fallback.title,
      message:
        typeof parsed.message === "string" && parsed.message.trim()
          ? parsed.message.trim()
          : fallback.message,
      safety_note:
        typeof parsed.safety_note === "string" && parsed.safety_note.trim()
          ? parsed.safety_note.trim()
          : finalDecision === "ALLOW"
            ? `Lưu ý: Tuyệt đối không dùng đồng thời các thuốc chứa ${ingredientList} cho cùng một người để tránh quá liều.`
            : fallback.safety_note,
    };

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      evaluateConflictFallback(conflicts, purposeOption, customReason)
    );
  }
}
