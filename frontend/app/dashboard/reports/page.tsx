"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Nutrition = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

type DailySummary = {
  date: string;
  meal_count: number;
  consumed: Nutrition;
  targets: Nutrition | null;
  remaining: Nutrition | null;
};

type WeeklyData = {
  date: string;
  calories: number;
  meals: number;
};

const API_URL = "http://127.0.0.1:8000/api";

const nf = new Intl.NumberFormat("fa-IR", {
  maximumFractionDigits: 1,
});

function formatNumber(value: number) {
  return nf.format(value);
}

function dateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getToday() {
  return dateKey(new Date());
}

function getLastSevenDays() {
  const days: string[] = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    days.push(dateKey(date));
  }

  return days;
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatShortDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("fa-IR", {
    month: "short",
    day: "numeric",
  });
}

function getProgress(consumed: number, target: number | null) {
  if (!target || target <= 0) return 0;
  return Math.min((consumed / target) * 100, 100);
}

function getAnalysis(consumed: number, target: number | null) {
  if (!target) {
    return "برای تحلیل میزان مصرف، ابتدا هدف کالری روزانه خود را ثبت کن.";
  }

  if (consumed === 0) {
    return "برای این روز هنوز غذایی ثبت نشده است.";
  }

  const percent = (consumed / target) * 100;

  if (percent < 50) {
    return "کالری ثبت‌شده کمتر از نصف هدف روزانه است. بررسی کن که تمام وعده‌ها ثبت شده باشند.";
  }

  if (percent < 90) {
    return "مصرف کالری هنوز به هدف روزانه نرسیده است.";
  }

  if (percent <= 110) {
    return "مصرف کالری به محدوده نزدیک هدف روزانه رسیده است.";
  }

  return "مصرف کالری از هدف روزانه بیشتر شده است.";
}

function MacroCard({
  title,
  value,
  target,
  color,
}: {
  title: string;
  value: number;
  target: number | null;
  color: string;
}) {
  const percent = getProgress(value, target);

  return (
    <div className="bg-surface border border-border rounded-2xl p-5">
      <h3 className="font-bold mb-3">{title}</h3>

      <p className="text-2xl font-bold">
        {formatNumber(value)}
        <span className="text-sm text-muted mr-2">گرم</span>
      </p>

      <p className="text-sm text-muted mt-2">
        هدف: {target !== null ? formatNumber(target) + " گرم" : "ثبت نشده"}
      </p>

      <div className="w-full h-2 rounded-full bg-surface-muted mt-4 overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      {target !== null && (
        <p className="text-xs text-muted mt-2">
          {formatNumber(percent)}٪ از هدف
        </p>
      )}
    </div>
  );
}

export default function NutritionReportPage() {
  const router = useRouter();

  const [selectedDate, setSelectedDate] = useState("");
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [week, setWeek] = useState<WeeklyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedDate(getToday());
  }, []);

  useEffect(() => {
    if (!selectedDate) return;

    const token = localStorage.getItem("smart_diet_token");
    const savedUser = localStorage.getItem("smart_diet_user");

    if (!token || !savedUser) {
      router.replace("/auth/login");
      return;
    }

    let cancelled = false;

    async function fetchReport() {
      setLoading(true);
      setError("");

      try {
        // گزارش روز انتخاب‌شده
        const dailyResponse = await fetch(
          `${API_URL}/daily-summary?date=${selectedDate}`,
          {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (dailyResponse.status === 401) {
          localStorage.removeItem("smart_diet_token");
          localStorage.removeItem("smart_diet_user");
          router.replace("/auth/login");
          return;
        }

        const dailyResult = await dailyResponse.json();

        if (!dailyResponse.ok || !dailyResult.success) {
          throw new Error("دریافت گزارش روزانه ناموفق بود.");
        }

        // دریافت اطلاعات ۷ روز اخیر
        const dates = getLastSevenDays();

        const weeklyResults = await Promise.all(
          dates.map(async (date) => {
            const response = await fetch(
              `${API_URL}/daily-summary?date=${date}`,
              {
                headers: {
                  Accept: "application/json",
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
              throw new Error("دریافت اطلاعات نمودار هفتگی ناموفق بود.");
            }

            return {
              date,
              calories: Number(result.data.consumed.calories ?? 0),
              meals: Number(result.data.meal_count ?? 0),
            };
          })
        );

        if (!cancelled) {
          setSummary(dailyResult.data);
          setWeek(weeklyResults);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "ارتباط با سرور برقرار نشد."
          );
          setSummary(null);
          setWeek([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchReport();

    return () => {
      cancelled = true;
    };
  }, [selectedDate, router]);

  // محاسبه جای میله‌های نمودار
  const chartBars = useMemo(() => {
    const width = 700;
    const chartHeight = 175;
    const top = 30;
    const padding = 45;

    const maxValue = Math.max(
      1,
      ...week.map((item) => item.calories),
      summary?.targets?.calories ?? 0
    );

    const slotWidth = (width - padding * 2) / 7;
    const barWidth = Math.min(42, slotWidth * 0.6);

    return week.map((item, index) => {
      // قدیمی‌ترین روز سمت راست، جدیدترین روز سمت چپ
      const centerX =
        width - padding - slotWidth * (index + 0.5);

      const barHeight =
        (item.calories / maxValue) * chartHeight;

      return {
        ...item,
        x: centerX - barWidth / 2,
        centerX,
        y: top + chartHeight - barHeight,
        height: barHeight,
        width: barWidth,
      };
    });
  }, [week, summary]);

  const weeklyTotal = week.reduce(
    (total, item) => total + item.calories,
    0
  );

  const weeklyAverage = week.length
    ? weeklyTotal / 7
    : 0;

  const activeDays = week.filter(
    (item) => item.meals > 0
  ).length;

  if (!selectedDate || loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted">
          در حال بارگذاری گزارش تغذیه...
        </p>
      </main>
    );
  }

  const consumed = summary?.consumed;
  const targets = summary?.targets;

  return (
    <main
      className="min-h-screen bg-background p-4 sm:p-6 lg:p-8"
      dir="rtl"
    >
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-primary">
              گزارش تغذیه
            </h1>

            <p className="text-muted mt-2">
              تحلیل مصرف کالری و مواد مغذی
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="rounded-xl border border-border px-5 py-3 hover:bg-surface transition"
          >
            بازگشت به داشبورد
          </button>
        </header>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 text-red-700 p-4">
            {error}
          </div>
        )}

        {/* Date selection */}
        <section className="bg-surface border border-border rounded-2xl p-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-bold text-lg">
                گزارش روز انتخاب‌شده
              </h2>

              <p className="text-muted text-sm mt-1">
                تاریخ موردنظر را برای بررسی انتخاب کن.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor="report-date">تاریخ:</label>

              <input
                id="report-date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-2"
              />
            </div>
          </div>
        </section>

        {!summary ? (
          <div className="bg-surface border border-border rounded-2xl p-8 text-center text-muted">
            گزارشی برای نمایش وجود ندارد.
          </div>
        ) : (
          <>
            {/* Summary cards */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">

              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🔥</div>
                <p className="text-muted text-sm">کالری مصرف‌شده</p>

                <h3 className="text-3xl font-bold text-primary mt-2">
                  {formatNumber(consumed?.calories ?? 0)}
                </h3>

                <p className="text-xs text-muted mt-2">
                  کیلوکالری
                </p>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🎯</div>
                <p className="text-muted text-sm">هدف کالری</p>

                <h3 className="text-3xl font-bold mt-2">
                  {targets
                    ? formatNumber(targets.calories)
                    : "—"}
                </h3>

                <p className="text-xs text-muted mt-2">
                  کیلوکالری
                </p>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">🍽️</div>
                <p className="text-muted text-sm">تعداد وعده‌ها</p>

                <h3 className="text-3xl font-bold mt-2">
                  {formatNumber(summary.meal_count)}
                </h3>

                <p className="text-xs text-muted mt-2">
                  وعده ثبت‌شده
                </p>
              </div>

              <div className="bg-surface border border-border rounded-2xl p-6">
                <div className="text-3xl mb-3">📅</div>
                <p className="text-muted text-sm">تاریخ گزارش</p>

                <h3 className="text-lg font-bold mt-2">
                  {formatDate(summary.date)}
                </h3>
              </div>
            </section>

            {/* Calorie progress */}
            <section className="bg-surface border border-border rounded-2xl p-6 mb-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="font-bold text-lg">
                  میزان تحقق هدف کالری
                </h2>

                <span className="font-bold text-primary">
                  {targets
                    ? `${formatNumber(
                        getProgress(
                          consumed?.calories ?? 0,
                          targets.calories
                        )
                      )}٪`
                    : "بدون هدف"}
                </span>
              </div>

              <div className="w-full h-4 rounded-full bg-surface-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{
                    width: `${getProgress(
                      consumed?.calories ?? 0,
                      targets?.calories ?? null
                    )}%`,
                  }}
                />
              </div>

              <div className="flex justify-between text-sm text-muted mt-3">
                <span>
                  مصرف: {formatNumber(consumed?.calories ?? 0)}
                </span>

                <span>
                  هدف: {targets
                    ? formatNumber(targets.calories)
                    : "ثبت نشده"}
                </span>
              </div>

              <div className="mt-4 rounded-xl bg-background p-4 leading-7 text-sm">
                {getAnalysis(
                  consumed?.calories ?? 0,
                  targets?.calories ?? null
                )}
              </div>
            </section>

            {/* Macronutrients */}
            <section className="mb-8">
              <h2 className="text-xl font-bold mb-5">
                تحلیل مواد مغذی
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <MacroCard
                  title="پروتئین"
                  value={consumed?.protein ?? 0}
                  target={targets?.protein ?? null}
                  color="bg-blue-500"
                />

                <MacroCard
                  title="کربوهیدرات"
                  value={consumed?.carbohydrates ?? 0}
                  target={targets?.carbohydrates ?? null}
                  color="bg-amber-500"
                />

                <MacroCard
                  title="چربی"
                  value={consumed?.fat ?? 0}
                  target={targets?.fat ?? null}
                  color="bg-emerald-500"
                />
              </div>
            </section>
          </>
        )}

        {/* Weekly calorie chart */}
        <section className="bg-surface border border-border rounded-2xl p-6 mb-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold">
              نمودار کالری ۷ روز اخیر
            </h2>

            <p className="text-muted text-sm mt-2">
              قدیمی‌ترین روز سمت راست و جدیدترین روز سمت چپ
            </p>
          </div>

          {week.length === 0 ? (
            <div className="py-12 text-center text-muted">
              داده‌ای برای نمایش نمودار وجود ندارد.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 700 250"
                className="w-full min-w-[550px]"
                role="img"
                aria-label="نمودار کالری هفت روز اخیر"
              >
                {/* Grid */}
                {[0, 1, 2, 3].map((index) => {
                  const y = 30 + index * 58;

                  return (
                    <line
                      key={index}
                      x1="25"
                      x2="675"
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      opacity="0.08"
                      strokeDasharray="5 5"
                    />
                  );
                })}

                {/* Bars */}
                {chartBars.map((bar) => (
                  <g key={bar.date}>
                    <rect
                      x={bar.x}
                      y={bar.y}
                      width={bar.width}
                      height={Math.max(bar.height, 2)}
                      rx="7"
                      fill="var(--color-primary, #315f4c)"
                      opacity={bar.calories > 0 ? "0.85" : "0.2"}
                    />

                    {bar.calories > 0 && (
                      <text
                        x={bar.centerX}
                        y={Math.max(bar.y - 8, 18)}
                        textAnchor="middle"
                        fontSize="11"
                        fill="currentColor"
                      >
                        {formatNumber(bar.calories)}
                      </text>
                    )}

                    <text
                      x={bar.centerX}
                      y="232"
                      textAnchor="middle"
                      fontSize="12"
                      fill="currentColor"
                    >
                      {formatShortDate(bar.date)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        {/* Weekly statistics */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          <div className="bg-surface border border-border rounded-2xl p-6">
            <p className="text-sm text-muted">
              مجموع کالری هفتگی
            </p>

            <h3 className="text-2xl font-bold mt-2">
              {formatNumber(weeklyTotal)}
            </h3>

            <p className="text-xs text-muted mt-2">
              کیلوکالری
            </p>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6">
            <p className="text-sm text-muted">
              میانگین کالری روزانه
            </p>

            <h3 className="text-2xl font-bold mt-2">
              {formatNumber(weeklyAverage)}
            </h3>

            <p className="text-xs text-muted mt-2">
              میانگین ۷ روز
            </p>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6">
            <p className="text-sm text-muted">
              روزهای ثبت غذا
            </p>

            <h3 className="text-2xl font-bold mt-2">
              {formatNumber(activeDays)} از ۷
            </h3>

            <p className="text-xs text-muted mt-2">
              روز دارای حداقل یک وعده
            </p>
          </div>
        </section>

        {/* Report explanation */}
        <section className="bg-surface border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-3">
            درباره گزارش
          </h2>

          <p className="text-muted text-sm leading-8">
            اطلاعات این گزارش بر اساس وعده‌های غذایی ثبت‌شده و اهداف تغذیه‌ای
            محاسبه می‌شود. روزهایی که هیچ غذایی ثبت نشده، با مقدار صفر در
            نمودار نمایش داده می‌شوند؛ بنابراین صفر بودن مقدار لزوماً به معنی
            مصرف واقعی صفر نیست و ممکن است ثبت غذا انجام نشده باشد.
          </p>
        </section>

      </div>
    </main>
  );
}