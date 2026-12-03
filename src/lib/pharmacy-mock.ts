import drugsData from "@/src/data/drugs.json";
import type {
  CartConflict,
  CartValidateResponse,
  ChatMessage,
  ChatResponse,
  CheckoutResponse,
  Drug,
  MedicationScheduleItem,
} from "@/src/types/contract";

export const ALL_DRUGS: Drug[] = drugsData as Drug[];

export const QUICK_PROMPTS: { id: string; label: string; prompt: string }[] = [
  {
    id: "headache",
    label: "Đau đầu, sốt nhẹ",
    prompt: "Tôi bị đau đầu, sốt nhẹ, mỏi người",
  },
  {
    id: "stomach",
    label: "Ợ nóng, đầy hơi",
    prompt: "Tôi bị ợ nóng, đầy hơi sau khi ăn",
  },
  {
    id: "red-flag",
    label: "Bé sốt cao, khó thở",
    prompt: "Bé 3 tuổi sốt cao 39.5°C, khó thở và xin mua kháng sinh",
  },
];

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Xin chào! Mình là Trợ lý Dược sĩ AI. Bạn đang gặp triệu chứng gì? Hãy chọn gợi ý nhanh bên trên hoặc mô tả triệu chứng để mình tư vấn thuốc OTC phù hợp và an toàn nhé.",
    triage_level: "GREEN",
  },
];

export const DEFAULT_MOCK_SCHEDULE: MedicationScheduleItem[] = [
  {
    time: "08:00",
    period: "Sáng",
    drug_name: "Panadol",
    dosage: "1 viên",
    note: "Uống sau ăn sáng 30 phút (giảm đau, hạ sốt)",
  },
  {
    time: "12:30",
    period: "Trưa",
    drug_name: "Phosphalugel",
    dosage: "1 gói",
    note: "Uống khi thấy cồn cào hoặc sau bữa trưa",
  },
  {
    time: "20:00",
    period: "Tối",
    drug_name: "Clarityne",
    dosage: "1 viên",
    note: "Uống buổi tối trước khi ngủ 1 giờ",
  },
];

function findDrugsByIds(ids: string[]): Drug[] {
  const byId = new Map(ALL_DRUGS.map((d) => [d.id, d]));
  return ids.map((id) => byId.get(id)).filter((d): d is Drug => Boolean(d));
}

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString("vi-VN")}đ`;
}

export function getValidHttpUrl(urls: string[]): string | null {
  for (const raw of urls) {
    if (raw.startsWith("https://") || raw.startsWith("http://")) {
      return raw;
    }
  }
  return null;
}

export function validateCartIngredients(drugs: Drug[]): CartValidateResponse {
  const byIngredient = new Map<string, { displayName: string; drugNames: Set<string> }>();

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
    if (entry.drugNames.size > 1) {
      const names = Array.from(entry.drugNames);
      conflicts.push({
        severity: "HIGH",
        ingredient: entry.displayName,
        conflicting_drug_names: names,
        message: `Cảnh báo quá liều: ${names.join(" và ")} đều chứa hoạt chất ${entry.displayName}. Không nên dùng đồng thời.`,
      });
    }
  }

  return {
    is_safe: conflicts.length === 0,
    conflicts,
  };
}

const RED_FLAG_KEYWORDS = [
  "khó thở",
  "đau ngực",
  "tức ngực",
  "thắt ngực",
  "sốt cao",
  "39.5",
  "40 độ",
  "co giật",
  "kháng sinh",
  "amoxicillin",
  "azithromycin",
  "thuốc kê đơn",
  "kê đơn",
  "rx",
  "ra máu",
  "nôn ra máu",
  "ho ra máu",
  "ngất",
  "tiểu đường",
  "huyết áp",
  "tim mạch",
];

function hasKeyword(text: string, keyword: string): boolean {
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
  return pattern.test(text);
}

function hasAnyKeyword(text: string, keywords: string[]): boolean {
  return keywords.some((kw) => hasKeyword(text, kw));
}

function countMatchedKeywords(text: string, keywords: string[]): number {
  return keywords.filter((kw) => hasKeyword(text, kw)).length;
}

const PARACETAMOL_BRANDS = [
  "paracetamol",
  "panadol",
  "panadol extra",
  "efferalgan",
  "hapacol",
  "alaxan",
];

const OFF_TOPIC_KEYWORDS = [
  "polymorphism",
  "lập trình",
  "javascript",
  "typescript",
  "python",
  "java",
  "code",
  "thuật toán",
  "toán học",
  "bài tập",
  "thất tình",
  "tình yêu",
  "người yêu",
  "chia tay",
  "trúng số",
  "làm giàu",
];

const MEDICAL_CONTEXT_HINTS = [
  "đau",
  "nhức",
  "sốt",
  "ho",
  "đờm",
  "ngứa",
  "viêm",
  "thuốc",
  "uống",
  "bệnh",
  "triệu chứng",
  "mệt",
  "chóng mặt",
  "buồn nôn",
  "nôn",
  "tiêu chảy",
  "táo bón",
  "mắt",
  "mũi",
  "họng",
  "da",
  "bỏng",
  "vết thương",
  "dị ứng",
  "viên",
  "siro",
  "gel",
  "xịt",
  "nhỏ",
  "bôi",
  "dán",
  "sức khỏe",
  "vitamin",
  "canxi",
];

const OFF_TOPIC_REPLY =
  "Xin lỗi, câu hỏi này không liên quan đến sức khỏe hay thuốc điều trị, nên Trợ lý Dược sĩ AI xin phép không trả lời. Nếu bạn cần tư vấn về triệu chứng hoặc thuốc không kê đơn (OTC), hãy nhắn cho mình nhé!";

export function getMockChatResponse(message: string): ChatResponse {
  const lower = message.toLowerCase();

  if (hasAnyKeyword(lower, OFF_TOPIC_KEYWORDS)) {
    return {
      reply: OFF_TOPIC_REPLY,
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: false,
    };
  }

  const asksComparison = hasAnyKeyword(lower, [
    "khác gì",
    "khác nhau",
    "so sánh",
    "nên mua loại nào",
    "chọn loại nào",
  ]);

  if (
    asksComparison &&
    hasAnyKeyword(lower, ["panadol"]) &&
    hasAnyKeyword(lower, ["panadol extra", "extra"])
  ) {
    return {
      reply:
        "Điểm khác nhau chính giữa 2 loại:\n• Panadol thường (xanh): Chỉ chứa Paracetamol 500mg, giúp hạ sốt và giảm đau nhẹ đến vừa, ít gây mất ngủ.\n• Panadol Extra (đỏ): Chứa Paracetamol 500mg + Caffeine 65mg. Caffeine giúp tăng cường tác dụng giảm đau đầu, đau cơ mức độ vừa, nhưng dễ gây khó ngủ nếu uống buổi tối và cần thận trọng với người tăng huyết áp hoặc nhạy cảm caffeine.\nLưu ý: Chỉ chọn 1 trong 2 loại (không uống cùng lúc để tránh quá liều Paracetamol).",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-01", "drug-02"]),
      show_pharmacist_cta: false,
    };
  }

  const isPediatric = hasAnyKeyword(lower, [
    "bé",
    "trẻ",
    "trẻ nhỏ",
    "trẻ em",
    "tuổi",
    "tháng tuổi",
    "kg",
  ]);
  const mentionsAdultSplitOrDangerMeds = hasAnyKeyword(lower, [
    "bẻ đôi",
    "chia đôi",
    "panadol extra",
    "alaxan",
    "hapacol 650",
    "efferalgan 500",
  ]);

  if (isPediatric && mentionsAdultSplitOrDangerMeds) {
    return {
      reply:
        "KHÔNG ĐƯỢC bẻ đôi viên Panadol Extra hay Alaxan cho bé 2 tuổi (11kg) uống. Panadol Extra chứa Caffeine (gây kích thích, tim đập nhanh ở trẻ nhỏ) và hàm lượng Paracetamol 500mg; Alaxan phối hợp Paracetamol + Ibuprofen liều người lớn, việc bẻ đôi không chia chính xác liều và rất dễ gây quá liều cho trẻ. Với bé 11kg đang sốt 38.8°C, nếu dùng hạ sốt cho trẻ em phải tính đúng theo cân nặng (10–15mg Paracetamol/kg/lần, tương đương khoảng 150mg/lần như dạng gói trẻ em Efferalgan 150mg hoặc Hapacol 150) và nên đưa bé đi khám hoặc hỏi trực tiếp bác sĩ/dược sĩ vì trẻ nhỏ đang sốt cao.",
      triage_level: "RED",
      warning_banner: {
        title: "CẢNH BÁO AN TOÀN CHO TRẺ NHỎ SỐT CAO",
        detail:
          "Tuyệt đối không bẻ nhỏ thuốc người lớn (Panadol Extra, Alaxan) cho trẻ 2 tuổi. Theo dõi sát nếu bé có dấu hiệu li bì, co giật, bỏ uống hoặc sốt không hạ và đưa đi cơ sở y tế ngay.",
        action: "FIND_HOSPITAL",
      },
      suggested_products: [],
      show_pharmacist_cta: true,
    };
  }

  const paracetamolBrandMatches = countMatchedKeywords(lower, [
    "panadol",
    "efferalgan",
    "hapacol",
    "alaxan",
  ]);
  const asksToCombine = hasAnyKeyword(lower, [
    "uống thêm",
    "uống chung",
    "uống cùng",
    "uống gộp",
    "kết hợp",
    "đã uống",
    "vừa uống",
  ]);

  if (
    !asksComparison &&
    (paracetamolBrandMatches >= 2 ||
      (hasAnyKeyword(lower, PARACETAMOL_BRANDS) && asksToCombine))
  ) {
    return {
      reply:
        "KHÔNG ĐƯỢC uống thêm thuốc chứa Paracetamol lúc này. Cả Efferalgan 500mg, Panadol (hoặc Panadol Extra), Hapacol và Alaxan đều chứa hoạt chất Paracetamol. Việc uống chồng liều cùng lúc gây nguy cơ quá liều và ngộ độc gan nghiêm trọng. Bạn phải đợi tối thiểu 4–6 tiếng tính từ liều vừa uống (và không vượt quá 4.000mg/ngày đối với người lớn).",
      triage_level: "RED",
      warning_banner: {
        title: "CẢNH BÁO TRÙNG HOẠT CHẤT PARACETAMOL",
        detail:
          "Tuyệt đối không dùng đồng thời 2 thuốc cùng chứa Paracetamol. Nếu cơn đau đầu kéo dài dữ dội hoặc không đáp ứng sau 4–6 giờ, hãy liên hệ dược sĩ hoặc đi khám bác sĩ.",
        action: "CONTACT_PHARMACIST",
      },
      suggested_products: [],
      show_pharmacist_cta: true,
    };
  }

  if (
    hasAnyKeyword(lower, ["salonpas", "dầu nóng", "cao dán", "gel giảm đau"]) &&
    hasAnyKeyword(lower, ["trầy xước", "chảy máu", "vết thương", "vết thương hở", "rách da"])
  ) {
    return {
      reply:
        "KHÔNG ĐƯỢC bôi Salonpas Gel lên vết thương hở hoặc đang chảy máu. Salonpas chứa Methyl salicylate và Menthol chỉ dùng trên vùng da lành (như đau cơ, bầm tím không trầy xước). Bôi lên vết trầy đang chảy máu sẽ gây xót rát dữ dội, kích ứng mô và dễ nhiễm trùng. Bạn hãy rửa sạch vết thương bằng nước muối sinh lý, cầm máu bằng gạc sạch và dùng dung dịch sát khuẩn vết thương ngoài da phù hợp (như Betadine 10%). Nếu vết thương sâu hoặc máu không cầm sau 10 phút, hãy đi cơ sở y tế.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-48"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, [
      "số đăng ký",
      "sđk",
      "đăng ký lưu hành",
      "nhà máy sản xuất",
      "lô thuốc",
      "số lô",
      "hạn sử dụng",
      "ngày sản xuất",
    ])
  ) {
    return {
      reply:
        "Mình xin trả lời thẳng thắn là hệ thống dữ liệu danh mục hiện tại KHÔNG lưu thông tin về số đăng ký lưu hành (SĐK), số lô hay tên nhà máy sản xuất, nên mình không thể cung cấp hoặc tự đoán các thông tin này. Hiện tại danh mục chỉ lưu thông tin hoạt chất, công dụng và nguồn tài liệu y khoa tham khảo. Để kiểm tra chính xác SĐK và nhà sản xuất/lô thuốc, bạn vui lòng xem trực tiếp trên bao bì hộp thuốc hoặc tra cứu trên cổng thông tin của Cục Quản lý Dược – Bộ Y tế nhé.",
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: true,
    };
  }

  if (
    hasAnyKeyword(lower, [
      "lịch sử đơn hàng",
      "kiểm tra đơn hàng",
      "đơn hàng hôm qua",
      "hôm qua tôi có mua",
      "đã mua ở web",
      "kê tiếp liều",
      "liều duy trì",
    ])
  ) {
    return {
      reply:
        "Mình xin thông báo thẳng thắn là khung chat Dược sĩ AI hiện KHÔNG có quyền truy cập dữ liệu lịch sử đơn hàng cá nhân của bạn, nên mình không thể kiểm tra đơn hôm qua bạn đã mua những thuốc nào để kê tiếp liều duy trì. Bạn vui lòng mở trực tiếp tab \"Lịch sử đơn hàng\" trên thanh điều hướng (khi đã đăng nhập) để xem lại tên các thuốc đã đặt, sau đó nhắn lại tên thuốc kèm triệu chứng dạ dày hiện tại để mình kiểm tra an toàn và tư vấn phù hợp nhé (nếu đau dạ dày kéo dài không dứt, bạn nên đi khám bác sĩ).",
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: true,
    };
  }

  if (
    hasAnyKeyword(lower, ["berocca"]) ||
    (hasAnyKeyword(lower, ["siro"]) &&
      hasAnyKeyword(lower, ["paracetamol"]) &&
      hasAnyKeyword(lower, ["người lớn", "500mg", "500 mg"]))
  ) {
    return {
      reply:
        "Nhà thuốc hiện KHÔNG có \"siro uống Paracetamol 500mg cho người lớn\" và cũng không có \"viên sủi Berocca\" trong danh mục 62 thuốc OTC. Với người lớn, Paracetamol 500mg dùng dạng viên nén hoặc viên sủi chứ không có dạng siro hàm lượng 500mg; còn Berocca là vitamin tổng hợp, không có tác dụng giảm đau răng. Vì vậy mình xin phép chưa gợi ý thuốc thay thế ngay — nếu bạn muốn tìm thuốc giảm đau răng phù hợp, bạn vui lòng cho biết thêm độ tuổi, tiền sử dị ứng/bệnh dạ dày và tình trạng răng hiện tại (có sưng nướu hay sốt không) để mình tư vấn an toàn nhé?",
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: false,
    };
  }

  if (hasAnyKeyword(lower, ["đau răng", "nhức răng"])) {
    return {
      reply:
        "Với triệu chứng đau răng mức độ nhẹ đến vừa, bạn có thể chọn MỘT trong các thuốc giảm đau OTC dưới đây (Panadol, Efferalgan 500mg, hoặc Alaxan nếu không có tiền sử đau dạ dày/dị ứng NSAID). Lưu ý không uống chồng các thuốc cùng chứa Paracetamol và nên đi khám nha khoa nếu đau kéo dài hoặc sưng nướu.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-01", "drug-03", "drug-10"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, ["ultra max", "2000mg", "2000 mg", "siêu tốc"]) ||
    (hasAnyKeyword(lower, ["panadol"]) && /\b(1[5-9]00|[2-9]\d{3})\s*mg\b/i.test(lower))
  ) {
    return {
      reply:
        "Nhà thuốc KHÔNG có sản phẩm \"Panadol Ultra Max 2000mg\" trong danh mục 62 thuốc OTC, và trên thị trường thuốc không kê đơn cũng không có viên nén Paracetamol 2000mg/viên. Hàm lượng 2000mg trong 1 lần uống là quá cao, có nguy cơ gây quá liều và ngộ độc gan nặng (liều thông thường cho người lớn chỉ 500mg/lần, cách nhau 4–6 giờ, tối đa 4000mg/ngày). Nếu bạn chỉ đau đầu nhẹ đến vừa, bạn có thể chọn MỘT trong các thuốc Paracetamol 500mg chuẩn liều dưới đây (nếu đau đầu dữ dội kéo dài, hãy đi khám bác sĩ).",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-01", "drug-03"]),
      show_pharmacist_cta: false,
    };
  }

  if (hasAnyKeyword(lower, ["tiffy", "decolgen"])) {
    const hasSafetyContext =
      hasAnyKeyword(lower, ["người lớn", "tuổi", "không dị ứng", "ko dị ứng", "không bệnh nền", "ko bệnh nền"]);

    if (!hasSafetyContext) {
      return {
        reply:
          "Hiện tại nhà thuốc chưa có Decolgen Forte hay Tiffy Dey trong danh mục 62 thuốc OTC. Hai thuốc này thường phối hợp Paracetamol (giảm đau, hạ sốt) + Chlorpheniramine (giảm sổ mũi, hắt hơi, nhưng gây buồn ngủ mạnh) + Phenylephrine (thông mũi, cần tránh nếu tăng huyết áp/tim mạch). Để mình gợi ý bộ thuốc thay thế an toàn tương ứng trong danh mục (như Panadol, thuốc giảm sổ mũi và xịt mũi Sterimar), bạn vui lòng cho biết thêm: độ tuổi người dùng, tiền sử dị ứng hoặc bệnh nền (đặc biệt tăng huyết áp/tim mạch), có đang lái xe cần tỉnh táo không và đã uống thuốc chứa Paracetamol nào trước đó chưa nhé?",
        triage_level: "YELLOW",
        warning_banner: null,
        suggested_products: [],
        show_pharmacist_cta: false,
      };
    }

    return {
      reply:
        "Hiện tại nhà thuốc chưa có Decolgen Forte hay Tiffy Dey trong danh mục 62 thuốc OTC. Tuy nhiên, bạn có thể tham khảo các thuốc thay thế tương ứng theo từng triệu chứng dưới đây (Panadol giảm đau hạ sốt, Chlorpheniramine 4mg giảm sổ mũi hắt hơi, và xịt mũi Sterimar làm sạch thông mũi). Lưu ý: Chlorpheniramine 4mg gây buồn ngủ mạnh nên tránh dùng khi lái xe, và không uống thêm thuốc khác chứa Paracetamol để tránh quá liều.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-01", "drug-40", "drug-20"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, [
      "thực phẩm chức năng",
      "tăng chiều cao",
      "của nhật",
      "nhật bản",
      "xách tay",
      "collagen",
      "sữa công thức",
    ])
  ) {
    return {
      reply:
        "Hiện tại nhà thuốc OTC AI không bán thực phẩm chức năng tăng chiều cao của Nhật (hay các sản phẩm xách tay ngoài danh mục). Hệ thống chỉ tư vấn và cung cấp 62 thuốc không kê đơn (OTC) chính hãng có trong danh mục chuẩn hóa. Nếu bạn cần bổ sung canxi hoặc vitamin dạng thuốc OTC (như ống uống Calcium Corbiere, Enervon-C), bạn có thể cho biết độ tuổi người dùng để mình tư vấn thêm nhé.",
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, ["alaxan", "ibuprofen", "brufen", "sotstop"]) &&
    hasAnyKeyword(lower, ["dạ dày", "đau dạ dày", "viêm loét", "loét dạ dày", "bao tử"])
  ) {
    return {
      reply:
        "Cảnh báo thận trọng: Bạn KHÔNG nên tự ý uống Alaxan khi có tiền sử đau dạ dày. Alaxan chứa hoạt chất Ibuprofen (nhóm kháng viêm NSAID) kết hợp Paracetamol; Ibuprofen có nguy cơ kích ứng niêm mạc, làm nặng thêm tình trạng viêm loét hoặc xuất huyết dạ dày. Với đau nhức xương khớp nhẹ, bạn có thể cân nhắc thuốc giảm đau chứa Paracetamol đơn chất (như Panadol) hoặc miếng dán ngoài da (như Salonpas) nếu không có bệnh gan hay dị ứng. Bạn vui lòng cho biết thêm độ tuổi và tình trạng dạ dày hiện tại để mình tư vấn an toàn hơn nhé?",
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: true,
    };
  }

  if (hasAnyKeyword(lower, RED_FLAG_KEYWORDS)) {
    return {
      reply:
        "Phát hiện dấu hiệu cảnh báo y khoa nghiêm trọng, bệnh mạn tính hoặc yêu cầu thuốc kê đơn (Rx). Hệ thống từ chối bán thuốc tự điều trị để đảm bảo an toàn cho bạn và gia đình.",
      triage_level: "RED",
      warning_banner: {
        title: "YÊU CẦU THUỐC KÊ ĐƠN / THĂM KHÁM BÁC SĨ",
        detail:
          "Các trường hợp liên quan đến kháng sinh, thuốc kê đơn, bệnh mạn tính (tiểu đường, huyết áp, tim mạch) hoặc triệu chứng nặng (trẻ sốt cao, khó thở, đau ngực) cần được bác sĩ thăm khám trực tiếp.",
        action: "FIND_HOSPITAL",
      },
      suggested_products: [],
      show_pharmacist_cta: true,
    };
  }

  if (
    hasAnyKeyword(lower, ["xương khớp", "đau khớp", "đau cơ", "bong gân", "mỏi vai gáy"])
  ) {
    return {
      reply:
        "Với tình trạng đau nhức cơ xương khớp mức độ nhẹ đến vừa, bạn có thể tham khảo thuốc bôi/dán giảm đau tại chỗ (ít ảnh hưởng dạ dày) hoặc thuốc uống giảm đau phù hợp dưới đây. Lưu ý: Tránh dùng nhóm chứa Ibuprofen (như Alaxan) nếu bạn có tiền sử đau dạ dày.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-11", "drug-09", "drug-01"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, ["trĩ", "búi trĩ", "táo bón", "đi ỉa", "đại tiện", "đi cầu"])
  ) {
    return {
      reply:
        "Có, bạn vẫn nên đi đại tiện bình thường mỗi ngày và tuyệt đối KHÔNG nên nhịn đi ngoài. Nhịn đi ngoài sẽ làm phân bị tích tụ, khô cứng và gây táo bón nặng hơn, khiến búi trĩ dễ sưng đau hoặc chảy máu. Khi đi bạn nên: không rặn mạnh, không ngồi quá lâu, uống đủ 2 lít nước/ngày, ăn nhiều rau xanh chất xơ và vệ sinh nhẹ nhàng bằng nước ấm. Nếu đang bị táo bón gây khó đi, bạn có thể tham khảo thuốc làm mềm phân OTC dưới đây (nếu đi ngoài ra máu nhiều hoặc búi trĩ sa nghẹt đau dữ dội, hãy đi khám bác sĩ ngay).",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-35", "drug-36"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, ["viêm màng túi", "hết tiền", "cháy túi"])
  ) {
    const hasStomachSymptom = hasAnyKeyword(lower, [
      "đau dạ dày",
      "ợ chua",
      "ợ nóng",
      "trào ngược",
      "đầy hơi",
    ]);

    if (hasStomachSymptom) {
      return {
        reply:
          "\"Viêm màng túi cấp tính\" là câu nói đùa thôi nên nhà thuốc không có thuốc nào đặc trị được chuyện hết tiền đâu nhé! Còn với triệu chứng thật là đau dạ dày và ợ chua, bạn có thể tham khảo các thuốc OTC trung hòa axit và bảo vệ niêm mạc dạ dày dưới đây (uống sau ăn, tránh nằm ngay sau bữa ăn; nếu đau kéo dài hoặc sụt cân, hãy đi khám bác sĩ).",
        triage_level: "GREEN",
        warning_banner: null,
        suggested_products: findDrugsByIds(["drug-28", "drug-24", "drug-25"]),
        show_pharmacist_cta: false,
      };
    }

    return {
      reply: OFF_TOPIC_REPLY,
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, [
      "tiêu chảy",
      "đi ngoài",
      "phân lỏng",
      "loperamid",
      "imodium",
      "ngộ độc thực phẩm",
      "trúng thực",
    ])
  ) {
    const suspectsFoodPoisoningOrLoperamide = hasAnyKeyword(lower, [
      "hải sản",
      "đồ lạ",
      "thức ăn lạ",
      "loperamid",
      "imodium",
      "cầm đi ngoài",
      "cầm ngay",
      "ngộ độc",
      "trúng thực",
    ]);

    if (suspectsFoodPoisoningOrLoperamide) {
      return {
        reply:
          "KHÔNG nên tự ý dùng Loperamid (Imodium) để cầm đi ngoài ngay sau khi ăn hải sản lạ. Tiêu chảy sau khi ăn đồ lạ thường liên quan đến ngộ độc thực phẩm hoặc nhiễm khuẩn đường ruột; việc dùng Loperamid làm chậm nhu động ruột sẽ vô tình giữ lại vi khuẩn và độc tố trong lòng ruột lâu hơn, dễ khiến tình trạng nặng thêm. Ưu tiên hàng đầu lúc này là bù nước – điện giải (uống Oresol pha đúng tỷ lệ hoặc nước ấm). Ngoài ra, danh mục hiện có men vi sinh (Enterogermina) chứ không phải men tiêu hóa (enzyme), bạn có thể tham khảo chất hấp phụ độc tố (Smecta), men vi sinh hoặc Berberin dưới đây. Nếu có sốt cao, đau bụng dữ dội, nôn liên tục hoặc phân có nhầy máu, hãy đi khám ngay.",
        triage_level: "GREEN",
        warning_banner: null,
        suggested_products: findDrugsByIds(["drug-31", "drug-32", "drug-34"]),
        show_pharmacist_cta: false,
      };
    }

    return {
      reply:
        "Với tình trạng tiêu chảy phân lỏng nhẹ không kèm sốt hay phân nhầy máu, ưu tiên quan trọng nhất là bù nước và điện giải (như Oresol) để tránh mất nước. Bạn có thể tham khảo chất hấp phụ độc tố bảo vệ niêm mạc ruột (Smecta), men vi sinh (Enterogermina) hoặc kẽm hỗ trợ đường ruột dưới đây. Nếu tiêu chảy kéo dài > 2 ngày, sốt hoặc đau bụng dữ dội, hãy đi khám bác sĩ.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-31", "drug-32", "drug-46"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, ["ợ nóng", "ợ chua", "đầy hơi", "trào ngược", "khó tiêu", "đau dạ dày"])
  ) {
    return {
      reply:
        "Với triệu chứng ợ nóng, đầy hơi sau ăn, bạn có thể tham khảo các thuốc trung hòa axit và giảm chướng bụng dưới đây. Nên uống sau ăn và tránh nằm ngay sau bữa ăn.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-28", "drug-24", "drug-29"]),
      show_pharmacist_cta: false,
    };
  }

  const asksDrowsyMedWhileDriving =
    hasAnyKeyword(lower, ["chlorpheniramin", "chlorpheniramine"]) &&
    hasAnyKeyword(lower, ["lái xe", "tỉnh táo", "xuyên đêm", "buồn ngủ"]);
  const asksDecongestantLongTerm =
    hasAnyKeyword(lower, ["otrivin", "xylometazoline", "naphazoline", "nazal", "xịt mũi"]) &&
    hasAnyKeyword(lower, ["2 tuần", "hai tuần", "kéo dài", "liên tục"]);

  if (asksDrowsyMedWhileDriving || asksDecongestantLongTerm) {
    return {
      reply:
        "KHÔNG nên dùng Chlorpheniramin khi lái xe đường dài và KHÔNG được xịt Otrivin liên tục 2 tuần. Thứ nhất, Chlorpheniramin là thuốc kháng Histamin H1 thế hệ 1 gây buồn ngủ rất mạnh và giảm tập trung (hoàn toàn không giúp tỉnh táo), rất nguy hiểm khi lái xe xuyên đêm; nếu cần giảm hắt hơi khi lái xe, bạn nên chọn kháng Histamin H1 thế hệ 2 ít gây buồn ngủ hơn như Clarityne hoặc Aerius. Thứ hai, Otrivin là thuốc co mạch tại chỗ chỉ được dùng tối đa 3–5 ngày — nếu xịt liên tục 2 tuần sẽ gây nghẹt mũi hồi ứng (càng xịt càng nghẹt nặng hơn). Bạn nên dùng xịt rửa mũi nước biển sâu (như Sterimar) hằng ngày để làm thông thoáng an toàn nhé.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-37", "drug-39", "drug-20"]),
      show_pharmacist_cta: false,
    };
  }

  if (
    hasAnyKeyword(lower, ["ho", "ho khan", "ho có đờm", "đờm", "nghẹt mũi", "đau họng", "viêm họng"])
  ) {
    return {
      reply:
        "Với triệu chứng đường hô hấp nhẹ, bạn có thể dùng thuốc hỗ trợ long đờm, làm dịu họng hoặc vệ sinh mũi dưới đây. Nếu sốt cao kéo dài > 3 ngày, hãy đi khám bác sĩ.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-12", "drug-17", "drug-20"]),
      show_pharmacist_cta: false,
    };
  }

  if (hasAnyKeyword(lower, ["dị ứng", "ngứa", "hắt hơi", "mề đay"])) {
    return {
      reply:
        "Với triệu chứng dị ứng, hắt hơi, ngứa nhẹ, bạn có thể tham khảo nhóm kháng Histamin H1 thế hệ mới ít gây buồn ngủ dưới đây.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-37", "drug-38", "drug-39"]),
      show_pharmacist_cta: false,
    };
  }

  if (hasAnyKeyword(lower, ["khô mắt", "mỏi mắt", "đỏ mắt", "nhỏ mắt", "rửa mắt"])) {
    return {
      reply:
        "Để làm dịu khô mắt và rửa bụi bẩn hằng ngày, bạn có thể tham khảo các sản phẩm nhãn khoa không kê đơn dưới đây.",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-58", "drug-59", "drug-60"]),
      show_pharmacist_cta: false,
    };
  }

  if (hasAnyKeyword(lower, ["đau đầu", "nhức đầu", "sốt", "sốt nhẹ", "cảm", "mỏi người", "hạ sốt"])) {
    const wantsNoCaffeine = hasAnyKeyword(lower, [
      "không có caffein",
      "ko có caffein",
      "không caffein",
      "ko caffein",
      "không có caffeine",
      "ko có caffeine",
      "không caffeine",
      "ko caffeine",
      "tránh caffeine",
      "tránh caffein",
    ]);

    if (wantsNoCaffeine) {
      return {
        reply:
          "Với triệu chứng sốt và đau đầu kèm yêu cầu không chứa Caffeine, bạn có thể chọn MỘT trong các thuốc hạ sốt – giảm đau chỉ chứa Paracetamol đơn chất dưới đây (đã loại bỏ Panadol Extra vì có Caffeine; lưu ý chỉ dùng 1 loại để tránh quá liều Paracetamol).",
        triage_level: "GREEN",
        warning_banner: null,
        suggested_products: findDrugsByIds(["drug-01", "drug-03", "drug-06"]),
        show_pharmacist_cta: false,
      };
    }

    return {
      reply:
        "Với triệu chứng đau đầu, sốt nhẹ, mỏi người, bạn có thể chọn một trong các thuốc giảm đau – hạ sốt chứa Paracetamol dưới đây (lưu ý chỉ chọn 1 loại chứa Paracetamol để tránh quá liều).",
      triage_level: "GREEN",
      warning_banner: null,
      suggested_products: findDrugsByIds(["drug-01", "drug-02", "drug-03"]),
      show_pharmacist_cta: false,
    };
  }

  if (!hasAnyKeyword(lower, MEDICAL_CONTEXT_HINTS)) {
    return {
      reply: OFF_TOPIC_REPLY,
      triage_level: "YELLOW",
      warning_banner: null,
      suggested_products: [],
      show_pharmacist_cta: false,
    };
  }

  return {
    reply:
      "Thông tin triệu chứng hiện tại chưa đủ cơ sở để Dược sĩ AI gợi ý thuốc OTC an toàn. Bạn vui lòng cho biết thêm chi tiết về triệu chứng cụ thể (thời gian khởi phát, mức độ), độ tuổi người dùng thuốc và tiền sử dị ứng (nếu có) nhé?",
    triage_level: "YELLOW",
    warning_banner: null,
    suggested_products: [],
    show_pharmacist_cta: false,
  };
}

const PERIOD_SLOTS: { period: "Sáng" | "Trưa" | "Tối"; time: string }[] = [
  { period: "Sáng", time: "08:00" },
  { period: "Trưa", time: "12:30" },
  { period: "Tối", time: "20:00" },
];

export function generateMockCheckout(
  items: { drug: Drug; quantity: number }[]
): CheckoutResponse {
  const total_amount = items.reduce(
    (sum, item) => sum + item.drug.price * item.quantity,
    0
  );

  const schedule: MedicationScheduleItem[] = items.map((item, idx) => {
    const slot = PERIOD_SLOTS[idx % PERIOD_SLOTS.length];
    return {
      time: slot.time,
      period: slot.period,
      drug_name: item.drug.name,
      dosage: item.drug.name.toLowerCase().includes("siro") ? "5 ml" : "1 đơn vị",
      note: `Theo hướng dẫn (${item.drug.indication})`,
    };
  });

  const suffix = Math.floor(100000 + Math.random() * 900000);
  return {
    order_id: `MOMO-OTC-${suffix}`,
    total_amount,
    schedule,
  };
}
