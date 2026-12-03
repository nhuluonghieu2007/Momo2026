import { NextResponse } from "next/server";
import drugsData from "@/src/data/drugs.json";
import type {
  CheckoutRequest,
  CheckoutResponse,
  Drug,
  MedicationScheduleItem,
} from "@/src/types/contract";

const ALL_DRUGS = drugsData as Drug[];
const DRUG_BY_ID = new Map<string, Drug>(ALL_DRUGS.map((d) => [d.id, d]));

const SCHEDULE_SLOTS: {
  period: MedicationScheduleItem["period"];
  time: string;
}[] = [
  { period: "Sáng", time: "08:00" },
  { period: "Trưa", time: "12:00" },
  { period: "Tối", time: "20:00" },
];

function inferDosage(drug: Drug): string {
  const lowerName = drug.name.toLowerCase();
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

function buildScheduleNote(
  drug: Drug,
  period: MedicationScheduleItem["period"]
): string {
  const timingHint =
    period === "Sáng"
      ? "Uống sau ăn sáng 30 phút"
      : period === "Trưa"
        ? "Uống sau ăn trưa 30 phút"
        : "Uống buổi tối sau ăn";

  return `${timingHint} — ${drug.indication}`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CheckoutRequest> | null;

    if (!body || !Array.isArray(body.product_ids) || body.product_ids.length === 0) {
      return NextResponse.json(
        { error: "Giỏ hàng trống hoặc danh sách product_ids không hợp lệ." },
        { status: 400 }
      );
    }

    const validDrugs = body.product_ids
      .filter((id): id is string => typeof id === "string")
      .map((id) => DRUG_BY_ID.get(id))
      .filter((d): d is Drug => Boolean(d));

    if (validDrugs.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy thuốc hợp lệ trong danh mục." },
        { status: 400 }
      );
    }

    const total_amount = validDrugs.reduce((sum, drug) => sum + drug.price, 0);

    const uniqueDrugs = Array.from(
      new Map(validDrugs.map((drug) => [drug.id, drug])).values()
    );

    const schedule: MedicationScheduleItem[] = uniqueDrugs.map((drug, idx) => {
      const slot = SCHEDULE_SLOTS[idx % SCHEDULE_SLOTS.length];
      return {
        time: slot.time,
        period: slot.period,
        drug_name: drug.name,
        dosage: inferDosage(drug),
        note: buildScheduleNote(drug, slot.period),
      };
    });

    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const response: CheckoutResponse = {
      order_id: `MOMO-${randomDigits}`,
      total_amount,
      schedule,
    };

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu thanh toán không hợp lệ." },
      { status: 400 }
    );
  }
}
