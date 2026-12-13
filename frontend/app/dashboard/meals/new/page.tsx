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
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 13h16c-.6 4.2-3.5 7-8 7s-7.4-2.8-8-7Z" />
          <path d="M3 10.5h13m-4-5c1.8-.2 3 .7 3.2 2.3-1.8.5-3.2-.2-3.2-2.3Zm0 0c-.9-1.2-.7-2.5.4-3.3 1.1 1.2 1 2.4-.4 3.3Zm1.2 3v-3" />
          <path d="M20 4v6m-2-6v3" />
        </svg>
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
  const source = `${food.name} ${food.category?.name ?? ""}`.toLocaleLowerCase();
  if (/egg|تخم.?مرغ/.test(source)) return "/meal-foods/egg-bowl.jpg";
  if (/potato|سیب.?زمینی/.test(source)) return "/meal-foods/potato.jpg";
  if (/salad|سالاد/.test(source)) return "/meal-foods/salad.jpg";
  if (/almond|بادام|nuts|مغزها/.test(source)) return "/meal-foods/nuts.jpg";
  if (/chicken|مرغ/.test(source)) return "/meal-foods/chicken-rice.jpg";
  if (/rice|برنج/.test(source)) return "/meal-foods/rice-bowl.jpg";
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
  const [foods, setFoods] = useState<Food[]>([]);
  const [selectedFoods, setSelectedFoods] = useState<SelectedFood[]>([]);
  const [mealType, setMealType] = useState("breakfast");
  const [mealDate, setMealDate] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("همه");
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

  const macroMax = Math.max(totals.protein, totals.carbohydrates, totals.fat, 1);
  const calorieProgress = Math.min((totals.calories / 800) * 100, 100);

  return (
    <main className="mealBuilder" dir="rtl">
      <header className="mealBuilder__hero">
        <div className="mealBuilder__heroFood" aria-hidden="true">🥗</div>
        <div className="mealBuilder__heroCopy">
          <span className="mealBuilder__eyebrow">ثبت وعدهٔ غذایی</span>
          <h1>ثبت وعده غذایی</h1>
          <p>آنچه خوردی را ثبت کن و سبک زندگی سالمی بساز.</p>
        </div>
        <button className="mealBuilder__back" type="button" onClick={() => router.push("/dashboard")}>
          <span aria-hidden="true">←</span> بازگشت به داشبورد
        </button>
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
        <label className="mealBuilder__datePicker">
          <span aria-hidden="true">▦</span>
          <span className="mealBuilder__dateCaption">تاریخ وعده</span>
          <input type="date" value={mealDate} onChange={(event) => setMealDate(event.target.value)} aria-label="تاریخ وعده" />
        </label>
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
                      <button className="mealBuilder__removeItem" type="button" onClick={() => removeFood(item.food.id)} aria-label={`حذف ${item.food.name}`} title="حذف غذا">⌫</button>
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

            <button type="button" className="mealBuilder__saveButton" onClick={handleSubmit} disabled={saving || selectedFoods.length === 0}>
              {saving ? "در حال ثبت وعده…" : "ثبت نهایی وعده غذایی"}<span aria-hidden="true">✓</span>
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
