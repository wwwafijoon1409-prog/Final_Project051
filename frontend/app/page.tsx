
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: number;
  name: string;
  email: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("smart_diet_token");
    const savedUser = localStorage.getItem("smart_diet_user");

    if (!token || !savedUser) {
      router.replace("/auth/login");
      return;
    }

    try {
      setUser(JSON.parse(savedUser) as User);
      setLoading(false);
    } catch {
      localStorage.removeItem("smart_diet_token");
      localStorage.removeItem("smart_diet_user");
      router.replace("/auth/login");
    }
  }, [router]);

  async function handleLogout() {
    const token = localStorage.getItem("smart_diet_token");

    try {
      if (token) {
        await fetch("http://127.0.0.1:8000/api/logout", {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {
      console.error("خطا در ارتباط با سرور هنگام خروج");
    } finally {
      localStorage.removeItem("smart_diet_token");
      localStorage.removeItem("smart_diet_user");
      router.replace("/auth/login");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-muted">در حال بارگذاری داشبورد...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-primary">
              Smart Diet
            </h1>
            <p className="text-sm text-muted mt-1">
              مدیریت هوشمند تغذیه
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted transition"
          >
            خروج از حساب
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10">
        <section className="mb-10">
          <p className="text-muted mb-2">خوش آمدی 👋</p>
          <h2 className="text-3xl font-bold">
            {user?.name || "کاربر عزیز"}
          </h2>
          <p className="text-muted mt-2" dir="ltr">
            {user?.email}
          </p>
        </section>

        <section className="rounded-3xl bg-primary text-white p-8 mb-8">
          <h3 className="text-2xl font-bold mb-3">
            به مسیر سلامتی خوش آمدی!
          </h3>
          <p className="text-white/85 leading-8">
            از اینجا می‌توانی وعده‌های غذایی، کالری مصرفی و روند
            تغذیه خودت را مدیریت کنی.
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-4">🍽️</div>
            <h3 className="font-bold text-lg mb-2">
              وعده‌های غذایی
            </h3>
            <p className="text-muted text-sm leading-7">
              ثبت و مدیریت وعده‌های غذایی روزانه
            </p>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-4">🔥</div>
            <h3 className="font-bold text-lg mb-2">
              محاسبه کالری
            </h3>
            <p className="text-muted text-sm leading-7">
              بررسی کالری و مواد مغذی مصرف‌شده
            </p>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-4">📊</div>
            <h3 className="font-bold text-lg mb-2">
              گزارش تغذیه
            </h3>
            <p className="text-muted text-sm leading-7">
              مشاهده روند و تاریخچه تغذیه
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
