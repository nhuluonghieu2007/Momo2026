"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  CalendarCheck,
  Clock,
  History,
  Loader2,
  LogIn,
  PackageCheck,
  Pill,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatVnd } from "@/src/lib/pharmacy-mock";
import { supabase, type OrderRecord } from "@/src/lib/supabase";

interface OrdersHistoryTabProps {
  user: User | null;
  refreshTrigger: number;
  onOpenAuthModal: () => void;
  onViewOrderSchedule: (order: OrderRecord) => void;
  onNotify?: (message: string) => void;
}

export function OrdersHistoryTab({
  user,
  refreshTrigger,
  onOpenAuthModal,
  onViewOrderSchedule,
  onNotify,
}: OrdersHistoryTabProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (fetchErr) throw fetchErr;
      setOrders((data as OrderRecord[]) ?? []);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Không thể tải lịch sử đơn hàng.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setOrders([]);
      });
      return;
    }

    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchOrders();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [user, fetchOrders, refreshTrigger]);

  const handleDeleteOrder = async (order: OrderRecord) => {
    if (!user || deletingId) return;

    setDeletingId(order.id);
    try {
      const { data, error: delErr } = await supabase
        .from("orders")
        .delete()
        .eq("id", order.id)
        .eq("user_id", user.id)
        .select("id");

      if (delErr) throw delErr;
      if (!data || data.length === 0) {
        throw new Error(
          "Không thể xóa đơn trên Supabase (vui lòng kiểm tra RLS policy DELETE cho bảng orders)."
        );
      }

      setOrders((prev) => prev.filter((item) => item.id !== order.id));
      setConfirmDeleteId(null);
      onNotify?.(`Đã xóa đơn ${order.order_code} khỏi lịch sử.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Không thể xóa đơn hàng.";
      onNotify?.(msg);
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) {
    return (
      <div className="flex h-full items-center justify-center px-4 py-6">
        <div className="w-full max-w-md rounded-3xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <History className="h-7 w-7" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900 md:text-lg">
            Đồng bộ Lịch sử đơn &amp; liệu trình
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 md:text-sm">
            Bạn vẫn có thể tư vấn, kiểm tra trùng hoạt chất và thanh toán như bình
            thường. Hãy đăng nhập để lưu đơn thuốc và đồng bộ liệu trình uống
            thuốc trên nhiều thiết bị.
          </p>
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập ngay
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full space-y-4 overflow-y-auto px-3 py-3 md:px-6 md:py-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div>
          <h2 className="text-sm font-bold text-slate-900 md:text-base">
            Lịch sử đơn &amp; liệu trình của bạn
          </h2>
          <p className="text-xs text-slate-500">
            Tài khoản: <span className="font-semibold text-slate-700">{user.email}</span> •{" "}
            {orders.length} đơn đã lưu
          </p>
        </div>
        <button
          type="button"
          disabled={isLoading}
          onClick={() => void fetchOrders()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Làm mới
        </button>
      </div>

      {isLoading && orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-500">
          <Loader2 className="mb-2 h-7 w-7 animate-spin text-emerald-600" />
          <p className="text-xs font-medium">Đang tải lịch sử đơn hàng...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          <p className="font-bold">Không thể tải lịch sử đơn hàng</p>
          <p className="mt-1">{error}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <PackageCheck className="mb-2 h-10 w-10 text-slate-300" />
          <p className="text-sm font-bold text-slate-700">
            Chưa có đơn thuốc nào được lưu
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Khi bạn thanh toán đơn thuốc ở tab Giỏ hàng, đơn hàng và lịch uống
            thuốc sẽ tự động lưu tại đây.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {orders.map((order) => {
            const items = Array.isArray(order.items) ? order.items : [];
            const scheduleCount = Array.isArray(order.schedule)
              ? order.schedule.length
              : 0;
            const formattedDate = new Date(order.created_at).toLocaleString(
              "vi-VN",
              {
                dateStyle: "short",
                timeStyle: "short",
              }
            );

            return (
              <div
                key={order.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700">
                        {order.order_code}
                      </span>
                      <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {formattedDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#a50064]">
                        {formatVnd(order.total_amount)}
                      </span>
                      {confirmDeleteId === order.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deletingId === order.id}
                            onClick={() => void handleDeleteOrder(order)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2 py-1 text-[11px] font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
                          >
                            {deletingId === order.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            Xóa
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === order.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(order.id)}
                          aria-label={`Xóa đơn ${order.order_code}`}
                          title="Xóa đơn này"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                      Thuốc đã mua ({items.length})
                    </p>
                    <ul className="space-y-1">
                      {items.map((item, idx) => (
                        <li
                          key={`${order.id}-${item.id ?? idx}`}
                          className="flex items-center justify-between gap-2 text-xs text-slate-700"
                        >
                          <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
                            <Pill className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            <span className="truncate">{item.name}</span>
                          </span>
                          <span className="shrink-0 font-semibold text-slate-500">
                            ×{item.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onViewOrderSchedule(order)}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
                >
                  <CalendarCheck className="h-4 w-4" />
                  Xem liệu trình uống thuốc ({scheduleCount} liều)
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
