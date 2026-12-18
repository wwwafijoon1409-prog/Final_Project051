"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

const API_URL = "/auth-api";

type Nutrients = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

type Food = {
  id: number;
  slug?: string;
  name: string;
  category?: { id: number; name: string } | null;
  nutrients: Nutrients;
};

type SelectedFood = { food: Food; quantity: number };

const mealTypes = [
  { value: "breakfast", label: "صبحانه", emoji: "🌅" },
  { value: "morning_snack", label: "میان‌وعده صبح", emoji: "🍎" },
  { value: "lunch", label: "ناهار", emoji: "☀️" },
  { value: "afternoon_snack", label: "میان‌وعده عصر", emoji: "🍵" },
  { value: "dinner", label: "شام", emoji: "🌙" },
  { value: "other", label: "سایر", emoji: "🍽️" },
];

const jalaliNumericFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
const jalaliMonthFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long" });
const jalaliDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const jalaliWeekdayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long" });

function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getJalaliParts(date: Date) {
  const parts = jalaliNumericFormatter.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { year: value("year"), month: value("month"), day: value("day"), monthName: jalaliMonthFormatter.format(date) };
}

function getJalaliMonthStart(date: Date) {
  const first = new Date(date);
  let guard = 0;
  while (getJalaliParts(first).day !== 1 && guard < 31) {
    first.setDate(first.getDate() - 1);
    guard += 1;
  }
  return first;
}

function getJalaliMonthView(anchorIso: string, monthOffset: number) {
  const anchor = new Date(`${anchorIso}T12:00:00`);
  let monthStart = getJalaliMonthStart(anchor);
  for (let step = 0; step < Math.abs(monthOffset); step += 1) {
    const probe = new Date(monthStart);
    probe.setDate(probe.getDate() + (monthOffset > 0 ? 31 : -1));
    monthStart = getJalaliMonthStart(probe);
  }
  const firstParts = getJalaliParts(monthStart);
  const dates: string[] = [];
  const cursor = new Date(monthStart);
  while (true) {
    const parts = getJalaliParts(cursor);
    if (parts.year !== firstParts.year || parts.month !== firstParts.month) break;
    dates.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
    if (dates.length >= 31) break;
  }
  const leadingDays = (monthStart.getDay() + 1) % 7;
  const cells: Array<string | null> = [
    ...Array.from({ length: leadingDays }, () => null),
    ...dates,
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return { year: firstParts.year, monthName: firstParts.monthName, cells };
}

function formatJalaliDate(isoDate: string) {
  if (!isoDate) return "تاریخ را انتخاب کن";
  const date = new Date(`${isoDate}T12:00:00`);
  const parts = jalaliDateFormatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? "";
  const weekday = jalaliWeekdayFormatter.format(date);
  return `${weekday} ${part("day")} ${part("month")} ${part("year")}`;
}

function MealTypeIcon({ meal }: { meal: (typeof mealTypes)[number] }) {
  if (meal.value === "breakfast") {
    return (
      <span className="mealBuilder__mealChipIcon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
        </svg>
      </span>
    );
  }
  if (meal.value === "lunch") {
    return (
      <span className="mealBuilder__mealChipIcon" aria-hidden="true">
        <Image src="/meal-foods/lunch-icon.png" alt="" width={24} height={24} />
      </span>
    );
  }
  return <span className="mealBuilder__mealChipIcon" aria-hidden="true">{meal.emoji}</span>;
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 }).format(value);
}

function getCategoryLabel(categoryName?: string | null) {
  const value = categoryName?.trim() ?? "";
  const normalized = value.toLocaleLowerCase();
  if (!value) return "سایر";
  if (/grain|cereal|غلات|نان/.test(normalized)) return "غلات";
  if (/protein|meat|پروتئین|گوشت|مرغ|ماهی/.test(normalized)) return "پروتئین";
  if (/dairy|milk|لبنیات|شیر|ماست|پنیر/.test(normalized)) return "لبنیات";
  if (/fruit|میوه/.test(normalized)) return "میوه‌ها";
  if (/snack|تنقلات|میان.?وعده/.test(normalized)) return "تنقلات";
  if (/vegetable|سبزی|صیفی/.test(normalized)) return "سبزیجات";
  return value;
}

function getFoodEmoji(food: Food) {
  const source = `${food.name} ${food.category?.name ?? ""}`.toLocaleLowerCase();
  if (/egg|تخم.?مرغ/.test(source)) return "🥚";
  if (/rice|برنج|غلات|cereal/.test(source)) return "🍚";
  if (/chicken|مرغ|گوشت|meat|protein/.test(source)) return "🍗";
  if (/fruit|میوه|سیب|موز|پرتقال/.test(source)) return "🍎";
  if (/milk|dairy|شیر|ماست|پنیر/.test(source)) return "🥛";
  if (/bread|نان/.test(source)) return "🍞";
  if (/nut|مغز|بادام|گردو/.test(source)) return "🥜";
  if (/salad|سبزی|vegetable/.test(source)) return "🥗";
  return "🍽️";
}

function getFoodImage(food: Food) {
  const slug = food.slug?.toLocaleLowerCase() ?? "";
  const name = food.name.toLocaleLowerCase();
  const source = `${name} ${food.category?.name ?? ""}`.toLocaleLowerCase();
  // Match these two seeded foods explicitly so category keywords never select the wrong photo.
  if (slug === "boiled-potato" || /boiled.?potato|سیب.?زمینی آب.?پز/.test(name)) return "/meal-foods/boiled-potato.jpg";
  if (slug === "cooked-white-rice" || /cooked.?white.?rice|برنج سفید پخته/.test(name)) return "/meal-foods/rice.jpg";
  if (/egg|تخم.?مرغ/.test(source)) return "/meal-foods/egg.jpg";
  if (/potato|سیب.?زمینی/.test(source)) return "/meal-foods/potato.jpg";
  if (/cucumber|خیار/.test(source)) return "/meal-foods/cucumber.jpg";
  if (/oat|جو.?دوسر/.test(source)) return "/meal-foods/oats.jpg";
  if (/apple|سیب/.test(source)) return "/meal-foods/apple.jpg";
  if (/milk|شیر/.test(source)) return "/meal-foods/milk.jpg";
  if (/yogurt|ماست/.test(source)) return "/meal-foods/yogurt.jpg";
  if (/tomato|گوجه.?فرنگی/.test(source)) return "/meal-foods/tomato.jpg";
  if (/lentil|عدس/.test(source)) return "/meal-foods/lentils.jpg";
  if (/banana|موز/.test(source)) return "/meal-foods/banana.jpg";
  if (/chickpea|نخود/.test(source)) return "/meal-foods/chickpeas.jpg";
  if (/orange|پرتقال/.test(source)) return "/meal-foods/orange.jpg";
  if (/salmon|سالمون/.test(source)) return "/meal-foods/salmon.jpg";
  if (/almond|بادام|nuts|مغزها/.test(source)) return "/meal-foods/almonds.jpg";
  if (/chicken|مرغ/.test(source)) return "/meal-foods/chicken-salad.jpg";
  if (/whole.?wheat|bread|نان/.test(source)) return "/meal-foods/whole-wheat-bread.jpg";
  if (/rice|برنج|غلات|cereal/.test(source)) return "/meal-foods/rice.jpg";
  if (/salad|سالاد/.test(source)) return "/meal-foods/salad.jpg";
  return null;
}

function FoodThumbnail({ food, className }: { food: Food; className: string }) {
  const image = getFoodImage(food);
  return (
    <span className={className} aria-hidden="true">
      {image ? <Image src={image} alt="" width={180} height={180} className="mealBuilder__foodPhoto" /> : getFoodEmoji(food)}
    </span>
  );
}

function calculateNutrition(nutrients: Nutrients, quantity: number): Nutrients {
  const multiplier = quantity / 100;
  return {
    calories: nutrients.calories * multiplier,
    protein: nutrients.protein * multiplier,
    carbohydrates: nutrients.carbohydrates * multiplier,
    fat: nutrients.fat * multiplier,
  };
}

export default function NewMealPage() {
  const router = useRouter();
  const [editMealId, setEditMealId] = useState<string | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFoods, setSelectedFoods] = useState<SelectedFood[]>([]);
  const [mealType, setMealType] = useState("breakfast");
  const [mealDate, setMealDate] = useState("");
  const [todayIso, setTodayIso] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("همه");
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);
  const [loadingFoods, setLoadingFoods] = useState(true);
  const [loadingMeal, setLoadingMeal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const requestedMealId = new URLSearchParams(window.location.search).get("edit");
    if (requestedMealId && /^[0-9]+$/.test(requestedMealId)) {
      // Read the edit intent from the browser URL after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEditMealId(requestedMealId);
    }
  }, []);

  useEffect(() => {
    // Initialize client-side so the calendar date follows the visitor's local timezone.
    const today = getToday();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTodayIso(today);
    setMealDate(today);
  }, []);

  useEffect(() => {
    async function fetchFoods() {
      try {
        const response = await fetch(`${API_URL}/foods`, { headers: { Accept: "application/json" } });
        const result = await response.json();
        if (!response.ok) throw new Error("دریافت فهرست غذاها ناموفق بود.");
        const foodList = Array.isArray(result.data) ? result.data : Array.isArray(result) ? result : [];
        setFoods(foodList);
      } catch {
        setError("دریافت غذاها با خطا مواجه شد. اتصال بک‌اند را بررسی کن.");
      } finally {
        setLoadingFoods(false);
      }
    }
    fetchFoods();
  }, []);

  useEffect(() => {
    if (!todayIso) return;
    const token = localStorage.getItem("smart_diet_token");
    if (!token) return;
    let cancelled = false;
    async function fetchDailyGoal() {
      try {
        const response = await fetch(`${API_URL}/daily-summary?date=${todayIso}`, {
          headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return;
        const result = await response.json();
        const target = Number(result.data?.targets?.calories);
        if (!cancelled) setDailyCalorieGoal(Number.isFinite(target) && target > 0 ? target : null);
      } catch {
        if (!cancelled) setDailyCalorieGoal(null);
      }
    }
    fetchDailyGoal();
    return () => { cancelled = true; };
  }, [todayIso]);

  useEffect(() => {
    if (!editMealId || loadingFoods || foods.length === 0) return;
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    let cancelled = false;
    async function loadMealForEditing() {
      setLoadingMeal(true);
      try {
        const response = await fetch(`${API_URL}/meals/${editMealId}`, {
          headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.message || "دریافت وعده برای ویرایش ناموفق بود.");
        const meal = result.data;
        if (cancelled) return;
        setMealType(meal.meal_type);
        setMealDate(String(meal.meal_date).slice(0, 10));
        setSelectedFoods((meal.items ?? []).map((item: { food_id: number; quantity_grams: number; food?: Food }) => {
          const food = foods.find((entry) => entry.id === item.food_id) ?? item.food;
          return food ? { food, quantity: Number(item.quantity_grams) } : null;
        }).filter((item: SelectedFood | null): item is SelectedFood => item !== null));
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "دریافت وعده برای ویرایش با خطا مواجه شد.");
      } finally {
        if (!cancelled) setLoadingMeal(false);
      }
    }
    void loadMealForEditing();
    return () => { cancelled = true; };
  }, [editMealId, foods, loadingFoods, router]);

  const categoryOptions = useMemo(() => {
    const available = Array.from(new Set(foods.map((food) => getCategoryLabel(food.category?.name))));
    const preferred = ["غلات", "پروتئین", "لبنیات", "میوه‌ها", "تنقلات", "سبزیجات", "سایر"];
    return ["همه", ...preferred.filter((category) => available.includes(category)), ...available.filter((category) => !preferred.includes(category))];
  }, [foods]);

  const filteredFoods = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return foods.filter((food) => {
      const matchesName = food.name.toLocaleLowerCase().includes(query);
      const matchesCategory = selectedCategory === "همه" || getCategoryLabel(food.category?.name) === selectedCategory;
      return matchesName && matchesCategory;
    });
  }, [foods, search, selectedCategory]);

  const totals = useMemo(() => selectedFoods.reduce(
    (total, item) => {
      const nutrition = calculateNutrition(item.food.nutrients, item.quantity);
      return {
        calories: total.calories + nutrition.calories,
        protein: total.protein + nutrition.protein,
        carbohydrates: total.carbohydrates + nutrition.carbohydrates,
        fat: total.fat + nutrition.fat,
      };
    },
    { calories: 0, protein: 0, carbohydrates: 0, fat: 0 },
  ), [selectedFoods]);

  function addFood(food: Food) {
    setError("");
    setSuccess("");
    const existing = selectedFoods.find((item) => item.food.id === food.id);
    if (existing) {
      setSelectedFoods((previous) => previous.map((item) => item.food.id === food.id
        ? { ...item, quantity: item.quantity + 100 }
        : item));
      return;
    }
    setSelectedFoods((previous) => [...previous, { food, quantity: 100 }]);
  }

  function updateQuantity(foodId: number, quantity: number) {
    setSelectedFoods((previous) => previous.map((item) => item.food.id === foodId
      ? { ...item, quantity: Math.max(0, quantity) }
      : item));
  }

  function removeFood(foodId: number) {
    setSelectedFoods((previous) => previous.filter((item) => item.food.id !== foodId));
  }

  async function handleSubmit() {
    setError("");
    setSuccess("");
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    if (!mealDate) {
      setError("تاریخ وعده را انتخاب کن.");
      return;
    }
    if (selectedFoods.length === 0) {
      setError("حداقل یک غذا به وعده اضافه کن.");
      return;
    }
    if (selectedFoods.some((item) => item.quantity <= 0)) {
      setError("مقدار همه غذاها باید بیشتر از صفر باشد.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/meals${editMealId ? `/${editMealId}` : ""}`, {
        method: editMealId ? "PUT" : "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          meal_type: mealType,
          meal_date: mealDate,
          items: selectedFoods.map((item) => ({ food_id: item.food.id, quantity_grams: item.quantity })),
        }),
      });
      const result = await response.json();
      if (response.status === 401) {
        localStorage.removeItem("smart_diet_token");
        localStorage.removeItem("smart_diet_user");
        router.replace("/auth/login");
        return;
      }
      if (!response.ok || !result.success) {
        const validationErrors = result.errors;
        if (validationErrors) {
          const firstError = Object.values(validationErrors).flat().find((message) => typeof message === "string");
          throw new Error((firstError as string) || "ثبت وعده ناموفق بود.");
        }
        throw new Error(result.message || "ثبت وعده غذایی ناموفق بود.");
      }
      setSuccess(editMealId ? "وعده غذایی با موفقیت ویرایش شد! 🎉" : "وعده غذایی با موفقیت ثبت شد! 🎉");
      setSelectedFoods([]);
      setSearch("");
      setTimeout(() => {
        router.push(editMealId ? "/dashboard/meals/history" : "/dashboard");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ثبت وعده غذایی");
    } finally {
      setSaving(false);
    }
  }

  const macroMax = Math.max(totals.protein, totals.carbohydrates, totals.fat, 1);
  const calorieProgress = Math.min((totals.calories / 800) * 100, 100);
  const calendarView = useMemo(
    () => getJalaliMonthView(mealDate || "2026-01-01", calendarMonthOffset),
    [mealDate, calendarMonthOffset],
  );

  return (
    <main className="mealBuilder" dir="rtl">
      <header className="mealBuilder__hero">
        <button className="mealBuilder__back" type="button" onClick={() => router.push("/dashboard")}>
          <span aria-hidden="true">←</span> بازگشت به داشبورد
        </button>
        <div className="mealBuilder__heroMain">
          <div className="mealBuilder__heroFood" aria-hidden="true">
            <Image src="/meal-foods/meal-header.jpg" alt="" width={640} height={960} priority />
          </div>
          <div className="mealBuilder__heroCopy">
            <h1>{editMealId ? "ویرایش وعده غذایی" : "ثبت وعده غذایی"}</h1>
            <p>آنچه خوردی را ثبت کن و سبک زندگی سالمی بساز.</p>
            <span className="mealBuilder__goalPill"><span aria-hidden="true">◷</span>هدف امروز: <strong>{dailyCalorieGoal ? formatNumber(dailyCalorieGoal) : "—"}</strong> کالری</span>
          </div>
        </div>
      </header>

      {(error || success) && (
        <div className={`mealBuilder__notice${error ? " is-error" : " is-success"}`} role={error ? "alert" : "status"}>
          <span aria-hidden="true">{error ? "!" : "✓"}</span>{error || success}
        </div>
      )}

      <section className="mealBuilder__toolbar" aria-label="زمان و نوع وعده">
        <div className="mealBuilder__mealChips" role="group" aria-label="نوع وعده">
          {mealTypes.map((meal) => (
            <button
              key={meal.value}
              type="button"
              aria-pressed={mealType === meal.value}
              onClick={() => setMealType(meal.value)}
              className={`mealBuilder__mealChip${mealType === meal.value ? " is-selected" : ""}`}
            >
              <MealTypeIcon meal={meal} />{meal.label}
            </button>
          ))}
        </div>
        <div className="mealBuilder__datePicker">
          <button
            type="button"
            className="mealBuilder__dateTrigger"
            aria-expanded={calendarOpen}
            aria-haspopup="dialog"
            onClick={() => setCalendarOpen((open) => !open)}
          >
            <span className="mealBuilder__calendarIcon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01"/></svg>
            </span>
            <span className="mealBuilder__dateText"><strong>{formatJalaliDate(mealDate)}</strong><small>{mealDate ? new Intl.DateTimeFormat("en-US", { month: "2-digit", day: "2-digit", year: "numeric" }).format(new Date(`${mealDate}T12:00:00`)) : ""}</small></span>
          </button>
          {calendarOpen && (
            <div className="mealBuilder__jalaliCalendar" role="dialog" aria-label="انتخاب تاریخ شمسی">
              <div className="mealBuilder__calendarHeader">
                <button type="button" onClick={() => setCalendarMonthOffset((offset) => offset - 1)} aria-label="ماه قبل">‹</button>
                <strong>{calendarView.monthName} {formatNumber(calendarView.year)}</strong>
                <button type="button" onClick={() => setCalendarMonthOffset((offset) => offset + 1)} aria-label="ماه بعد">›</button>
              </div>
              <div className="mealBuilder__calendarGrid">
                {["ش", "ی", "د", "س", "چ", "پ", "ج"].map((day, index) => <span className="mealBuilder__weekday" key={`${day}-${index}`}>{day}</span>)}
                {calendarView.cells.map((day, index) => day ? (
                  <button
                    key={day}
                    type="button"
                    className={`mealBuilder__calendarDay${day === mealDate ? " is-selected" : ""}${day === todayIso ? " is-today" : ""}`}
                    onClick={() => {
                      setMealDate(day);
                      setCalendarMonthOffset(0);
                      setCalendarOpen(false);
                    }}
                    aria-pressed={day === mealDate}
                  >{formatNumber(getJalaliParts(new Date(`${day}T12:00:00`)).day)}</button>
                ) : <span className="mealBuilder__calendarBlank" key={`blank-${index}`} />)}
              </div>
              <button type="button" className="mealBuilder__todayButton" onClick={() => { setMealDate(getToday()); setCalendarMonthOffset(0); setCalendarOpen(false); }}>رفتن به امروز</button>
            </div>
          )}
        </div>
      </section>

      <div className="mealBuilder__layout">
        <aside className="mealBuilder__summaryColumn">
          <section className="mealBuilder__panel mealBuilder__selectedPanel">
            <div className="mealBuilder__sectionHeading">
              <div><h2>وعدهٔ من <span>(اقلام انتخاب‌شده)</span></h2></div>
              <span className="mealBuilder__selectedCount">{formatNumber(selectedFoods.length)}</span>
            </div>

            {selectedFoods.length === 0 ? (
              <div className="mealBuilder__cartEmpty">
                <span aria-hidden="true">🥣</span>
                <strong>هنوز غذایی انتخاب نشده</strong>
                <p>از فهرست غذاها، موارد دلخواهت را به این وعده اضافه کن.</p>
              </div>
            ) : (
              <div className="mealBuilder__selectedList">
                {selectedFoods.map((item) => {
                  const nutrition = calculateNutrition(item.food.nutrients, item.quantity);
                  return (
                    <article className="mealBuilder__selectedItem" key={item.food.id}>
                      <FoodThumbnail food={item.food} className="mealBuilder__selectedThumb" />
                      <div className="mealBuilder__selectedCopy">
                        <strong>{item.food.name}</strong>
                        <small>{formatNumber(nutrition.calories)} کالری · {formatNumber(item.quantity)} گرم</small>
                      </div>
                      <div className="mealBuilder__stepper" aria-label={`مقدار ${item.food.name}`}>
                        <button type="button" onClick={() => updateQuantity(item.food.id, Math.max(100, item.quantity - 100))} aria-label="کم کردن یک واحد">−</button>
                        <span>{formatNumber(item.quantity / 100)}</span>
                        <button type="button" onClick={() => updateQuantity(item.food.id, item.quantity + 100)} aria-label="افزودن یک واحد">＋</button>
                      </div>
                      <button className="mealBuilder__removeItem" type="button" onClick={() => removeFood(item.food.id)} aria-label={`حذف ${item.food.name}`} title="حذف غذا">
                        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 7h16M9 7V4.8h6V7m-9 0 .9 12.3c.1 1 1 1.7 2 1.7h6.2c1 0 1.9-.7 2-1.7L18 7M10 11v6m4-6v6" />
                        </svg>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="mealBuilder__macroSummary">
              <div className="mealBuilder__calorieDial" style={{ "--calorie-progress": `${calorieProgress}%` } as CSSProperties}>
                <div><strong>{formatNumber(totals.calories)}</strong><small>کیلوکالری</small></div>
              </div>
              <div className="mealBuilder__macroBars">
                <div><span>پروتئین: {formatNumber(totals.protein)} گرم</span><i><b className="is-protein" style={{ width: `${(totals.protein / macroMax) * 100}%` }} /></i></div>
                <div><span>کربوهیدرات: {formatNumber(totals.carbohydrates)} گرم</span><i><b className="is-carbs" style={{ width: `${(totals.carbohydrates / macroMax) * 100}%` }} /></i></div>
                <div><span>چربی: {formatNumber(totals.fat)} گرم</span><i><b className="is-fat" style={{ width: `${(totals.fat / macroMax) * 100}%` }} /></i></div>
              </div>
            </div>

            <button type="button" className="mealBuilder__saveButton" onClick={handleSubmit} disabled={saving || loadingMeal || selectedFoods.length === 0}>
              {saving ? (editMealId ? "در حال ذخیره ویرایش…" : "در حال ثبت وعده…") : loadingMeal ? "در حال دریافت وعده…" : editMealId ? "ذخیره تغییرات وعده" : "ثبت نهایی وعده غذایی"}<span aria-hidden="true">✓</span>
            </button>
          </section>
        </aside>

        <section className="mealBuilder__panel mealBuilder__foodPanel">
          <div className="mealBuilder__sectionHeading mealBuilder__foodHeading">
            <div><h2>انتخاب غذا و مواد غذایی</h2><p>برای افزودن، روی دکمهٔ هر غذا بزن</p></div>
            <span className="mealBuilder__foodCount">{formatNumber(filteredFoods.length)} غذا</span>
          </div>

          <label className="mealBuilder__searchBox">
            <span aria-hidden="true">⌕</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="نام غذا را جستجو کن..." aria-label="جستجوی غذا" />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="پاک کردن جستجو">×</button>}
          </label>

          <div className="mealBuilder__categories" role="group" aria-label="دسته‌بندی غذاها">
            {categoryOptions.map((category) => (
              <button
                type="button"
                key={category}
                aria-pressed={selectedCategory === category}
                className={`mealBuilder__categoryChip${selectedCategory === category ? " is-selected" : ""}`}
                onClick={() => setSelectedCategory(category)}
              >{category}</button>
            ))}
          </div>

          {loadingFoods ? (
            <div className="mealBuilder__emptyState"><span className="mealBuilder__loader" aria-hidden="true">✳</span><strong>در حال دریافت فهرست غذاها…</strong></div>
          ) : filteredFoods.length === 0 ? (
            <div className="mealBuilder__emptyState"><span aria-hidden="true">⌕</span><strong>غذایی پیدا نشد</strong><small>جستجو یا دسته‌بندی دیگری را امتحان کن.</small></div>
          ) : (
            <div className="mealBuilder__foodGrid">
              {filteredFoods.map((food) => {
                const isSelected = selectedFoods.some((item) => item.food.id === food.id);
                return (
                  <article key={food.id} className={`mealBuilder__foodCard${isSelected ? " is-selected" : ""}`}>
                    <FoodThumbnail food={food} className="mealBuilder__foodThumb" />
                    <div className="mealBuilder__foodDetails">
                      <div className="mealBuilder__foodNameLine">
                        <h3>{food.name}</h3>
                        {food.category && <small>{getCategoryLabel(food.category.name)}</small>}
                      </div>
                      <p className="mealBuilder__foodCalories">{formatNumber(food.nutrients.calories)} <span>کیلوکالری / ۱۰۰ گرم</span></p>
                      <p className="mealBuilder__foodMacrosText">پروتئین {formatNumber(food.nutrients.protein)} · کربوهیدرات {formatNumber(food.nutrients.carbohydrates)} · چربی {formatNumber(food.nutrients.fat)} گرم</p>
                      <button type="button" className="mealBuilder__addFood" onClick={() => addFood(food)}>
                        {isSelected ? "＋ افزودن ۱۰۰ گرم" : "＋ افزودن"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
