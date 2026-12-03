import { createClient } from "@supabase/supabase-js";
import type { MedicationScheduleItem } from "@/src/types/contract";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface OrderItemSnapshot {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface OrderRecord {
  id: string;
  user_id: string;
  order_code: string;
  items: OrderItemSnapshot[];
  total_amount: number;
  schedule: MedicationScheduleItem[];
  created_at: string;
}
