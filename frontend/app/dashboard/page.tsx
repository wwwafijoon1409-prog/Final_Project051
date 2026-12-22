"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";

type User = { id: number; name: string; email: string };
type NutritionValues = { calories: number; protein: number; carbohydrates: number; fat: number };
type DailySummary = {
  date: string;
  meal_count: number;
  consumed: NutritionValues;
  targets: NutritionValues | null;
  remaining: NutritionValues | null;
};
type MealItem = { id: number; calories: number; food?: { name: string } };
type Meal = { id: number; meal_type: string; meal_date: string; items: MealItem[] };

const API_URL = "http://127.0.0.1:8000/api";
const formatNumber = (value: number) => new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(value);
const getToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const getProgress = (consumed: number, target: number | null | undefined) =>
  target && target > 0 ? Math.min((consumed / target) * 100, 100) : 0;

const mealLabels: Record<string, string> = {
  breakfast: "صبحانه",
  morning_snack: "میان‌وعده صبح",
  lunch: "ناهار",
  afternoon_snack: "میان‌وعده عصر",
  dinner: "شام",
  other: "میان‌وعده",
};

const jalaliPartsFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", month: "numeric", day: "numeric" });
const jalaliMonthFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" });
const jalaliDayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
const persianWeekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function getJalaliMonthKey(date: Date) {
  const parts = jalaliPartsFormatter.formatToParts(date);
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}`;
}

function getJalaliMonthStart(date: Date) {
  const start = new Date(date);
  start.setHours(12, 0, 0, 0);
  const monthKey = getJalaliMonthKey(start);
  for (let count = 0; count < 31; count += 1) {
    const previous = new Date(start);
    previous.setDate(start.getDate() - 1);
    if (getJalaliMonthKey(previous) !== monthKey) break;
    start.setTime(previous.getTime());
  }
  return start;
}

function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getJalaliCalendarDays(monthDate: string) {
  if (!monthDate) return { title: "", offset: 0, days: [] as { value: string; number: string }[] };
  const monthStart = getJalaliMonthStart(new Date(`${monthDate}T12:00:00`));
  const monthKey = getJalaliMonthKey(monthStart);
  const offset = (monthStart.getDay() + 1) % 7;
  const days: { value: string; number: string }[] = [];
  const current = new Date(monthStart);
  while (getJalaliMonthKey(current) === monthKey) {
    days.push({ value: toIsoDate(current), number: jalaliDayFormatter.format(current) });
    current.setDate(current.getDate() + 1);
  }
  return { title: jalaliMonthFormatter.format(monthStart), offset, days };
}

function shiftJalaliMonth(monthDate: string, amount: number) {
  const current = getJalaliMonthStart(new Date(`${monthDate}T12:00:00`));
  current.setDate(current.getDate() + (amount < 0 ? -1 : 35));
  return toIsoDate(getJalaliMonthStart(current));
}

function getWeekDays(selectedDate: string) {
  const selected = new Date(`${selectedDate}T12:00:00`);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(selected);
    date.setDate(selected.getDate() - 3 + index);
    const isoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return {
      value: isoDate,
      day: new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" }).format(date),
      weekday: new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(date),
      month: new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long" }).format(date),
    };
  });
}

function getMealCalories(meal: Meal) {
  return meal.items?.reduce((total, item) => total + Number(item.calories || 0), 0) ?? 0;
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState("");
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("preview") === "1") {
      const previewDate = getToday();
      // Initialize this client-only preview from the explicit URL flag.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreviewMode(true);
      setUser({ id: 0, name: "Afsoon", email: "" });
      setSelectedDate(previewDate);
      setSummary({
        date: previewDate,
        meal_count: 2,
        consumed: { calories: 480, carbohydrates: 54, protein: 16.2, fat: 11.2 },
        targets: { calories: 1115, carbohydrates: 220, protein: 80, fat: 60 },
        remaining: { calories: 635, carbohydrates: 166, protein: 63.8, fat: 48.8 },
      });
      setMeals([
        { id: 1, meal_type: "breakfast", meal_date: previewDate, items: [{ id: 1, calories: 240, food: { name: "غلات کامل و شیر" } }] },
        { id: 2, meal_type: "lunch", meal_date: previewDate, items: [{ id: 2, calories: 240, food: { name: "سالاد سبزیجات" } }] },
      ]);
      setLoading(false);
      return;
    }
    const token = localStorage.getItem("smart_diet_token");
    const savedUser = localStorage.getItem("smart_diet_user");
    if (!token || !savedUser) {
      router.replace("/auth/login");
      return;
    }
    try {
      // Auth state is read client-side after hydration to avoid a localStorage hydration mismatch.
      setUser(JSON.parse(savedUser) as User);
      setSelectedDate(getToday());
      setLoading(false);
    } catch {
      localStorage.removeItem("smart_diet_token");
      localStorage.removeItem("smart_diet_user");
      router.replace("/auth/login");
    }
  }, [router]);

  useEffect(() => {
    if (loading || !selectedDate || previewMode) return;
    let cancelled = false;
    async function fetchDashboardData() {
      const token = localStorage.getItem("smart_diet_token");
      if (!token) {
        router.replace("/auth/login");
        return;
      }
      setSummaryLoading(true);
      setError("");
      try {
        const [summaryResponse, mealsResponse] = await Promise.all([
          fetch(`${API_URL}/daily-summary?date=${selectedDate}`, {
            headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/meals`, {
            headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
          }),
        ]);
        if (summaryResponse.status === 401 || mealsResponse.status === 401) {
          localStorage.removeItem("smart_diet_token");
          localStorage.removeItem("smart_diet_user");
          router.replace("/auth/login");
          return;
        }
        const summaryResult = await summaryResponse.json();
        if (!summaryResponse.ok || !summaryResult.success) throw new Error("دریافت خلاصهٔ امروز ناموفق بود.");
        const mealsResult = mealsResponse.ok ? await mealsResponse.json() : { data: [] };
        const mealData = Array.isArray(mealsResult.data) ? mealsResult.data : mealsResult.data?.data ?? [];
        if (!cancelled) {
          setSummary(summaryResult.data);
          setMeals(mealData.filter((meal: Meal) => meal.meal_date?.slice(0, 10) === selectedDate));
        }
      } catch {
        if (!cancelled) {
          setError("دریافت اطلاعات امروز انجام نشد. اتصال سرور را بررسی کن.");
          setSummary(null);
          setMeals([]);
        }
      } finally {
        if (!cancelled) setSummaryLoading(false);
      }
    }
    fetchDashboardData();
    return () => { cancelled = true; };
  }, [selectedDate, loading, previewMode, router]);

  const weekDays = useMemo(() => selectedDate ? getWeekDays(selectedDate) : [], [selectedDate]);
  const pickerCalendar = useMemo(() => getJalaliCalendarDays(pickerMonth), [pickerMonth]);
  const consumed = summary?.consumed;
  const targets = summary?.targets;
  const remaining = summary?.remaining;
  const calorieProgress = getProgress(consumed?.calories ?? 0, targets?.calories);
  const monthName = weekDays[3]?.month ?? "امروز";
  const macroItems = [
    { label: "کربوهیدرات", value: consumed?.carbohydrates ?? 0, target: targets?.carbohydrates, unit: "گرم", color: "carb", icon: "◈" },
    { label: "پروتئین", value: consumed?.protein ?? 0, target: targets?.protein, unit: "گرم", color: "protein", icon: "✳" },
    { label: "چربی", value: consumed?.fat ?? 0, target: targets?.fat, unit: "گرم", color: "fat", icon: "◉" },
  ];

  if (loading) {
    return <main className="nutrition-dashboard dashboard-loading" dir="rtl"><span className="loading-leaf">✳</span><p>داشبوردت را آماده می‌کنیم…</p></main>;
  }

  return (
    <main className="nutrition-dashboard" dir="rtl">
      <section className="dashboard-welcome">
        <div><h1>سلام {user?.name || "دوست من"} <span aria-hidden="true">🌱</span></h1><p>از همین امروز، سبک‌تر و سالم‌تر زندگی کن.</p></div>
        <div className="welcome-meta">{previewMode && <span className="preview-badge">پیش‌نمایش · دادهٔ نمونه</span>}<span className="welcome-date">{new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${selectedDate}T12:00:00`))}</span></div>
      </section>
      <div className="overview-grid">
        <div className="overview-primary">
          <div className="overview-feature-grid">
            <article className="challenge-card">
              <div className="challenge-copy">
                <h1>۵ روز برای<br />حالِ بهتر 🔥</h1>
              </div>
              <div className="challenge-art" aria-hidden="true">
                <Image src="/challenge-banner-clean.png" alt="" width={1162} height={710} priority sizes="(max-width: 650px) 100vw, 50vw" className="challenge-photo" />
              </div>
              <Link href="/dashboard/meals/new" className="challenge-arrow" aria-label="شروع چالش پنج روزه" title="شروع چالش">
                <span className="sr-only">شروع چالش</span>
              </Link>
            </article>

            <article className="activity-card">
              <div className="activity-heading">
                <div><span className="activity-kicker">خلاصهٔ امروز</span><h2>فعالیت روزانه</h2></div>
                <span className="activity-icon" aria-hidden="true">⌁</span>
              </div>
              <p className="activity-calories">{formatNumber(consumed?.calories ?? 0)} <span>کیلوکالری مصرف‌شده</span></p>
              <div className="activity-chart" aria-label="نمای گرافیکی روند روزانه">
                <svg viewBox="0 0 380 132" role="img" aria-hidden="true">
                  <path d="M2 91 C34 103 43 55 77 61 S126 100 160 72 205 21 238 46 270 105 308 75 345 36 378 49" />
                  <path d="M2 66 C42 48 56 102 94 91 S142 36 176 53 219 101 251 84 298 43 326 62 356 99 378 89" />
                  <path d="M2 104 C30 83 56 78 83 82 S127 101 156 95 201 70 230 76 277 113 310 95 350 71 378 79" />
                  <circle cx="288" cy="71" r="8" />
                </svg>
                <span className="chart-time">امروز · {selectedDate ? new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date()) : ""}</span>
              </div>
            </article>
          </div>

          {error && <div className="dashboard-alert" role="alert">{error}</div>}

          <div className="overview-lower-grid">
            <section className="recap-section">
              <div className="section-heading"><h2>مرور روزانه</h2><span className="section-subtitle">مواد مغذی امروز</span></div>
              <div className="recap-card">
                {macroItems.map((item) => {
                  const progress = getProgress(item.value, item.target);
                  return (
                    <div className="macro-row" key={item.label}>
                      <div className={`macro-icon ${item.color}`} aria-hidden="true">{item.icon}</div>
                      <div className="macro-info">
                        <div className="macro-label-line"><span>{item.label}</span><strong>{formatNumber(progress)}٪</strong></div>
                        <div className="macro-track"><span className={item.color} style={{ width: `${progress}%` }} /></div>
                        <small>{formatNumber(item.value)} {item.unit}{item.target ? ` از ${formatNumber(item.target)} ${item.unit}` : " مصرف‌شده"}</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="daily-calories-section">
              <div className="section-heading"><h2>وعده‌های امروز</h2><Link href="/dashboard/meals/history">همهٔ وعده‌ها <span aria-hidden="true">←</span></Link></div>
              <div className="meal-list-card">
                {summaryLoading ? <div className="meals-empty">در حال به‌روزرسانی اطلاعات…</div> : meals.length ? meals.slice(0, 3).map((meal, index) => {
                  const calories = getMealCalories(meal);
                  const foodNames = meal.items?.map((item) => item.food?.name).filter(Boolean).slice(0, 2).join("، ");
                  return (
                    <Link href="/dashboard/meals/history" className={`meal-summary-row meal-tone-${index % 3}`} key={meal.id}>
                      <span className="meal-emoji" aria-hidden="true">{["🥣", "🥗", "🍲"][index % 3]}</span>
                      <span className="meal-summary-copy"><strong>{mealLabels[meal.meal_type] || "وعدهٔ غذایی"}</strong><small>{foodNames || "وعدهٔ ثبت‌شدهٔ امروز"}</small></span>
                      <span className="meal-kcal">{formatNumber(calories)} <small>کیلوکالری</small></span>
                      <span className="meal-arrow" aria-hidden="true">→</span>
                    </Link>
                  );
                }) : (
                  <div className="meals-empty"><span aria-hidden="true">🍽️</span><strong>هنوز وعده‌ای ثبت نکرده‌ای</strong><small>با ثبت اولین وعده، این بخش کامل می‌شود.</small><Link href="/dashboard/meals/new">ثبت وعدهٔ جدید <span aria-hidden="true">←</span></Link></div>
                )}
                <div className="meal-list-footer">
                  <span className="meal-remaining-label" dir="rtl">باقی‌ماندهٔ امروز</span><i><b style={{ width: `${Math.max(8, 100 - calorieProgress)}%` }} /></i>
                  <strong>{formatNumber(remaining?.calories ?? Math.max(0, (targets?.calories ?? 0) - (consumed?.calories ?? 0)))} <small>کیلوکالری</small></strong>
                  <Link className="add-meal-button" href="/dashboard/meals/new" aria-label="افزودن وعده">＋</Link>
                </div>
              </div>
            </section>
          </div>
        </div>

        <aside className="overview-aside">
          <section className="calendar-card">
            <div className="calendar-heading"><h2>{monthName}</h2><div><button type="button" onClick={() => setSelectedDate((date) => { const next = new Date(`${date}T12:00:00`); next.setDate(next.getDate() - 7); return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`; })} aria-label="هفتهٔ قبل">‹</button><button type="button" onClick={() => setSelectedDate((date) => { const next = new Date(`${date}T12:00:00`); next.setDate(next.getDate() + 7); return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`; })} aria-label="هفتهٔ بعد">›</button></div></div>
            <div className="calendar-week" role="group" aria-label="انتخاب روز">
              {weekDays.map((day) => <button key={day.value} type="button" className={day.value === selectedDate ? "selected" : ""} onClick={() => setSelectedDate(day.value)}><small>{day.weekday}</small><strong>{day.day}</strong>{day.value === getToday() && <i />}</button>)}
            </div>
            <div className="calendar-date-picker">
              <span>انتخاب تاریخ شمسی</span>
              <button type="button" className="jalali-picker-trigger" aria-label="باز کردن تقویم شمسی" aria-expanded={pickerOpen} onClick={() => { setPickerMonth(selectedDate || getToday()); setPickerOpen((open) => !open); }}>انتخاب تاریخ <span aria-hidden="true">▦</span></button>
              {pickerOpen && <div className="jalali-picker" role="dialog" aria-label="تقویم شمسی">
                <div className="jalali-picker-heading"><button type="button" aria-label="ماه قبل" onClick={() => setPickerMonth((date) => shiftJalaliMonth(date, -1))}>‹</button><strong>{pickerCalendar.title}</strong><button type="button" aria-label="ماه بعد" onClick={() => setPickerMonth((date) => shiftJalaliMonth(date, 1))}>›</button></div>
                <div className="jalali-picker-grid jalali-picker-weekdays" aria-hidden="true">{persianWeekdays.map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
                <div className="jalali-picker-grid">{Array.from({ length: pickerCalendar.offset }, (_, index) => <span className="jalali-picker-empty" key={`empty-${index}`} />)}{pickerCalendar.days.map((day) => <button type="button" key={day.value} className={day.value === selectedDate ? "selected" : ""} aria-pressed={day.value === selectedDate} onClick={() => { setSelectedDate(day.value); setPickerOpen(false); }}>{day.number}</button>)}</div>
              </div>}
            </div>
          </section>

          <section className="budget-card">
            <div className="budget-heading"><h2>بودجهٔ کالری</h2><span>امروز</span></div>
            <div className="calorie-gauge" style={{ "--progress": `${calorieProgress}%` } as CSSProperties}>
              <div className="gauge-inner"><span className="gauge-measure"><span className="gauge-value">{formatNumber(consumed?.calories ?? 0)}</span><small>کیلوکالری</small></span><span className="gauge-caption">مصرف‌شده</span></div>
            </div>
            <div className="budget-footer"><span>هدف روزانه</span><strong>{targets ? formatNumber(targets.calories) : "ثبت نشده"} <small>کیلوکالری</small></strong></div>
            <div className="budget-progress"><span style={{ width: `${calorieProgress}%` }} /></div>
            <p className="budget-note">{targets ? `${formatNumber(remaining?.calories ?? 0)} کیلوکالری تا هدف روزانه` : "برای دیدن بودجه، هدفت را ثبت کن."}</p>
          </section>

          <section className="water-card">
            <Image src="/water-reminder-photo.png" alt="Drink 10 Cups Water — 80%" width={405} height={193} unoptimized className="water-reference-image" />
          </section>
        </aside>
      </div>
    </main>
  );
}
