"use client";

import { useState } from "react";
import {
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  Sparkles,
  UserPlus,
  X,
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "@/src/lib/supabase";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (message: string) => void;
}

type AuthMode = "login" | "register";

const DEMO_EMAIL = "demo@pharmacy.vn";
const DEMO_PASS = "Demo@123456";

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email hoặc mật khẩu không đúng.";
  }
  if (lower.includes("user already registered")) {
    return "Email này đã được đăng ký. Vui lòng chuyển sang tab Đăng nhập.";
  }
  if (lower.includes("at least 6 characters")) {
    return "Mật khẩu phải có ít nhất 6 ký tự.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email chưa được xác nhận. Vui lòng kiểm tra hộp thư của bạn.";
  }
  if (lower.includes("invalid email")) {
    return "Định dạng email không hợp lệ.";
  }
  return message || "Không thể xác thực. Vui lòng thử lại.";
}

export function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isDemoLoading) return;

    if (!isSupabaseConfigured) {
      setError("Chưa cấu hình biến môi trường Supabase.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError("Vui lòng nhập email hợp lệ và mật khẩu tối thiểu 6 ký tự.");
      return;
    }

    setError(null);
    setInfoMsg(null);
    setIsLoading(true);

    try {
      if (mode === "login") {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });
        if (signInErr) throw signInErr;
        onAuthSuccess(
          `Xin chào ${data.user?.email ?? trimmedEmail}! Đã đăng nhập thành công.`
        );
        onClose();
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpErr) throw signUpErr;

        if (data.session) {
          onAuthSuccess(`Đã đăng ký và đăng nhập tài khoản ${trimmedEmail}.`);
          onClose();
        } else {
          setInfoMsg(
            "Đăng ký thành công! Vui lòng kiểm tra email để xác nhận trước khi đăng nhập."
          );
          setMode("login");
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Lỗi xác thực.";
      setError(translateAuthError(msg));
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    if (isLoading || isDemoLoading) return;

    if (!isSupabaseConfigured) {
      setError("Chưa cấu hình biến môi trường Supabase.");
      return;
    }

    setMode("login");
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASS);
    setError(null);
    setInfoMsg(null);
    setIsDemoLoading(true);

    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword(
        {
          email: DEMO_EMAIL,
          password: DEMO_PASS,
        }
      );

      if (signInErr) {
        if (signInErr.message.toLowerCase().includes("invalid login")) {
          const { data: signUpData, error: signUpErr } =
            await supabase.auth.signUp({
              email: DEMO_EMAIL,
              password: DEMO_PASS,
            });
          if (signUpErr) throw signUpErr;
          if (signUpData.session) {
            onAuthSuccess(`Đã đăng nhập nhanh bằng tài khoản ${DEMO_EMAIL}`);
            onClose();
            return;
          }
        }
        throw signInErr;
      }

      onAuthSuccess(
        `Đã đăng nhập nhanh bằng tài khoản ${data.user?.email ?? DEMO_EMAIL}`
      );
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Lỗi đăng nhập Demo.";
      setError(translateAuthError(msg));
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp thoại đăng nhập"
          className="absolute top-4 right-4 rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-4">
          <h2
            id="auth-modal-title"
            className="text-lg font-extrabold text-slate-900"
          >
            Tài khoản Nhà thuốc OTC AI
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Đăng nhập để lưu đơn hàng và đồng bộ liệu trình uống thuốc.
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading || isDemoLoading}
          onClick={handleDemoLogin}
          className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60"
        >
          {isDemoLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Đăng nhập nhanh tài khoản Demo
        </button>

        <div className="relative mb-4 flex items-center justify-center">
          <div className="w-full border-t border-slate-200" />
          <span className="bg-white px-3 text-[11px] font-medium text-slate-400">
            hoặc dùng Email
          </span>
        </div>

        <div className="mb-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
              setInfoMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === "login"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
              setInfoMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === "register"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Đăng ký
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Mật khẩu
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || isDemoLoading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
          </button>
        </form>
      </div>
    </div>
  );
}
