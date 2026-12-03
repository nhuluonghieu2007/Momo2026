"use client";

import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  CalendarCheck,
  History,
  LogIn,
  LogOut,
  MessageCircleHeart,
  Pill,
  ShieldCheck,
  ShoppingCart,
  User as UserIcon,
} from "lucide-react";
import { AuthModal } from "@/src/components/AuthModal";
import { CartTab, type CartItem } from "@/src/components/CartTab";
import { ChatTab } from "@/src/components/ChatTab";
import { OrdersHistoryTab } from "@/src/components/OrdersHistoryTab";
import {
  ScheduleTab,
  getScheduleItemKey,
} from "@/src/components/ScheduleTab";
import { TermsDisclaimerModal } from "@/src/components/TermsDisclaimerModal";
import { detectCartConflicts } from "@/src/lib/conflict-check";
import { inferPeriodFromTime } from "@/src/lib/schedule-utils";
import {
  isSupabaseConfigured,
  supabase,
  type OrderItemSnapshot,
  type OrderRecord,
} from "@/src/lib/supabase";
import {
  ALL_DRUGS,
  DEFAULT_MOCK_SCHEDULE,
  INITIAL_MESSAGES,
  getMockChatResponse,
} from "@/src/lib/pharmacy-mock";
import type {
  CartValidateRequest,
  CartValidateResponse,
  ChatMessage,
  ChatRequest,
  ChatResponse,
  CheckoutRequest,
  CheckoutResponse,
  Drug,
  MedicationScheduleItem,
} from "@/src/types/contract";

type TabId = "chat" | "cart" | "schedule" | "history";

const STORAGE_KEYS = {
  cart: "otc_pharmacy_cart_v1",
  schedule: "otc_pharmacy_schedule_v1",
  taken: "otc_pharmacy_taken_v1",
  minInterval: "otc_pharmacy_min_interval_v1",
  orderId: "otc_pharmacy_order_id_v1",
  sessionId: "otc_pharmacy_session_id_v1",
  termsAccepted: "pharmacy_terms_accepted_v1",
};

export function PharmacyApp() {
  const [activeTab, setActiveTab] = useState<TabId>("chat");
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [schedule, setSchedule] = useState<MedicationScheduleItem[]>(
    DEFAULT_MOCK_SCHEDULE
  );
  const [takenMap, setTakenMap] = useState<Record<string, boolean>>({});
  const [minIntervalMap, setMinIntervalMap] = useState<Record<string, number>>(
    {}
  );
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [checkoutSuccess, setCheckoutSuccess] =
    useState<CheckoutResponse | null>(null);
  const [cartValidation, setCartValidation] = useState<CartValidateResponse>({
    is_safe: true,
    conflicts: [],
  });
  const [isValidatingCart, setIsValidatingCart] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [ordersRefreshTrigger, setOrdersRefreshTrigger] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsAcceptedAt, setTermsAcceptedAt] = useState<string | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        let savedSessionId = localStorage.getItem(STORAGE_KEYS.sessionId);
        if (!savedSessionId) {
          savedSessionId =
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : `sess-${Date.now()}`;
          localStorage.setItem(STORAGE_KEYS.sessionId, savedSessionId);
        }
        setSessionId(savedSessionId);

        const savedCart = localStorage.getItem(STORAGE_KEYS.cart);
        if (savedCart) setCart(JSON.parse(savedCart));

        const savedSchedule = localStorage.getItem(STORAGE_KEYS.schedule);
        if (savedSchedule) setSchedule(JSON.parse(savedSchedule));

        const savedTaken = localStorage.getItem(STORAGE_KEYS.taken);
        if (savedTaken) setTakenMap(JSON.parse(savedTaken));

        const savedMinInterval = localStorage.getItem(STORAGE_KEYS.minInterval);
        if (savedMinInterval) setMinIntervalMap(JSON.parse(savedMinInterval));

        const savedOrderId = localStorage.getItem(STORAGE_KEYS.orderId);
        if (savedOrderId) setLastOrderId(savedOrderId);

        const savedTerms = localStorage.getItem(STORAGE_KEYS.termsAccepted);
        if (savedTerms) {
          if (savedTerms === "true") {
            setTermsAccepted(true);
          } else {
            const parsed = JSON.parse(savedTerms) as {
              accepted?: boolean;
              acceptedAt?: string;
            };
            if (parsed?.accepted) {
              setTermsAccepted(true);
              setTermsAcceptedAt(parsed.acceptedAt ?? null);
            }
          }
        }
      } catch {
        // Ignore malformed localStorage data
      } finally {
        setHydrated(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(schedule));
  }, [schedule, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.taken, JSON.stringify(takenMap));
  }, [takenMap, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(
      STORAGE_KEYS.minInterval,
      JSON.stringify(minIntervalMap)
    );
  }, [minIntervalMap, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (lastOrderId) {
      localStorage.setItem(STORAGE_KEYS.orderId, lastOrderId);
    }
  }, [lastOrderId, hydrated]);

  useEffect(() => {
    if (!hydrated || cart.length === 0) return;

    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setIsValidatingCart(true);
      }
    });

    const payload: CartValidateRequest = {
      product_ids: cart.map((item) => item.drug.id),
    };

    fetch("/api/cart-validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Không thể kiểm tra giỏ hàng.");
        return (await res.json()) as CartValidateResponse;
      })
      .then((data) => {
        setCartValidation(data);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === "AbortError") return;
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsValidatingCart(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [cart, hydrated]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const cartDrugIds = useMemo(
    () => new Set(cart.map((item) => item.drug.id)),
    [cart]
  );

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const pendingScheduleCount = useMemo(
    () =>
      schedule.filter(
        (item, idx) => !takenMap[getScheduleItemKey(item, idx)]
      ).length,
    [schedule, takenMap]
  );

  const handleSendMessage = async (text: string) => {
    if (isChatLoading) return;

    const userMsg: ChatMessage = { role: "user", content: text };
    const history = messages.map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const payload: ChatRequest = {
        session_id: sessionId || "default-session",
        message: text,
        history,
      };

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as Partial<ChatResponse> & {
        error?: string;
      };

      if (!res.ok || !data.reply) {
        throw new Error(data.error || "Không thể kết nối Dược sĩ AI.");
      }

      const botMsg: ChatMessage = {
        role: "assistant",
        content: data.reply,
        triage_level: data.triage_level ?? "GREEN",
        warning_banner: data.warning_banner ?? null,
        suggested_products: data.suggested_products ?? [],
        show_pharmacist_cta: Boolean(data.show_pharmacist_cta),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const fallback = getMockChatResponse(text);
      showToast("Đang sử dụng chế độ tư vấn dự phòng thông minh");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: fallback.reply,
          triage_level: fallback.triage_level,
          warning_banner: fallback.warning_banner,
          suggested_products: fallback.suggested_products,
          show_pharmacist_cta: fallback.show_pharmacist_cta,
        },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleAddToCart = (drug: Drug) => {
    setCheckoutSuccess(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.drug.id === drug.id);
      if (existing) {
        return prev.map((item) =>
          item.drug.id === drug.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { drug, quantity: 1 }];
    });
    showToast(`Đã thêm ${drug.name} vào giỏ`);
  };

  const handleUpdateQuantity = (drugId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.drug.id === drugId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (drugId: string) => {
    setCart((prev) => prev.filter((item) => item.drug.id !== drugId));
  };

  const handleResolveConflict = () => {
    const conflicts =
      cartValidation.conflicts.length > 0
        ? cartValidation.conflicts
        : detectCartConflicts(cart.map((item) => item.drug));
    const firstConflict = conflicts[0];
    if (!firstConflict || firstConflict.conflicting_drug_names.length < 2) return;

    const drugNameToRemove =
      firstConflict.conflicting_drug_names[
        firstConflict.conflicting_drug_names.length - 1
      ];
    setCart((prev) =>
      prev.filter((item) => item.drug.name !== drugNameToRemove)
    );
    showToast(`Đã bỏ bớt ${drugNameToRemove} để tránh trùng hoạt chất`);
  };

  const handleLoadSampleConflict = () => {
    const panadol = ALL_DRUGS.find((d) => d.id === "drug-01");
    const panadolExtra = ALL_DRUGS.find((d) => d.id === "drug-02");
    if (panadol && panadolExtra) {
      setCart([
        { drug: panadol, quantity: 1 },
        { drug: panadolExtra, quantity: 1 },
      ]);
      showToast("Đã nạp giỏ mẫu chứa 2 thuốc trùng Paracetamol");
    }
  };

  const handleConfirmMomoPayment = async (): Promise<boolean> => {
    if (cart.length === 0 || isCheckingOut) return false;
    setIsCheckingOut(true);

    try {
      const payload: CheckoutRequest = {
        session_id: sessionId || "default-session",
        product_ids: cart.flatMap((item) =>
          Array<string>(item.quantity).fill(item.drug.id)
        ),
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as Partial<CheckoutResponse> & {
        error?: string;
      };

      if (!res.ok || !data.order_id || !Array.isArray(data.schedule)) {
        throw new Error(data.error || "Thanh toán thất bại. Vui lòng thử lại.");
      }

      const isDefaultSample =
        !lastOrderId &&
        schedule.length === DEFAULT_MOCK_SCHEDULE.length &&
        schedule.every(
          (item, i) =>
            item.drug_name === DEFAULT_MOCK_SCHEDULE[i]?.drug_name &&
            item.time === DEFAULT_MOCK_SCHEDULE[i]?.time
        );

      const nextSchedule = isDefaultSample
        ? data.schedule
        : [
            ...schedule,
            ...data.schedule.filter(
              (incoming) =>
                !schedule.some(
                  (existing) =>
                    existing.drug_name === incoming.drug_name &&
                    existing.time === incoming.time
                )
            ),
          ];

      setSchedule(nextSchedule);
      if (isDefaultSample) {
        setTakenMap({});
        localStorage.setItem(STORAGE_KEYS.taken, JSON.stringify({}));
      }
      setLastOrderId(data.order_id);
      localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(nextSchedule));
      localStorage.setItem(STORAGE_KEYS.orderId, data.order_id);

      const orderItemsSnapshot: OrderItemSnapshot[] = cart.map((item) => ({
        id: item.drug.id,
        name: item.drug.name,
        quantity: item.quantity,
        price: item.drug.price,
      }));

      setCart([]);
      setCheckoutSuccess({
        order_id: data.order_id,
        total_amount: data.total_amount ?? 0,
        schedule: data.schedule,
      });

      if (user && isSupabaseConfigured) {
        const { error: saveErr } = await supabase.from("orders").insert({
          user_id: user.id,
          order_code: data.order_id,
          items: orderItemsSnapshot,
          total_amount: data.total_amount ?? 0,
          schedule: data.schedule,
        });
        if (saveErr) {
          showToast("Đã thanh toán, nhưng chưa lưu được vào lịch sử Supabase.");
        } else {
          setOrdersRefreshTrigger((n) => n + 1);
        }
      }

      return true;
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : "Không thể kết nối cổng thanh toán. Vui lòng thử lại.";
      showToast(errorText);
      return false;
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleToggleTaken = (itemKey: string) => {
    setTakenMap((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  };

  const handleAddScheduleItem = (
    item: MedicationScheduleItem,
    minIntervalHours: number
  ) => {
    setSchedule((prev) => [...prev, item]);
    setMinIntervalMap((prev) => ({
      ...prev,
      [item.drug_name.trim().toLowerCase()]: minIntervalHours,
    }));
    showToast(`Đã thêm ${item.drug_name} lúc ${item.time}`);
  };

  const handleRemoveScheduleItem = (removeIdx: number) => {
    const removed = schedule[removeIdx];
    const nextSchedule = schedule.filter((_, idx) => idx !== removeIdx);
    const nextTaken: Record<string, boolean> = {};

    nextSchedule.forEach((item, newIdx) => {
      const oldIdx = newIdx < removeIdx ? newIdx : newIdx + 1;
      const oldKey = getScheduleItemKey(item, oldIdx);
      if (takenMap[oldKey]) {
        nextTaken[getScheduleItemKey(item, newIdx)] = true;
      }
    });

    setSchedule(nextSchedule);
    setTakenMap(nextTaken);
    if (removed) {
      showToast(`Đã xóa ${removed.drug_name} (${removed.time})`);
    }
  };

  const handleUpdateScheduleTime = (targetIdx: number, newTime: string) => {
    const target = schedule[targetIdx];
    if (!target) return;

    const oldKey = getScheduleItemKey(target, targetIdx);
    const updatedItem: MedicationScheduleItem = {
      ...target,
      time: newTime,
      period: inferPeriodFromTime(newTime),
    };
    const newKey = getScheduleItemKey(updatedItem, targetIdx);

    setSchedule((prev) =>
      prev.map((item, idx) => (idx === targetIdx ? updatedItem : item))
    );

    if (takenMap[oldKey]) {
      setTakenMap((prev) => {
        const next = { ...prev };
        delete next[oldKey];
        next[newKey] = true;
        return next;
      });
    }

    showToast(`Đã đổi giờ ${target.drug_name} sang ${newTime}`);
  };

  const handleUpdateMinInterval = (drugName: string, hours: number) => {
    setMinIntervalMap((prev) => ({
      ...prev,
      [drugName.trim().toLowerCase()]: hours,
    }));
  };

  const handleResetScheduleDay = () => {
    setTakenMap({});
    showToast("Đã đặt lại trạng thái uống thuốc hôm nay");
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    showToast("Đã đăng xuất tài khoản.");
  };

  const handleViewOrderSchedule = (order: OrderRecord) => {
    if (Array.isArray(order.schedule) && order.schedule.length > 0) {
      setSchedule(order.schedule);
      setTakenMap({});
      setLastOrderId(order.order_code);
      localStorage.setItem(
        STORAGE_KEYS.schedule,
        JSON.stringify(order.schedule)
      );
      localStorage.setItem(STORAGE_KEYS.taken, JSON.stringify({}));
      localStorage.setItem(STORAGE_KEYS.orderId, order.order_code);
    }
    setActiveTab("schedule");
    showToast(`Đang xem liệu trình đơn ${order.order_code}`);
  };

  const handleAcceptTerms = () => {
    const acceptedAt = new Date().toISOString();
    try {
      localStorage.setItem(
        STORAGE_KEYS.termsAccepted,
        JSON.stringify({ accepted: true, acceptedAt })
      );
    } catch {
      // Ignore storage quota errors
    }
    setTermsAccepted(true);
    setTermsAcceptedAt(acceptedAt);
    setShowTermsModal(false);
    showToast("Đã xác nhận Điều khoản sử dụng & Lưu ý y tế.");
  };

  const handleResetTerms = () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.termsAccepted);
    } catch {
      // Ignore storage errors
    }
    setTermsAccepted(false);
    setTermsAcceptedAt(null);
    setShowTermsModal(true);
  };

  const isTermsGateActive = hydrated && !termsAccepted;

  return (
    <div className="min-h-dvh w-full bg-slate-100 md:flex md:items-center md:justify-center md:p-4">
      <div
        inert={isTermsGateActive || undefined}
        className="relative mx-auto flex h-dvh w-full max-w-6xl flex-col overflow-hidden bg-slate-50 md:h-[min(900px,calc(100dvh-2rem))] md:rounded-2xl md:border md:border-slate-200 md:shadow-xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 md:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Pill className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 md:text-base">
                Nhà thuốc OTC AI
              </h1>
              <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Dược sĩ AI trực tuyến
              </p>
            </div>
          </div>

          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1.5 rounded-xl bg-slate-100 p-1 md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveTab("chat")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "chat"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MessageCircleHeart className="h-4 w-4" />
              <span>Tư vấn AI</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("cart")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "cart"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Giỏ hàng</span>
              {totalCartCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {totalCartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("schedule")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "schedule"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarCheck className="h-4 w-4" />
              <span>Lịch uống thuốc</span>
              {pendingScheduleCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                  {pendingScheduleCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === "history"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <History className="h-4 w-4" />
              <span>Lịch sử đơn</span>
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              title="Điều khoản & Lưu ý y tế"
              aria-label="Điều khoản & Lưu ý y tế"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span className="hidden lg:inline">Điều khoản &amp; Lưu ý y tế</span>
            </button>

            {user ? (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                  <UserIcon className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="max-w-[110px] truncate sm:max-w-[160px]">
                    {user.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
              >
                <LogIn className="h-3.5 w-3.5" />
                Đăng nhập
              </button>
            )}
          </div>
        </header>

        {toast && (
          <div className="pointer-events-none absolute top-16 right-4 left-4 z-40 flex justify-center">
            <div className="rounded-full bg-slate-900/90 px-4 py-2 text-xs font-medium text-white shadow-lg">
              {toast}
            </div>
          </div>
        )}

        <main className="min-h-0 flex-1 overflow-hidden">
          {activeTab === "chat" && (
            <ChatTab
              messages={messages}
              cartDrugIds={cartDrugIds}
              isLoading={isChatLoading}
              onSendMessage={handleSendMessage}
              onAddToCart={handleAddToCart}
              onResetChat={() => {
                if (!isChatLoading) setMessages(INITIAL_MESSAGES);
              }}
            />
          )}
          {activeTab === "cart" && (
            <CartTab
              items={cart}
              validation={
                cart.length === 0
                  ? { is_safe: true, conflicts: [] }
                  : cartValidation
              }
              isValidating={cart.length > 0 && isValidatingCart}
              isCheckingOut={isCheckingOut}
              checkoutSuccess={checkoutSuccess}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              onResolveConflict={handleResolveConflict}
              onLoadSampleConflict={handleLoadSampleConflict}
              onConfirmMomoPayment={handleConfirmMomoPayment}
              onDismissCheckoutSuccess={() => setCheckoutSuccess(null)}
              onGoToSchedule={() => {
                setCheckoutSuccess(null);
                setActiveTab("schedule");
              }}
              onGoToChat={() => {
                setCheckoutSuccess(null);
                setActiveTab("chat");
              }}
            />
          )}
          {activeTab === "schedule" && (
            <ScheduleTab
              schedule={schedule}
              takenMap={takenMap}
              minIntervalMap={minIntervalMap}
              lastOrderId={lastOrderId}
              onToggleTaken={handleToggleTaken}
              onAddScheduleItem={handleAddScheduleItem}
              onRemoveScheduleItem={handleRemoveScheduleItem}
              onUpdateScheduleTime={handleUpdateScheduleTime}
              onUpdateMinInterval={handleUpdateMinInterval}
              onResetDay={handleResetScheduleDay}
            />
          )}
          {activeTab === "history" && (
            <OrdersHistoryTab
              user={user}
              refreshTrigger={ordersRefreshTrigger}
              onOpenAuthModal={() => setShowAuthModal(true)}
              onViewOrderSchedule={handleViewOrderSchedule}
              onNotify={showToast}
            />
          )}
        </main>

        <nav
          aria-label="Điều hướng chính (di động)"
          className="grid shrink-0 grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
              activeTab === "chat"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageCircleHeart className="h-5 w-5" />
            <span>Tư vấn AI</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("cart")}
            className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
              activeTab === "cart"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <div className="relative">
              <ShoppingCart className="h-5 w-5" />
              {totalCartCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {totalCartCount}
                </span>
              )}
            </div>
            <span>Giỏ hàng</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("schedule")}
            className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
              activeTab === "schedule"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <div className="relative">
              <CalendarCheck className="h-5 w-5" />
              {pendingScheduleCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                  {pendingScheduleCount}
                </span>
              )}
            </div>
            <span>Lịch uống thuốc</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
              activeTab === "history"
                ? "text-emerald-600"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <History className="h-5 w-5" />
            <span>Lịch sử đơn</span>
          </button>
        </nav>

        <AuthModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          onAuthSuccess={(msg) => showToast(msg)}
        />
      </div>

      <TermsDisclaimerModal
        isOpen={isTermsGateActive || showTermsModal}
        isMandatory={isTermsGateActive}
        acceptedAt={termsAcceptedAt}
        onAccept={handleAcceptTerms}
        onResetAcceptance={handleResetTerms}
        onClose={() => setShowTermsModal(false)}
      />
    </div>
  );
}
