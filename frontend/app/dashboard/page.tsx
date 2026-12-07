"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: number;
  name: string;
  email: string;
};

type NutritionValues = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

type DailySummary = {
  date: string;
  meal_count: number;
  consumed: NutritionValues;
  targets: NutritionValues | null;
  remaining: NutritionValues | null;
};

const API_URL = "http://127.0.0.1:8000/api";

const numberFormat = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 2,
});

function formatNumber(value: number) {
  return numberFormat.format(value);
}

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return year + "-" + month + "-" + day;
}

function getProgress(consumed: number, target: number | null) {
  if (!target || target <= 0) return 0;

  return Math.min((consumed / target) * 100, 100);
}

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState("");

  // بررسی ورود کاربر
  useEffect(() => {
    const token = localStorage.getItem("smart_diet_token");
    const savedUser = localStorage.getItem("smart_diet_user");

    if (!token || !savedUser) {
      router.replace("/auth/login");
      return;
    }

    try {
      setUser(JSON.parse(savedUser));
      setSelectedDate(getToday());
      setLoading(false);
    } catch {
      localStorage.removeItem("smart_diet_token");
      localStorage.removeItem("smart_diet_user");
      router.replace("/auth/login");
    }
  }, [router]);

  // دریافت خلاصه تغذیه از بک‌اند
  useEffect(() => {
    if (loading || !selectedDate) return;

    async function fetchDailySummary() {
      const token = localStorage.getItem("smart_diet_token");

      if (!token) {
        router.replace("/auth/login");
        return;
      }

      setSummaryLoading(true);
      setError("");

      try {
        const response = await fetch(
          API_URL + "/daily-summary?date=" + selectedDate,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
              Authorization: "Bearer " + token,
            },
          }
        );

        if (response.status === 401) {
          localStorage.removeItem("smart_diet_token");
          localStorage.removeItem("smart_diet_user");
          router.replace("/auth/login");
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("دریافت اطلاعات تغذیه ناموفق بود.");
        }

        setSummary(result.data);
      } catch {
        setError(
          "ارتباط با سرور برقرار نشد. مطمئن شو بک‌اند Laravel در حال اجراست."
        );
        setSummary(null);
      } finally {
        setSummaryLoading(false);
      }
    }

    fetchDailySummary();
  }, [selectedDate, loading, router]);

  // خروج از حساب کاربری
  async function handleLogout() {
    const token = localStorage.getItem("smart_diet_token");

    try {
      if (token) {
        await fetch(API_URL + "/logout", {
          method: "POST",
          headers: {
            Accept: "application/json",
            Authorization: "Bearer " + token,
          },
        });
      }
    } catch {
      console.error("خطا در ارتباط با سرور");
    } finally {
      localStorage.removeItem("smart_diet_token");
      localStorage.removeItem("smart_diet_user");
      router.replace("/auth/login");
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted">در حال بارگذاری داشبورد...</p>
      </main>
    );
  }

  const consumed = summary?.consumed;
  const targets = summary?.targets;
  const remaining = summary?.remaining;

  const calorieProgress = getProgress(
    consumed?.calories ?? 0,
    targets?.calories ?? null
  );

  return (
    <main className="min-h-screen bg-background" dir="rtl">
      {/* Header */}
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

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome */}
        <section className="mb-8">
          <p className="text-muted mb-2">خوش آمدی 👋</p>

          <h2 className="text-3xl font-bold">
            {user?.name || "کاربر عزیز"}
          </h2>

          <p className="text-muted mt-2" dir="ltr">
            {user?.email}
          </p>
        </section>

        {/* Date selector */}
        <section className="bg-surface border border-border rounded-2xl p-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg">
                خلاصه تغذیه روزانه
              </h3>

              <p className="text-muted text-sm mt-1">
                اطلاعات تغذیه را برای تاریخ دلخواه بررسی کن.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="summary-date" className="text-sm">
                تاریخ:
              </label>

              <input
                id="summary-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-2 outline-none focus:border-primary"
              />
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-2xl border border-[var(--danger)] bg-surface text-[var(--danger)] p-4">
            {error}
          </div>
        )}

        {/* Loading summary */}
        {summaryLoading && (
          <div className="bg-surface border border-border rounded-2xl p-6 text-center mb-6">
            <p className="text-muted">
              در حال دریافت اطلاعات تغذیه...
            </p>
          </div>
        )}

        {/* Calorie summary */}
        {!summaryLoading && summary && (
          <>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
              {/* Consumed calories */}
              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🔥</div>

                <p className="text-muted text-sm mb-2">
                  کالری مصرف‌شده
                </p>

                <h3 className="text-3xl font-bold text-primary">
                  {formatNumber(consumed?.calories ?? 0)}
                </h3>

                <p className="text-muted text-sm mt-2">
                  کیلوکالری
                </p>
              </div>

              {/* Daily target */}
              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🎯</div>

                <p className="text-muted text-sm mb-2">
                  هدف کالری روزانه
                </p>

                <h3 className="text-3xl font-bold">
                  {targets
                    ? formatNumber(targets.calories)
                    : "ثبت نشده"}
                </h3>

                <p className="text-muted text-sm mt-2">
                  کیلوکالری
                </p>
              </div>

              {/* Remaining calories */}
              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🌱</div>

                <p className="text-muted text-sm mb-2">
                  کالری باقی‌مانده
                </p>

                <h3 className="text-3xl font-bold">
                  {remaining
                    ? formatNumber(remaining.calories)
                    : "نامشخص"}
                </h3>

                <p className="text-muted text-sm mt-2">
                  کیلوکالری
                </p>
              </div>
            </section>

            {/* Calorie progress */}
            <section className="bg-surface border border-border rounded-2xl p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-lg">
                  پیشرفت کالری روزانه
                </h3>

                <span className="font-bold text-primary">
                  {targets
                    ? formatNumber(calorieProgress) + "٪"
                    : "بدون هدف"}
                </span>
              </div>

              <div className="w-full h-4 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{
                    width: calorieProgress + "%",
                  }}
                />
              </div>

              <div className="flex justify-between text-sm text-muted mt-3">
                <span>
                  مصرف: {formatNumber(consumed?.calories ?? 0)}
                </span>

                <span>
                  هدف:{" "}
                  {targets
                    ? formatNumber(targets.calories)
                    : "ثبت نشده"}
                </span>
              </div>
            </section>

            {/* Macronutrients */}
            <section className="mb-6">
              <h3 className="text-xl font-bold mb-5">
                مواد مغذی مصرف‌شده
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Protein */}
                <div className="bg-surface border border-border rounded-2xl p-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold">پروتئین</h4>
                    <span className="text-xl">🥚</span>
                  </div>

                  <p className="text-2xl font-bold">
                    {formatNumber(consumed?.protein ?? 0)}
                    <span className="text-sm text-muted mr-2">
                      گرم
                    </span>
                  </p>

                  {targets && (
                    <p className="text-sm text-muted mt-2">
                      هدف: {formatNumber(targets.protein)} گرم
                    </p>
                  )}

                  <div className="w-full h-2 rounded-full bg-surface-muted mt-4 overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{
                        width:
                          getProgress(
                            consumed?.protein ?? 0,
                            targets?.protein ?? null
                          ) + "%",
                      }}
                    />
                  </div>

                  {remaining && (
                    <p className="text-sm text-muted mt-3">
                      باقی‌مانده: {formatNumber(remaining.protein)} گرم
                    </p>
                  )}
                </div>

                {/* Carbohydrates */}
                <div className="bg-surface border border-border rounded-2xl p-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold">کربوهیدرات</h4>
                    <span className="text-xl">🍚</span>
                  </div>

                  <p className="text-2xl font-bold">
                    {formatNumber(consumed?.carbohydrates ?? 0)}
                    <span className="text-sm text-muted mr-2">
                      گرم
                    </span>
                  </p>

                  {targets && (
                    <p className="text-sm text-muted mt-2">
                      هدف: {formatNumber(targets.carbohydrates)} گرم
                    </p>
                  )}

                  <div className="w-full h-2 rounded-full bg-surface-muted mt-4 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{
                        width:
                          getProgress(
                            consumed?.carbohydrates ?? 0,
                            targets?.carbohydrates ?? null
                          ) + "%",
                      }}
                    />
                  </div>

                  {remaining && (
                    <p className="text-sm text-muted mt-3">
                      باقی‌مانده:{" "}
                      {formatNumber(remaining.carbohydrates)} گرم
                    </p>
                  )}
                </div>

                {/* Fat */}
                <div className="bg-surface border border-border rounded-2xl p-6">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-bold">چربی</h4>
                    <span className="text-xl">🥑</span>
                  </div>

                  <p className="text-2xl font-bold">
                    {formatNumber(consumed?.fat ?? 0)}
                    <span className="text-sm text-muted mr-2">
                      گرم
                    </span>
                  </p>

                  {targets && (
                    <p className="text-sm text-muted mt-2">
                      هدف: {formatNumber(targets.fat)} گرم
                    </p>
                  )}

                  <div className="w-full h-2 rounded-full bg-surface-muted mt-4 overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{
                        width:
                          getProgress(
                            consumed?.fat ?? 0,
                            targets?.fat ?? null
                          ) + "%",
                      }}
                    />
                  </div>

                  {remaining && (
                    <p className="text-sm text-muted mt-3">
                      باقی‌مانده: {formatNumber(remaining.fat)} گرم
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Meal count */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🍽️</div>

                <p className="text-muted text-sm mb-2">
                  وعده‌های ثبت‌شده
                </p>

                <h3 className="text-3xl font-bold">
                  {formatNumber(summary.meal_count)}
                </h3>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">📅</div>

                <p className="text-muted text-sm mb-2">
                  تاریخ گزارش
                </p>

                <h3 className="text-lg font-bold" dir="ltr">
                  {summary.date}
                </h3>
              </div>
            </section>
          </>
        )}

        {/* Welcome banner */}
        
        <section className="rounded-3xl bg-surface-muted border border-border p-8 mb-8">
          <h3 className="text-2xl font-bold text-primary mb-3">
            به مسیر سلامتی خوش آمدی!
          </h3>

          <p className="text-muted leading-8">
            از اینجا می‌توانی وعده‌های غذایی، کالری مصرفی و روند
            تغذیه خودت را مدیریت کنی. اطلاعات این داشبورد از
            پایگاه داده و API پروژه دریافت می‌شوند.
          </p>
        </section>

        {/* Feature cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">

          {/* ثبت وعده غذایی */}
          <button
            type="button"
            onClick={() => router.push("/dashboard/meals/new")}
            className="w-full text-right bg-surface border border-border rounded-2xl p-6 transition hover:border-primary hover:shadow-lg hover:-translate-y-1 cursor-pointer"
          >
            <div className="text-3xl mb-4">🍽️</div>

            <h3 className="font-bold text-lg mb-2">
              ثبت وعده‌های غذایی
            </h3>

            <p className="text-muted text-sm leading-7">
              ثبت و مدیریت وعده‌های غذایی روزانه
            </p>

            <div className="mt-4 text-primary font-semibold text-sm">
              ثبت وعده جدید ←
            </div>
          </button>

          {/* Calorie calculation */}
          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-4">🔥</div>

            <h3 className="font-bold text-lg mb-2">
              محاسبه کالری
            </h3>

            <p className="text-muted text-sm leading-7">
              بررسی کالری و مواد مغذی مصرف‌شده
            </p>
          </div>

          {/* Nutrition report */}
          <button
            type="button"
            onClick={() => router.push("/dashboard/reports")}
            className="w-full text-right bg-surface border border-border rounded-2xl p-6 transition hover:border-primary hover:shadow-lg hover:-translate-y-1 cursor-pointer"
          >
            <div className="text-3xl mb-4">📊</div>

            <h3 className="font-bold text-lg mb-2">
              گزارش تغذیه
            </h3>

            <p className="text-muted text-sm leading-7">
              مشاهده روند و تاریخچه تغذیه
            </p>

            <div className="mt-4 text-primary font-semibold text-sm">
              مشاهده گزارش ←
            </div>
          </button>

        </section>
      </div>
    </main>
  );
}