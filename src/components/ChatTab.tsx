"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  ExternalLink,
  Hospital,
  Loader2,
  PhoneCall,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DrugIllustration } from "@/src/components/DrugIllustration";
import {
  QUICK_PROMPTS,
  formatVnd,
  getValidHttpUrl,
} from "@/src/lib/pharmacy-mock";
import type { ChatMessage, Drug } from "@/src/types/contract";

interface ChatTabProps {
  messages: ChatMessage[];
  cartDrugIds: Set<string>;
  isLoading?: boolean;
  onSendMessage: (text: string) => void;
  onAddToCart: (drug: Drug) => void;
  onResetChat: () => void;
}

export function ChatTab({
  messages,
  cartDrugIds,
  isLoading = false,
  onSendMessage,
  onAddToCart,
  onResetChat,
}: ChatTabProps) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInput("");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 bg-white px-3 py-2.5 md:px-6 md:py-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            Gợi ý hỏi nhanh
          </span>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={onResetChat}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600"
            >
              <Trash2 className="h-3 w-3" />
              Làm mới
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5 pb-0.5">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp.id}
              type="button"
              disabled={isLoading}
              onClick={() => onSendMessage(qp.prompt)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                qp.id === "red-flag"
                  ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              }`}
            >
              {qp.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3 md:px-6 md:py-4">
        {messages.map((msg, idx) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={idx}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line shadow-xs md:max-w-[70%] ${
                  isUser
                    ? "rounded-br-sm bg-emerald-600 text-white"
                    : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                    <Bot className="h-3.5 w-3.5" />
                    Dược sĩ AI
                  </div>
                )}
                <p>{msg.content}</p>
              </div>

              {msg.triage_level === "RED" && msg.warning_banner && (
                <div className="mt-2 w-full rounded-2xl border-2 border-rose-500 bg-rose-50 p-3.5 text-rose-950 shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold tracking-wide text-rose-700 uppercase">
                        {msg.warning_banner.title}
                      </p>
                      <p className="text-xs leading-relaxed text-rose-900">
                        {msg.warning_banner.detail}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <a
                          href="tel:115"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-rose-800"
                        >
                          <PhoneCall className="h-4 w-4" />
                          Gọi cấp cứu 115
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            window.open(
                              "https://www.google.com/maps/search/benh+vien+gan+nhat",
                              "_blank",
                              "noopener,noreferrer"
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
                        >
                          <Hospital className="h-4 w-4" />
                          Tìm cơ sở y tế gần nhất
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {msg.suggested_products && msg.suggested_products.length > 0 && (
                <div className="mt-2 grid w-full grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                  {msg.suggested_products.map((drug) => {
                    const inCart = cartDrugIds.has(drug.id);
                    const pubmedUrl = getValidHttpUrl(drug.source_urls);

                    return (
                      <div
                        key={drug.id}
                        className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
                      >
                        <div className="flex items-start gap-3">
                          <DrugIllustration
                            drugId={drug.id}
                            drugName={drug.name}
                            size="md"
                            showFormLabel
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="text-sm font-bold text-slate-900">
                                  {drug.name}
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                  {drug.category}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                                {formatVnd(drug.price)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-1">
                          {drug.active_ingredients.length > 0 ? (
                            drug.active_ingredients.map((ing) => (
                              <span
                                key={ing}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                {ing}
                              </span>
                            ))
                          ) : (
                            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700">
                              Cần dược sĩ xác nhận hoạt chất
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 text-xs text-slate-600">
                          {drug.indication}
                        </p>

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                          {pubmedUrl ? (
                            <a
                              href={pubmedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              Nguồn PubMed
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Tài liệu nội bộ OTC
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => onAddToCart(drug)}
                            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                              inCart
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            {inCart ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Thêm nữa
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                Thêm vào giỏ
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {isLoading && (
          <div className="flex flex-col items-start">
            <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-700 shadow-xs">
              <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                <Bot className="h-3.5 w-3.5" />
                Dược sĩ AI
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
                <span>Dược sĩ AI đang tra cứu hoạt chất...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-slate-200 bg-white px-3 py-2.5 md:px-6 md:py-3">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            placeholder="Nhập triệu chứng của bạn..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Gửi tin nhắn"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="mt-1.5 text-center text-[10px] leading-snug text-slate-400">
          Lưu ý: Trợ lý AI chỉ hỗ trợ tra cứu thông tin thuốc OTC, không thay thế chẩn đoán và chỉ định của bác sĩ.
        </p>
      </div>
    </div>
  );
}
