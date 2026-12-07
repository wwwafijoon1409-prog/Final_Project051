
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://127.0.0.1:8000/api";

type Nutrients = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
};

type Food = {
  id: number;
  name: string;
  category?: {
    id: number;
    name: string;
  } | null;
  nutrients: Nutrients;
};

type SelectedFood = {
  food: Food;
  quantity: number;
};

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
  return new Intl.NumberFormat("fa-IR", {
    maximumFractionDigits: 2,
  }).format(value);
}

function calculateNutrition(
  nutrients: Nutrients,
  quantity: number
): Nutrients {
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

  // Initialize date in browser
  useEffect(() => {
    setMealDate(getToday());
  }, []);

  // Fetch food list
  useEffect(() => {
    async function fetchFoods() {
      try {
        const response = await fetch(`${API_URL}/foods`, {
          headers: {
            Accept: "application/json",
          },
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error("دریافت فهرست غذاها ناموفق بود.");
        }

        const foodList = Array.isArray(result.data)
          ? result.data
          : Array.isArray(result)
            ? result
            : [];

        setFoods(foodList);
      } catch {
        setError(
          "دریافت غذاها با خطا مواجه شد. اتصال بک‌اند را بررسی کن."
        );
      } finally {
        setLoadingFoods(false);
      }
    }

    fetchFoods();
  }, []);

  // Filter foods
  const filteredFoods = useMemo(() => {
    return foods.filter((food) =>
      food.name.toLowerCase().includes(search.trim().toLowerCase())
    );
  }, [foods, search]);

  // Calculate total meal nutrition
  const totals = useMemo(() => {
    return selectedFoods.reduce(
      (total, item) => {
        const nutrition = calculateNutrition(
          item.food.nutrients,
          item.quantity
        );

        return {
          calories: total.calories + nutrition.calories,
          protein: total.protein + nutrition.protein,
          carbohydrates:
            total.carbohydrates + nutrition.carbohydrates,
          fat: total.fat + nutrition.fat,
        };
      },
      {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      }
    );
  }, [selectedFoods]);

  // Add food
  function addFood(food: Food) {
    setError("");
    setSuccess("");

    const existing = selectedFoods.find(
      (item) => item.food.id === food.id
    );

    if (existing) {
      setSelectedFoods((previous) =>
        previous.map((item) =>
          item.food.id === food.id
            ? { ...item, quantity: item.quantity + 100 }
            : item
        )
      );
      return;
    }

    setSelectedFoods((previous) => [
      ...previous,
      { food, quantity: 100 },
    ]);
  }

  // Update quantity
  function updateQuantity(foodId: number, quantity: number) {
    setSelectedFoods((previous) =>
      previous.map((item) =>
        item.food.id === foodId
          ? { ...item, quantity: Math.max(0, quantity) }
          : item
      )
    );
  }

  // Remove food
  function removeFood(foodId: number) {
    setSelectedFoods((previous) =>
      previous.filter((item) => item.food.id !== foodId)
    );
  }

  // Save meal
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
          items: selectedFoods.map((item) => ({
            food_id: item.food.id,
            quantity_grams: item.quantity,
          })),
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
          const firstError = Object.values(validationErrors)
            .flat()
            .find((message) => typeof message === "string");

          throw new Error(
            (firstError as string) || "ثبت وعده ناموفق بود."
          );
        }

        throw new Error(
          result.message || "ثبت وعده غذایی ناموفق بود."
        );
      }

      setSuccess("وعده غذایی با موفقیت ثبت شد! 🎉");

      setSelectedFoods([]);
      setSearch("");

      // Return to dashboard after successful registration
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در ثبت وعده غذایی"
      );
    } finally {
      setSaving(false);
    }
  }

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
              ثبت وعده غذایی
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-xl border border-border px-4 py-2 text-sm hover:bg-surface-muted transition"
          >
            بازگشت به داشبورد
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Title */}
        <section className="mb-8">
          <h2 className="text-3xl font-bold mb-3">
            ثبت وعده غذایی 🍽️
          </h2>

          <p className="text-muted leading-7">
            غذاهای مصرف‌شده را انتخاب کن و مقدار هرکدام را وارد کن
            تا ارزش غذایی وعده محاسبه شود.
          </p>
        </section>

        {/* Meal information */}
        <section className="bg-surface border border-border rounded-2xl p-6 mb-6">
          <h3 className="font-bold text-lg mb-5">
            اطلاعات وعده
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Meal type */}
            <div>
              <label className="block text-sm font-medium mb-2">
                نوع وعده
              </label>

              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
              >
                {mealTypes.map((meal) => (
                  <option key={meal.value} value={meal.value}>
                    {meal.emoji} {meal.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium mb-2">
                تاریخ
              </label>

              <input
                type="date"
                value={mealDate}
                onChange={(e) => setMealDate(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
              />
            </div>
          </div>
        </section>

        {/* Food search */}
        <section className="bg-surface border border-border rounded-2xl p-6 mb-6">
          <h3 className="font-bold text-lg mb-4">
            انتخاب غذا
          </h3>

          <input
            type="text"
            placeholder="نام غذا را جستجو کن..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-background border border-border rounded-xl px-4 py-3 mb-5 outline-none focus:border-primary"
          />

          {loadingFoods ? (
            <p className="text-muted text-center py-8">
              در حال دریافت فهرست غذاها...
            </p>
          ) : filteredFoods.length === 0 ? (
            <p className="text-muted text-center py-8">
              غذایی پیدا نشد.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFoods.map((food) => {
                const isSelected = selectedFoods.some(
                  (item) => item.food.id === food.id
                );

                return (
                  <div
                    key={food.id}
                    className="border border-border rounded-xl p-4 hover:border-primary transition"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <h4 className="font-bold">
                          {food.name}
                        </h4>

                        {food.category && (
                          <p className="text-xs text-muted mt-1">
                            {food.category.name}
                          </p>
                        )}
                      </div>

                      <span className="text-2xl">🥗</span>
                    </div>

                    <p className="text-sm text-muted mb-3">
                      در هر ۱۰۰ گرم:
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                      <span>
                        🔥 {formatNumber(food.nutrients.calories)} kcal
                      </span>

                      <span>
                        🥚 {formatNumber(food.nutrients.protein)} g
                      </span>

                      <span>
                        🍚{" "}
                        {formatNumber(food.nutrients.carbohydrates)} g
                      </span>

                      <span>
                        🥑 {formatNumber(food.nutrients.fat)} g
                      </span>
                    </div>

                    <button
                      onClick={() => addFood(food)}
                      className={`w-full rounded-xl py-2.5 text-sm font-medium transition ${
                        isSelected
                          ? "bg-primary text-white"
                          : "border border-primary text-primary hover:bg-primary hover:text-white"
                      }`}
                    >
                      {isSelected
                        ? "افزایش مقدار +۱۰۰ گرم"
                        : "＋ افزودن به وعده"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Selected foods */}
        <section className="bg-surface border border-border rounded-2xl p-6 mb-6">
          <h3 className="font-bold text-lg mb-5">
            غذاهای انتخاب‌شده
          </h3>

          {selectedFoods.length === 0 ? (
            <div className="text-center py-8 text-muted">
              <div className="text-4xl mb-3">🧺</div>

              هنوز غذایی انتخاب نکرده‌ای.
              <p className="text-sm mt-2">
                از بخش انتخاب غذا، مواد غذایی را اضافه کن.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedFoods.map((item) => {
                const nutrition = calculateNutrition(
                  item.food.nutrients,
                  item.quantity
                );

                return (
                  <div
                    key={item.food.id}
                    className="border border-border rounded-xl p-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-lg">
                          {item.food.name}
                        </h4>

                        <p className="text-sm text-muted mt-2">
                          کالری: {formatNumber(nutrition.calories)} |
                          پروتئین: {formatNumber(nutrition.protein)} گرم
                        </p>

                        <p className="text-sm text-muted mt-1">
                          کربوهیدرات:{" "}
                          {formatNumber(nutrition.carbohydrates)} گرم |
                          چربی: {formatNumber(nutrition.fat)} گرم
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div>
                          <label className="block text-xs text-muted mb-1">
                            مقدار (گرم)
                          </label>

                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) =>
                              updateQuantity(
                                item.food.id,
                                Number(e.target.value)
                              )
                            }
                            className="w-28 bg-background border border-border rounded-xl px-3 py-2 outline-none focus:border-primary"
                          />
                        </div>

                        <button
                          onClick={() => removeFood(item.food.id)}
                          className="mt-5 rounded-xl px-3 py-2 text-red-500 hover:bg-red-50 transition"
                          title="حذف غذا"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Total nutrition */}
        <section className="bg-primary text-white rounded-2xl p-6 mb-6">
          <h3 className="font-bold text-xl mb-5">
            مجموع ارزش غذایی وعده
          </h3>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-sm text-white/75 mb-2">
                کالری
              </p>

              <p className="text-2xl font-bold">
                {formatNumber(totals.calories)}
              </p>

              <p className="text-xs mt-1">kcal</p>
            </div>

            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-sm text-white/75 mb-2">
                پروتئین
              </p>

              <p className="text-2xl font-bold">
                {formatNumber(totals.protein)}
              </p>

              <p className="text-xs mt-1">گرم</p>
            </div>

            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-sm text-white/75 mb-2">
                کربوهیدرات
              </p>

              <p className="text-2xl font-bold">
                {formatNumber(totals.carbohydrates)}
              </p>

              <p className="text-xs mt-1">گرم</p>
            </div>

            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-sm text-white/75 mb-2">
                چربی
              </p>

              <p className="text-2xl font-bold">
                {formatNumber(totals.fat)}
              </p>

              <p className="text-xs mt-1">گرم</p>
            </div>
          </div>
        </section>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-5">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 mb-5">
            {success}
          </div>
        )}

        {/* Submit */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleSubmit}
            disabled={saving || selectedFoods.length === 0}
            className="flex-1 rounded-2xl bg-primary text-white font-bold py-4 hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving
              ? "در حال ثبت وعده..."
              : "ثبت وعده غذایی"}
          </button>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-2xl border border-border px-6 py-4 hover:bg-surface-muted transition"
          >
            انصراف
          </button>
        </div>
      </div>
    </main>
  );
}
