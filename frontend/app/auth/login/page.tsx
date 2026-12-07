
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email,
            password,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "ایمیل یا رمز عبور اشتباه است."
        );
      }

      // ذخیره اطلاعات کاربر و توکن
      localStorage.setItem(
        "smart_diet_token",
        result.token
      );

      localStorage.setItem(
        "smart_diet_user",
        JSON.stringify(result.user)
      );

      // انتقال به داشبورد
      router.push("/dashboard");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "ارتباط با سرور برقرار نشد."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">

      <div className="w-full max-w-md rounded-3xl border border-border bg-white p-8 shadow-xl">

        {/* لوگو و عنوان */}
        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-3xl">
            🥗
          </div>

          <h1 className="text-2xl font-extrabold text-foreground">
            ورود به Smart Diet
          </h1>

          <p className="mt-3 text-sm text-muted">
            برای مدیریت هوشمند تغذیه خود وارد شوید.
          </p>

        </div>

        {/* فرم ورود */}
        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold">
              ایمیل
            </label>

            <input
              type="email"
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
              placeholder="example@email.com"
              required
              autoComplete="email"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              رمز عبور
            </label>

            <input
              type="password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              placeholder="رمز عبور خود را وارد کنید"
              required
              autoComplete="current-password"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-primary"
            />
          </div>

          {/* پیام خطا */}
          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* دکمه ورود */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-primary py-3.5 font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "در حال ورود..."
              : "ورود به حساب"}
          </button>

        </form>

        <Link
          href="/dashboard?preview=1"
          className="mt-4 block w-full rounded-xl border border-[#d7e9aa] bg-[#f2f8df] px-4 py-3 text-center text-sm font-bold text-[#3d5427] transition hover:bg-[#e9f4ce]"
        >
          مشاهدهٔ پیش‌نمایش داشبورد
        </Link>

        {/* پایین صفحه */}
        <p className="mt-6 text-center text-xs text-muted">
          Smart Diet | مدیریت هوشمند تغذیه
        </p>

      </div>

    </main>
  );
}
