import { NextResponse } from "next/server";
import drugsData from "@/src/data/drugs.json";
import { callQwenJson } from "@/src/lib/qwen-client";
import type { Drug } from "@/src/types/contract";

const ALL_DRUGS = drugsData as Drug[];
const DRUG_BY_ID = new Map<string, Drug>(ALL_DRUGS.map((d) => [d.id, d]));

export interface DrugDetailExplanation {
  overview: string;
  dosage_guide: string;
  precautions: string;
  interactions: string;
}

function buildFallbackDetail(drug: Drug): DrugDetailExplanation {
  const ingredients =
    drug.active_ingredients.length > 0
      ? drug.active_ingredients.join(", ")
      : "thành phần hỗ trợ OTC";

  return {
    overview: `${drug.name} thuộc ${drug.category.toLowerCase()}, chứa hoạt chất chính là ${ingredients}. Công dụng: ${drug.indication}`,
    dosage_guide:
      "Sử dụng đúng theo hướng dẫn trên bao bì hoặc toa hướng dẫn đi kèm. Không tự ý tăng liều vượt quá khuyến cáo trong ngày và chú ý khoảng cách giữa các lần dùng.",
    precautions:
      "Đọc kỹ hướng dẫn sử dụng trước khi dùng. Thận trọng nếu bạn có tiền sử dị ứng thuốc, bệnh gan/thận, đang mang thai, cho con bú hoặc dùng cho trẻ nhỏ.",
    interactions: `Tránh dùng đồng thời ${drug.name} với các sản phẩm khác có chứa cùng hoạt chất (${ingredients}) để phòng ngừa nguy cơ quá liều.`,
  };
}

export async function POST(request: Request) {
  let body: { drug_id?: unknown } | null = null;
  try {
    body = (await request.json()) as { drug_id?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }

  const drugId = typeof body?.drug_id === "string" ? body.drug_id.trim() : "";
  const drug = DRUG_BY_ID.get(drugId);
  if (!drug) {
    return NextResponse.json(
      { error: "Không tìm thấy thuốc trong danh mục OTC." },
      { status: 404 }
    );
  }

  const prompt = `Bạn là Trợ lý Dược sĩ AI tại Việt Nam. Hãy giải thích chi tiết, dễ hiểu bằng tiếng Việt về thuốc không kê đơn (OTC) sau đây cho khách hàng đang xem trong giỏ hàng:
- Tên thuốc: ${drug.name}
- Nhóm: ${drug.category}
- Hoạt chất: ${drug.active_ingredients.join(", ") || "Chưa rõ"}
- Chỉ định tóm tắt: ${drug.indication}

Yêu cầu:
- Trả lời chính xác theo kiến thức dược lý chuẩn, không bịa thông tin.
- Ngôn ngữ gần gũi, rõ ràng cho người không chuyên.
- Nhắc người dùng kiểm tra kỹ hoạt chất để tránh trùng lặp với các thuốc khác đang uống.

CHỈ TRẢ VỀ 1 OBJECT JSON HỢP LỆ THEO ĐÚNG CẤU TRÚC SAU:
{
  "overview": "Giải thích ngắn gọn công dụng chính và cơ chế tác dụng",
  "dosage_guide": "Hướng dẫn cách dùng và liều OTC tham khảo phổ biến",
  "precautions": "Các lưu ý an toàn, tác dụng phụ và đối tượng thận trọng",
  "interactions": "Cảnh báo tránh dùng chung với thuốc cùng hoạt chất"
}`;

  try {
    const parsed = await callQwenJson<Partial<DrugDetailExplanation>>({
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      timeoutMs: 15000,
    });

    if (
      parsed.overview &&
      parsed.dosage_guide &&
      parsed.precautions &&
      parsed.interactions
    ) {
      return NextResponse.json({
        overview: parsed.overview,
        dosage_guide: parsed.dosage_guide,
        precautions: parsed.precautions,
        interactions: parsed.interactions,
      } satisfies DrugDetailExplanation);
    }
  } catch {
    // Fall through to deterministic fallback
  }

  return NextResponse.json(buildFallbackDetail(drug));
}
