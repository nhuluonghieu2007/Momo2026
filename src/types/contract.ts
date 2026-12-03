export type TriageLevel = "GREEN" | "YELLOW" | "RED";

export interface Drug {
  id: string;
  stt: number;
  name: string;
  category: string;
  /** Mảng hoạt chất đã chuẩn hóa để hàm check trùng so sánh chính xác 100% */
  active_ingredients: string[];
  indication: string;
  source_urls: string[];
  /** Giá giả lập (VND) phục vụ luồng giỏ hàng & thanh toán demo */
  price: number;
}

export interface WarningBanner {
  title: string;
  detail: string;
  action: "FIND_HOSPITAL" | "CONTACT_PHARMACIST";
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  triage_level?: TriageLevel;
  warning_banner?: WarningBanner | null;
  suggested_products?: Drug[];
  show_pharmacist_cta?: boolean;
}

/** 1. API Tư vấn: POST /api/chat */
export interface ChatRequest {
  session_id: string;
  message: string;
  history: Pick<ChatMessage, "role" | "content">[];
}

export interface ChatResponse {
  reply: string;
  triage_level: TriageLevel;
  warning_banner: WarningBanner | null;
  suggested_products: Drug[];
  show_pharmacist_cta: boolean;
}

/** 2. API Kiểm tra giỏ hàng: POST /api/cart-validate */
export interface CartValidateRequest {
  product_ids: string[];
}

export interface CartConflict {
  severity: "HIGH" | "MEDIUM";
  ingredient: string;
  conflicting_drug_names: string[];
  message: string;
  alternative_product_id?: string;
}

export interface CartValidateResponse {
  is_safe: boolean;
  conflicts: CartConflict[];
}

/** 3. API Thanh toán giả lập & Sinh lịch uống: POST /api/checkout */
export interface CheckoutRequest {
  session_id: string;
  product_ids: string[];
}

export interface MedicationScheduleItem {
  time: string; // VD: "08:00"
  period: "Sáng" | "Trưa" | "Chiều" | "Tối";
  drug_name: string;
  dosage: string; // VD: "1 viên"
  note: string; // VD: "Uống sau ăn 30 phút"
}

export interface CheckoutResponse {
  order_id: string;
  total_amount: number;
  schedule: MedicationScheduleItem[];
}
