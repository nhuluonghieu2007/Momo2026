import { NextResponse } from "next/server";
import drugsData from "@/src/data/drugs.json";
import type {
  CartConflict,
  CartValidateRequest,
  CartValidateResponse,
  Drug,
} from "@/src/types/contract";

const ALL_DRUGS = drugsData as Drug[];
const DRUG_BY_ID = new Map<string, Drug>(ALL_DRUGS.map((d) => [d.id, d]));

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<CartValidateRequest> | null;

    if (!body || !Array.isArray(body.product_ids)) {
      return NextResponse.json(
        { error: "Thiếu danh sách product_ids hợp lệ." },
        { status: 400 }
      );
    }

    const uniqueIds = Array.from(
      new Set(
        body.product_ids.filter(
          (id): id is string => typeof id === "string" && id.trim().length > 0
        )
      )
    );

    const drugs = uniqueIds
      .map((id) => DRUG_BY_ID.get(id))
      .filter((d): d is Drug => Boolean(d));

    const byIngredient = new Map<
      string,
      { displayName: string; drugNames: Set<string> }
    >();

    for (const drug of drugs) {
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

    const response: CartValidateResponse = {
      is_safe: conflicts.length === 0,
      conflicts,
    };

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu yêu cầu không hợp lệ." },
      { status: 400 }
    );
  }
}
