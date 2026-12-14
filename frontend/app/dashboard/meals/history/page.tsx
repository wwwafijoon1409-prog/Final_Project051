"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

interface MealItem {
  id: number;
  quantity_grams: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  food?: { name: string; slug?: string };
}

interface Meal {
  id: number;
  meal_type: string;
  meal_date: string;
  notes?: string;
  items: MealItem[];
}

type Totals = { calories: number; protein: number; carbohydrates: number; fat: number };
type WeekDay = { iso: string; weekday: string; day: string; month: string };

const API_URL = "/auth-api";
const mealTypeLabels: Record<string, string> = {
  breakfast: "صبحانه",
  morning_snack: "میان‌وعده صبح",
  lunch: "ناهار",
  afternoon_snack: "میان‌وعده عصر",
  dinner: "شام",
  other: "میان‌وعده",
};
const mealFilters = [
  { value: "all", label: "همه وعده‌ها" },
  { value: "breakfast", label: "صبحانه" },
  { value: "lunch", label: "ناهار" },
  { value: "snack", label: "میان‌وعده" },
  { value: "dinner", label: "شام" },
];
const faNumber = (value: number, digits = 0) => new Intl.NumberFormat("fa-IR", { maximumFractionDigits: digits }).format(value);
const jalaliPartsFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric", month: "numeric", day: "numeric" });
const jalaliMonthFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" });
const jalaliDayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
const persianWeekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function jalaliMonthKey(date: Date) {
  const parts = jalaliPartsFormatter.formatToParts(date);
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}`;
}
function jalaliMonthStart(date: Date) {
  const start = new Date(date);
  start.setHours(12, 0, 0, 0);
  const key = jalaliMonthKey(start);
  for (let count = 0; count < 31; count += 1) {
    const previous = new Date(start);
    previous.setDate(start.getDate() - 1);
    if (jalaliMonthKey(previous) !== key) break;
    start.setTime(previous.getTime());
  }
  return start;
}
function makeJalaliCalendar(monthDate: string) {
  if (!monthDate) return { title: "", offset: 0, days: [] as { iso: string; day: string }[] };
  const start = jalaliMonthStart(parseLocalDate(monthDate));
  const key = jalaliMonthKey(start);
  const days: { iso: string; day: string }[] = [];
  const cursor = new Date(start);
  while (jalaliMonthKey(cursor) === key) {
    days.push({ iso: isoDate(cursor), day: jalaliDayFormatter.format(cursor) });
    cursor.setDate(cursor.getDate() + 1);
  }
  return { title: jalaliMonthFormatter.format(start), offset: (start.getDay() + 1) % 7, days };
}
function shiftJalaliMonth(monthDate: string, amount: number) {
  const date = jalaliMonthStart(parseLocalDate(monthDate));
  date.setDate(date.getDate() + (amount < 0 ? -1 : 35));
  return isoDate(jalaliMonthStart(date));
}

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function todayIso() { return isoDate(new Date()); }
function parseLocalDate(value: string) { return new Date(`${value}T12:00:00`); }
function getWeekDays(selectedDate: string): WeekDay[] {
  if (!selectedDate) return [];
  const selected = parseLocalDate(selectedDate);
  const saturdayOffset = (selected.getDay() + 1) % 7;
  const start = new Date(selected);
  start.setDate(selected.getDate() - saturdayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return {
      iso: isoDate(day),
      weekday: new Intl.DateTimeFormat("fa-IR", { weekday: "short" }).format(day),
      day: new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" }).format(day),
      month: new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long" }).format(day),
    };
  });
}
function mealTotals(meal: Meal): Totals {
  return (meal.items ?? []).reduce((total, item) => ({
    calories: total.calories + Number(item.calories || 0),
    protein: total.protein + Number(item.protein || 0),
    carbohydrates: total.carbohydrates + Number(item.carbohydrates || 0),
    fat: total.fat + Number(item.fat || 0),
  }), { calories: 0, protein: 0, carbohydrates: 0, fat: 0 });
}
function getFoodPhoto(name = "") {
  if (/egg|تخم.?مرغ/.test(name)) return "/meal-foods/egg.jpg";
  if (/potato|سیب.?زمینی/.test(name)) return "/meal-foods/boiled-potato.jpg";
  if (/cucumber|خیار/.test(name)) return "/meal-foods/cucumber.jpg";
  if (/oat|جو.?دوسر/.test(name)) return "/meal-foods/oats.jpg";
  if (/apple|سیب/.test(name)) return "/meal-foods/apple.jpg";
  if (/milk|شیر/.test(name)) return "/meal-foods/milk.jpg";
  if (/yogurt|ماست/.test(name)) return "/meal-foods/yogurt.jpg";
  if (/tomato|گوجه.?فرنگی/.test(name)) return "/meal-foods/tomato.jpg";
  if (/lentil|عدس/.test(name)) return "/meal-foods/lentils.jpg";
  if (/banana|موز/.test(name)) return "/meal-foods/banana.jpg";
  if (/chickpea|نخود/.test(name)) return "/meal-foods/chickpeas.jpg";
  if (/orange|پرتقال/.test(name)) return "/meal-foods/orange.jpg";
  if (/salmon|سالمون/.test(name)) return "/meal-foods/salmon.jpg";
  if (/almond|بادام/.test(name)) return "/meal-foods/almonds.jpg";
  if (/chicken|مرغ/.test(name)) return "/meal-foods/chicken-salad.jpg";
  if (/bread|نان/.test(name)) return "/meal-foods/whole-wheat-bread.jpg";
  if (/rice|برنج/.test(name)) return "/meal-foods/rice.jpg";
  return null;
}
function calorieRingGradient(segments: { value: number; color: string }[], total: number) {
  const visible = segments.filter((segment) => segment.value > 0);
  if (total <= 0 || visible.length === 0) return "#e8ece8";
  if (visible.length === 1) return visible[0].color;
  const gap = 0.8;
  let cursor = 0;
  const stops: string[] = [];
  visible.forEach((segment, index) => {
    const end = cursor + (segment.value / total) * 100;
    const startAt = index === 0 ? 0 : cursor + gap / 2;
    const endAt = index === visible.length - 1 ? 100 : end - gap / 2;
    stops.push(`${segment.color} ${startAt}% ${Math.max(startAt, endAt)}%`);
    if (index < visible.length - 1) stops.push(`#fff ${Math.max(startAt, endAt)}% ${Math.min(100, end + gap / 2)}%`);
    cursor = end;
  });
  return `conic-gradient(${stops.join(", ")})`;
}
function mealIcon(type: string) {
  if (type === "breakfast") return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 13a5 5 0 0 1 10 0M3 14h18M7 18h10M12 2.5v2M5.4 5.4l1.4 1.4m10.4-1.4-1.4 1.4M2.5 10h2m15 0h2" /></svg>;
  if (type === "lunch") return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5h16c-.4 5-3.3 8-8 8s-7.6-3-8-8Z" /><path d="M4 10.5h16M5.2 10.5c1.4-3.3 3.6-5 6.3-5 2.2 0 3.7 1.3 4.5 3.2M15 8.8 20.3 2M17 9.2 21.5 5.3" /></svg>;
  if (type === "dinner") return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19.2 15.1A7.8 7.8 0 0 1 8.9 4.8a7.9 7.9 0 1 0 10.3 10.3Z" /><path d="M17.5 3.5v3m-1.5-1.5h3M20.5 10v2m-1-1h2" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M19.2 15.1A7.8 7.8 0 0 1 8.9 4.8a7.9 7.9 0 1 0 10.3 10.3Z" /><path d="M18 4v3m-1.5-1.5h3" /></svg>;
}
function mealFilterMatches(meal: Meal, filter: string) {
  if (filter === "all") return true;
  if (filter === "snack") return meal.meal_type.includes("snack") || meal.meal_type === "other";
  return meal.meal_type === filter;
}

export default function MealHistoryPage() {
  const router = useRouter();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [todayDate, setTodayDate] = useState("2026-01-01");
  const [filter, setFilter] = useState("all");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const today = todayIso();
    // Initialize client-side dates after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTodayDate(today);
    setSelectedDate(today);
  }, []);
  // fetchMeals is a stable page-level function and changes only data state.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (selectedDate) void fetchMeals(); }, [selectedDate]);

  async function fetchMeals() {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("smart_diet_token");
    if (!token) { router.replace("/login"); return; }
    try {
      const response = await fetch(`${API_URL}/meals`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "دریافت اطلاعات ناموفق بود.");
      const mealData = Array.isArray(result.data) ? result.data : result.data?.data || [];
      setMeals(mealData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت تاریخچه وعده‌ها");
    } finally { setLoading(false); }
  }

  async function deleteMeal(mealId: number) {
    if (!window.confirm("آیا مطمئن هستید که می‌خواهید این وعده غذایی حذف شود؟")) return;
    const token = localStorage.getItem("smart_diet_token");
    try {
      const response = await fetch(`${API_URL}/meals/${mealId}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "حذف وعده ناموفق بود.");
      await fetchMeals();
    } catch (err) {
      alert(err instanceof Error ? err.message : "خطا در حذف وعده غذایی");
    }
  }

  const weekDays = useMemo(() => getWeekDays(selectedDate), [selectedDate]);
  const pickerCalendar = useMemo(() => makeJalaliCalendar(pickerMonth), [pickerMonth]);
  const dateMeals = useMemo(() => meals.filter((meal) => meal.meal_date?.slice(0, 10) === selectedDate), [meals, selectedDate]);
  const visibleMeals = useMemo(() => dateMeals.filter((meal) => mealFilterMatches(meal, filter)), [dateMeals, filter]);
  const dailyTotals = useMemo(() => dateMeals.reduce((sum, meal) => {
    const total = mealTotals(meal);
    return { calories: sum.calories + total.calories, protein: sum.protein + total.protein, carbohydrates: sum.carbohydrates + total.carbohydrates, fat: sum.fat + total.fat };
  }, { calories: 0, protein: 0, carbohydrates: 0, fat: 0 }), [dateMeals]);
  const weekCalories = useMemo(() => weekDays.map((day) => ({
    ...day,
    calories: meals.filter((meal) => meal.meal_date?.slice(0, 10) === day.iso).reduce((sum, meal) => sum + mealTotals(meal).calories, 0),
  })), [meals, weekDays]);
  const weekMax = Math.max(...weekCalories.map((day) => day.calories), 500);
  const macroTotal = dailyTotals.protein + dailyTotals.carbohydrates + dailyTotals.fat || 1;
  const breakfastCalories = dateMeals.filter((meal) => meal.meal_type === "breakfast").reduce((sum, meal) => sum + mealTotals(meal).calories, 0);
  const lunchCalories = dateMeals.filter((meal) => meal.meal_type === "lunch").reduce((sum, meal) => sum + mealTotals(meal).calories, 0);
  const otherMealCalories = Math.max(0, dailyTotals.calories - breakfastCalories - lunchCalories);
  const calorieRingStyle = { background: calorieRingGradient([
    { value: breakfastCalories, color: "#78ae45" },
    { value: lunchCalories, color: "#e48e43" },
    { value: otherMealCalories, color: "#8063d5" },
  ], dailyTotals.calories) };
  const proteinPct = (dailyTotals.protein / macroTotal) * 100;
  const carbsPct = (dailyTotals.carbohydrates / macroTotal) * 100;
  const selectedDateObject = parseLocalDate(selectedDate || todayDate);
  const selectedJalali = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" }).format(selectedDateObject);
  const selectedGregorianMonthYear = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(selectedDateObject);
  const monthLabel = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" }).format(selectedDateObject);

  return (
    <main className="mealHistory" dir="rtl">
      <div className="history-pageTop">
        <div><h1>تاریخچهٔ وعده‌های غذایی</h1><p>بررسی و مدیریت وعده‌های ثبت‌شده</p></div>
        <button type="button" className="history-backButton" onClick={() => router.push("/dashboard")}><span aria-hidden="true">←</span> بازگشت به داشبورد</button>
      </div>
      <section className="history-summaryGrid" aria-label="خلاصهٔ روز">
        <article className="history-dateCard">
          <div className="history-dateHead">
            <div className="history-dateMonth"><strong>{monthLabel}</strong><span aria-hidden="true">|</span><small>{selectedGregorianMonthYear}</small></div>
            <button type="button" className="history-dateButton" aria-label="انتخاب تاریخ شمسی" aria-expanded={datePickerOpen} onClick={() => { setPickerMonth(selectedDate || todayDate); setDatePickerOpen((open) => !open); }}><span>انتخاب تاریخ</span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M7.5 3v4M16.5 3v4M4 9.5h16" /></svg></button>
          </div>
          {datePickerOpen && <div className="history-jalaliPicker" role="dialog" aria-label="تقویم شمسی">
            <div className="history-pickerHeading"><button type="button" aria-label="ماه قبل" onClick={() => setPickerMonth((date) => shiftJalaliMonth(date, -1))}>‹</button><strong>{pickerCalendar.title}</strong><button type="button" aria-label="ماه بعد" onClick={() => setPickerMonth((date) => shiftJalaliMonth(date, 1))}>›</button></div>
            <div className="history-pickerGrid history-pickerWeekdays" aria-hidden="true">{persianWeekdays.map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
            <div className="history-pickerGrid">{Array.from({ length: pickerCalendar.offset }, (_, index) => <span className="history-pickerBlank" key={`blank-${index}`} />)}{pickerCalendar.days.map((day) => <button type="button" key={day.iso} className={selectedDate === day.iso ? "is-selected" : ""} aria-pressed={selectedDate === day.iso} onClick={() => { setSelectedDate(day.iso); setDatePickerOpen(false); }}>{day.day}</button>)}</div>
          </div>}
          <div className="history-weekStrip" role="group" aria-label="انتخاب روز">
            <button type="button" className="history-weekNav" aria-label="هفتهٔ بعد" onClick={() => setSelectedDate((current) => { const date = parseLocalDate(current || todayDate); date.setDate(date.getDate() + 7); return isoDate(date); })}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m9.5 5 7 7-7 7" /></svg></button>
            {weekDays.map((day) => <button type="button" key={day.iso} className={`${selectedDate === day.iso ? "is-selected" : ""}${day.iso === todayDate ? " is-today" : ""}`} onClick={() => setSelectedDate(day.iso)} aria-pressed={selectedDate === day.iso} aria-label={day.iso === todayDate ? `امروز، ${day.day} ${day.month}` : `${day.weekday} ${day.day} ${day.month}`}><small>{day.iso === todayDate ? "امروز" : day.weekday}</small><strong>{day.iso === todayDate ? <><span>{day.day}</span><span>{day.month}</span></> : day.day}</strong>{day.iso === todayDate && <i />}</button>)}
            <button type="button" className="history-weekNav" aria-label="هفتهٔ قبل" onClick={() => setSelectedDate((current) => { const date = parseLocalDate(current || todayDate); date.setDate(date.getDate() - 7); return isoDate(date); })}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m14.5 5-7 7 7 7" /></svg></button>
          </div>
        </article>

        <article className="history-statCard history-calorieCard">
          <span className="history-statTitle">مجموع کالری امروز</span>
          <div className="history-calorieBody">
            <div className="history-calorieCopy">
              <div className="history-calorieMetric" dir="rtl"><strong className={dailyTotals.calories > 1800 ? "is-over-target" : ""}>{faNumber(dailyTotals.calories)}</strong><i>/</i><b>{faNumber(1800)}</b><span>کیلوکالری</span></div>
              <div className="history-miniLegend">
                <span><i className="breakfast" /><strong>صبحانه</strong><b>{faNumber(breakfastCalories)}</b></span>
                <span><i className="lunch" /><strong>ناهار</strong><b>{faNumber(lunchCalories)}</b></span>
                <span><i className="snack" /><strong>میان‌وعده/شام</strong><b>{faNumber(otherMealCalories)}</b></span>
              </div>
            </div>
            <div className="history-calorieRing" style={calorieRingStyle} role="img" aria-label={`تفکیک کالری وعده‌ها: صبحانه ${faNumber(breakfastCalories)}، ناهار ${faNumber(lunchCalories)}، سایر ${faNumber(otherMealCalories)}`} />
          </div>
        </article>

        <article className="history-statCard history-macroCard">
          <span className="history-statTitle">درشت‌مغذی‌های مصرفی</span>
          {[{ label: "پروتئین", value: dailyTotals.protein, tone: "protein" }, { label: "کربوهیدرات", value: dailyTotals.carbohydrates, tone: "carbs" }, { label: "چربی", value: dailyTotals.fat, tone: "fat" }].map((macro) => <div className="history-macroLine" key={macro.label}><span>{macro.label}</span><i><b className={`tone-${macro.tone}`} style={{ width: `${Math.min((macro.value / Math.max(dailyTotals.protein, dailyTotals.carbohydrates, dailyTotals.fat, 1)) * 100, 100)}%` }} /></i><strong>{faNumber(macro.value, 1)}<small>گرم</small></strong></div>)}
        </article>

        <article className="history-statusCard">
          <span className="history-statusBadge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2.7 14.2 4l2.6-.2 1.2 2.3 2.3 1.2-.2 2.6 1.3 2.1-1.3 2.2.2 2.6-2.3 1.2-1.2 2.3-2.6-.2L12 21.3l-2.2-1.2-2.6.2L6 18l-2.3-1.2.2-2.6L2.7 12l1.2-2.2-.2-2.6L6 6l1.2-2.3 2.6.2L12 2.7Z" /><path d="m8.5 12.2 2.2 2.2 4.8-5" /></svg></span>
          <small>وضعیت روز</small>
          <strong>{dailyTotals.calories > 0 ? "سالم و متعادل" : "آمادهٔ شروع"}</strong>
          <button type="button" onClick={() => router.push("/dashboard/meals/new")}><span aria-hidden="true">＋</span> ثبت وعده جدید</button>
        </article>
      </section>

      <div className="history-contentGrid">
        <section className="history-mealsColumn" aria-label="وعده‌های ثبت‌شده">
          <div className="history-sectionTitle"><div><h1>وعده‌های ثبت‌شده امروز <span>({selectedJalali})</span></h1></div><small>{faNumber(dateMeals.length)} وعده</small></div>
          {loading && <div className="history-stateCard">در حال دریافت اطلاعات…</div>}
          {!loading && error && <div className="history-stateCard is-error"><p>{error}</p><button type="button" onClick={fetchMeals}>تلاش دوباره</button></div>}
          {!loading && !error && visibleMeals.length === 0 && <div className="history-stateCard"><span aria-hidden="true">🍽️</span><strong>{dateMeals.length ? "برای این دسته وعده‌ای نیست" : "وعده‌ای برای این تاریخ ثبت نشده است"}</strong><p>می‌توانید یک وعدهٔ غذایی جدید ثبت کنید.</p><button type="button" onClick={() => router.push("/dashboard/meals/new")}>ثبت وعده جدید</button></div>}
          {!loading && !error && visibleMeals.map((meal) => {
            const totals = mealTotals(meal);
            const time = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(new Date(meal.meal_date));
            return <article className="history-mealCard" key={meal.id}>
              <header className="history-mealHeader">
                <span className={`history-mealIcon tone-${meal.meal_type}`} aria-hidden="true">{mealIcon(meal.meal_type)}</span>
                <div className="history-mealName"><strong>{mealTypeLabels[meal.meal_type] || meal.meal_type}</strong><small>{time} · {faNumber(totals.calories)} کیلوکالری</small></div>
                <div className="history-mealMacros"><span>پروتئین: <b>{faNumber(totals.protein, 1)} گرم</b></span><span>کربوهیدرات: <b>{faNumber(totals.carbohydrates, 1)} گرم</b></span><span>چربی: <b>{faNumber(totals.fat, 1)} گرم</b></span></div>
                <div className="history-mealActions">
                  <button type="button" className="history-editButton" onClick={() => router.push(`/dashboard/meals/new?edit=${meal.id}`)} aria-label={`ویرایش وعدهٔ ${mealTypeLabels[meal.meal_type] || meal.meal_type}`}><span>ویرایش</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m14 5 5 5M4 20l4.2-.8L19 8.4a2.1 2.1 0 0 0-3-3L5.2 16.2 4 20Z" /></svg></button>
                  <button type="button" className="history-deleteButton" onClick={() => deleteMeal(meal.id)} aria-label={`حذف وعدهٔ ${mealTypeLabels[meal.meal_type] || meal.meal_type}`}><span>حذف وعده</span><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M9 7V4.8h6V7m-9 0 .9 12.3c.1 1 1 1.7 2 1.7h6.2c1 0 1.9-.7 2-1.7L18 7M10 11v6m4-6v6" /></svg></button>
                </div>
              </header>
              <div className="history-foodList">{meal.items?.map((item) => {
                const photo = getFoodPhoto(item.food?.name);
                return <div className="history-foodItem" key={item.id}>
                  {photo ? <Image src={photo} alt="" width={44} height={44} className="history-foodPhoto" /> : <span className="history-foodFallback" aria-hidden="true">🍽️</span>}
                  <div><strong>{item.food?.name || "ماده غذایی"}</strong><small>{faNumber(item.quantity_grams)} گرم <i>·</i> {faNumber(item.calories)} کیلوکالری</small></div>
                </div>;
              })}</div>
              {meal.notes && <p className="history-note">یادداشت: {meal.notes}</p>}
            </article>;
          })}
        </section>

        <aside className="history-insights" aria-label="گزارش تغذیه">
          <section className="history-chartCard">
            <div className="history-cardHeading"><h2>روند کالری هفتگی</h2><small>کیلوکالری</small></div>
            <div className="history-lineChart">
              <div className="history-chartTicks"><span>۲۰۰۰</span><span>۱۵۰۰</span><span>۱۰۰۰</span><span>۵۰۰</span><span>۰</span></div>
              <svg viewBox="0 0 300 130" preserveAspectRatio="none" role="img" aria-label="نمودار کالری مصرف‌شده در هفته">
                {[15, 40, 65, 90, 115].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} className="history-gridLine" />)}
                <line x1="0" x2="300" y1="25" y2="25" className="history-goalLine" />
                <polygon points={`0,130 ${weekCalories.map((day, index) => `${index * 50},${120 - (day.calories / weekMax) * 90}`).join(" ")} 300,130`} className="history-chartFill" />
                <polyline points={weekCalories.map((day, index) => `${index * 50},${120 - (day.calories / weekMax) * 90}`).join(" ")} className="history-chartPath" />
                {weekCalories.map((day, index) => <circle key={day.iso} cx={index * 50} cy={120 - (day.calories / weekMax) * 90} r="3" className="history-chartPoint" />)}
              </svg>
              <div className="history-chartLabels">{weekCalories.map((day) => <span key={day.iso}>{day.weekday}</span>)}</div>
            </div>
          </section>

          <section className="history-chartCard history-donutCard">
            <div className="history-cardHeading"><h2>خلاصهٔ درشت‌مغذی‌ها (ماکروها)</h2></div>
            <div className="history-donutLayout">
              <div className="history-donut" style={{ background: `conic-gradient(#7d65df 0 ${proteinPct}%, #38bdf8 ${proteinPct}% ${proteinPct + carbsPct}%, #f2b73d ${proteinPct + carbsPct}% 100%)` }}><div><strong>{faNumber(Math.round(macroTotal))}</strong><small>گرم</small></div></div>
              <div className="history-macroLegend"><p><i className="protein" /><span>پروتئین <b>{faNumber(proteinPct)}٪</b></span><small>{faNumber(dailyTotals.protein, 1)} گرم</small></p><p><i className="carbs" /><span>کربوهیدرات <b>{faNumber(carbsPct)}٪</b></span><small>{faNumber(dailyTotals.carbohydrates, 1)} گرم</small></p><p><i className="fat" /><span>چربی <b>{faNumber(100 - proteinPct - carbsPct)}٪</b></span><small>{faNumber(dailyTotals.fat, 1)} گرم</small></p></div>
            </div>
          </section>

          <section className="history-filterCard" aria-label="فیلتر وعده‌ها">
            {mealFilters.map((item) => <button type="button" key={item.value} className={filter === item.value ? "is-selected" : ""} onClick={() => setFilter(item.value)}>{item.label}</button>)}
          </section>
        </aside>
      </div>
    </main>
  );
}
