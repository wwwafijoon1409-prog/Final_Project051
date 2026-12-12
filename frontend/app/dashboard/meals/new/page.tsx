"use client";

import { useEffect, useMemo, useState } from "react";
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
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFoods, setSelectedFoods] = useState<SelectedFood[]>([]);
  const [mealType, setMealType] = useState("breakfast");
  const [mealDate, setMealDate] = useState("");
  const [search, setSearch] = useState("");
  const [loadingFoods, setLoadingFoods] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    // Initialize client-side so the calendar date follows the visitor's local timezone.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMealDate(getToday());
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

  const filteredFoods = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return foods.filter((food) => food.name.toLocaleLowerCase().includes(query));
  }, [foods, search]);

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
      const response = await fetch(`${API_URL}/meals`, {
        method: "POST",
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
      setSuccess("وعده غذایی با موفقیت ثبت شد! 🎉");
      setSelectedFoods([]);
      setSearch("");
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ثبت وعده غذایی");
    } finally {
      setSaving(false);
    }
  }

  const selectedMeal = mealTypes.find((meal) => meal.value === mealType) ?? mealTypes[0];

  return (
    <main className="mealBuilder" dir="rtl">
      <header className="mealBuilder__hero">
        <div className="mealBuilder__heroCopy">
          <span className="mealBuilder__eyebrow"><span aria-hidden="true">✳</span> دفتر تغذیهٔ روزانه</span>
          <h1>ثبت وعده غذایی</h1>
          <p>آنچه خوردی ثبت کن؛ تصویر روشن‌تری از تغذیهٔ روزانه‌ات داشته باش.</p>
        </div>
        <button className="mealBuilder__back" type="button" onClick={() => router.push("/dashboard")}>
          <span aria-hidden="true">↗</span> بازگشت به داشبورد
        </button>
        <div className="mealBuilder__heroArt" aria-hidden="true"><span>🥑</span><i>✳</i></div>
      </header>

      {(error || success) && (
        <div className={`mealBuilder__notice${error ? " is-error" : " is-success"}`} role={error ? "alert" : "status"}>
          <span aria-hidden="true">{error ? "!" : "✓"}</span>{error || success}
        </div>
      )}

      <div className="mealBuilder__layout">
        <div className="mealBuilder__catalogColumn">
          <section className="mealBuilder__panel mealBuilder__mealDetails">
            <div className="mealBuilder__sectionHeading">
              <div className="mealBuilder__sectionIcon" aria-hidden="true">◷</div>
              <div><h2>جزئیات وعده</h2><p>نوع وعده و تاریخ را مشخص کن</p></div>
            </div>
            <div className="mealBuilder__mealTypes" role="group" aria-label="نوع وعده">
              {mealTypes.map((meal) => (
                <button
                  key={meal.value}
                  type="button"
                  aria-pressed={mealType === meal.value}
                  onClick={() => setMealType(meal.value)}
                  className={`mealBuilder__mealType${mealType === meal.value ? " is-selected" : ""}`}
                >
                  <span aria-hidden="true">{meal.emoji}</span><span>{meal.label}</span>
                </button>
              ))}
            </div>
            <label className="mealBuilder__dateField">
              <span>تاریخ وعده</span>
              <span className="mealBuilder__dateInputWrap"><span aria-hidden="true">▦</span>
                <input type="date" value={mealDate} onChange={(event) => setMealDate(event.target.value)} />
              </span>
            </label>
          </section>

          <section className="mealBuilder__panel mealBuilder__foodPanel">
            <div className="mealBuilder__sectionHeading mealBuilder__foodHeading">
              <div className="mealBuilder__sectionIcon mealBuilder__sectionIcon--green" aria-hidden="true">⌕</div>
              <div><h2>انتخاب غذا</h2><p>غذا را جستجو کن و به وعده‌ات اضافه کن</p></div>
              <span className="mealBuilder__foodCount">{formatNumber(filteredFoods.length)} مورد</span>
            </div>
            <label className="mealBuilder__searchBox">
              <span aria-hidden="true">⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="نام غذا را جستجو کن..." aria-label="جستجوی غذا" />
              {search && <button type="button" onClick={() => setSearch("")} aria-label="پاک کردن جستجو">×</button>}
            </label>

            {loadingFoods ? (
              <div className="mealBuilder__emptyState"><span className="mealBuilder__loader" aria-hidden="true">✳</span><strong>در حال آماده‌سازی فهرست غذاها</strong><small>کمی صبر کن…</small></div>
            ) : filteredFoods.length === 0 ? (
              <div className="mealBuilder__emptyState"><span aria-hidden="true">⌕</span><strong>غذایی پیدا نشد</strong><small>نام دیگری را جستجو کن یا عبارت را کوتاه‌تر بنویس.</small></div>
            ) : (
              <div className="mealBuilder__foodGrid">
                {filteredFoods.map((food) => {
                  const isSelected = selectedFoods.some((item) => item.food.id === food.id);
                  return (
                    <article key={food.id} className={`mealBuilder__foodCard${isSelected ? " is-selected" : ""}`}>
                      <div className="mealBuilder__foodCardTop">
                        <span className="mealBuilder__foodGlyph" aria-hidden="true">🥗</span>
                        {food.category && <span className="mealBuilder__category">{food.category.name}</span>}
                      </div>
                      <h3>{food.name}</h3>
                      <span className="mealBuilder__per100">ارزش غذایی در هر ۱۰۰ گرم</span>
                      <div className="mealBuilder__foodMacros">
                        <span><i className="is-calorie" />{formatNumber(food.nutrients.calories)} <small>کالری</small></span>
                        <span><i className="is-protein" />{formatNumber(food.nutrients.protein)} <small>پروتئین</small></span>
                        <span><i className="is-carb" />{formatNumber(food.nutrients.carbohydrates)} <small>کربوهیدرات</small></span>
                        <span><i className="is-fat" />{formatNumber(food.nutrients.fat)} <small>چربی</small></span>
                      </div>
                      <button type="button" className="mealBuilder__addFood" onClick={() => addFood(food)}>
                        {isSelected ? "＋ افزودن ۱۰۰ گرم دیگر" : "＋ افزودن به وعده"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="mealBuilder__summaryColumn">
          <section className="mealBuilder__panel mealBuilder__selectedPanel">
            <div className="mealBuilder__sectionHeading">
              <div className="mealBuilder__sectionIcon mealBuilder__sectionIcon--dark" aria-hidden="true">◉</div>
              <div><h2>وعدهٔ من</h2><p>{selectedMeal.emoji} {selectedMeal.label} · {mealDate || "انتخاب تاریخ"}</p></div>
              <span className="mealBuilder__selectedCount">{formatNumber(selectedFoods.length)}</span>
            </div>

            {selectedFoods.length === 0 ? (
              <div className="mealBuilder__cartEmpty">
                <span aria-hidden="true">🥣</span>
                <strong>هنوز چیزی اضافه نشده</strong>
                <p>از فهرست غذاها انتخاب کن تا اینجا نمایش داده شود.</p>
              </div>
            ) : (
              <div className="mealBuilder__selectedList">
                {selectedFoods.map((item) => {
                  const nutrition = calculateNutrition(item.food.nutrients, item.quantity);
                  return (
                    <article className="mealBuilder__selectedItem" key={item.food.id}>
                      <div className="mealBuilder__selectedItemHead">
                        <div><strong>{item.food.name}</strong><small>{formatNumber(nutrition.calories)} کالری · {formatNumber(item.quantity)} گرم</small></div>
                        <button type="button" onClick={() => removeFood(item.food.id)} aria-label={`حذف ${item.food.name}`} title="حذف غذا">×</button>
                      </div>
                      <label className="mealBuilder__quantityField"><span>مقدار مصرف</span>
                        <span><input type="number" min="1" value={item.quantity} onChange={(event) => updateQuantity(item.food.id, Number(event.target.value))} /><b>گرم</b></span>
                      </label>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="mealBuilder__nutritionPanel">
            <div className="mealBuilder__nutritionTitle"><span aria-hidden="true">✦</span><div><h2>ارزش غذایی وعده</h2><p>جمع کل مواد انتخاب‌شده</p></div></div>
            <div className="mealBuilder__nutritionGrid">
              <div className="mealBuilder__nutritionMetric is-energy"><span>انرژی</span><strong>{formatNumber(totals.calories)}</strong><small>کیلوکالری</small></div>
              <div className="mealBuilder__nutritionMetric is-protein"><span>پروتئین</span><strong>{formatNumber(totals.protein)}</strong><small>گرم</small></div>
              <div className="mealBuilder__nutritionMetric is-carbs"><span>کربوهیدرات</span><strong>{formatNumber(totals.carbohydrates)}</strong><small>گرم</small></div>
              <div className="mealBuilder__nutritionMetric is-fat"><span>چربی</span><strong>{formatNumber(totals.fat)}</strong><small>گرم</small></div>
            </div>
            <div className="mealBuilder__summaryActions">
              <button type="button" className="mealBuilder__saveButton" onClick={handleSubmit} disabled={saving || selectedFoods.length === 0}>
                {saving ? "در حال ثبت وعده…" : "ثبت وعده غذایی"}<span aria-hidden="true">←</span>
              </button>
              <button type="button" className="mealBuilder__cancelButton" onClick={() => router.push("/dashboard")}>انصراف</button>
            </div>
            <p className="mealBuilder__hint"><span aria-hidden="true">ⓘ</span> مقادیر بر اساس وزن انتخاب‌شده محاسبه می‌شوند.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
