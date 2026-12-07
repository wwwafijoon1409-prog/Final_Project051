
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface MealItem {
  id: number;
  quantity_grams: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  food?: {
    name: string;
  };
}

interface Meal {
  id: number;
  meal_type: string;
  meal_date: string;
  notes?: string;
  items: MealItem[];
}

const mealTypeLabels: Record<string, string> = {
  breakfast: "صبحانه",
  morning_snack: "میان‌وعده صبح",
  lunch: "ناهار",
  afternoon_snack: "میان‌وعده عصر",
  dinner: "شام",
  other: "سایر",
};

export default function MealHistoryPage() {
  const router = useRouter();

  const [meals, setMeals] = useState<Meal[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSelectedDate(new Date().toLocaleDateString("en-CA"));
  }, []);

  useEffect(() => {
    if (selectedDate) {
      fetchMeals();
    }
  }, [selectedDate]);

  async function fetchMeals() {
    setLoading(true);
    setError("");

    const token = localStorage.getItem("smart_diet_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:8000/api/meals", {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "دریافت اطلاعات ناموفق بود.");
      }

      const mealData = Array.isArray(result.data)
        ? result.data
        : result.data?.data || [];

      setMeals(mealData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت تاریخچه وعده‌ها"
      );
    } finally {
      setLoading(false);
    }
  }

  async function deleteMeal(mealId: number) {
    const confirmed = window.confirm(
      "آیا مطمئن هستید که می‌خواهید این وعده غذایی حذف شود؟"
    );

    if (!confirmed) return;

    const token = localStorage.getItem("smart_diet_token");

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/meals/${mealId}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "حذف وعده ناموفق بود.");
      }

      await fetchMeals();
    } catch (err) {
      alert(
        err instanceof Error
          ? err.message
          : "خطا در حذف وعده غذایی"
      );
    }
  }

  const filteredMeals = meals.filter(
    (meal) => meal.meal_date?.slice(0, 10) === selectedDate
  );

  function calculateMealTotals(meal: Meal) {
    return meal.items?.reduce(
      (total, item) => ({
        calories: total.calories + Number(item.calories || 0),
        protein: total.protein + Number(item.protein || 0),
        carbohydrates:
          total.carbohydrates + Number(item.carbohydrates || 0),
        fat: total.fat + Number(item.fat || 0),
      }),
      {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
      }
    ) || {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
    };
  }

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">
              تاریخچه وعده‌های غذایی
            </h1>
            <p className="mt-2 text-muted">
              مشاهده و مدیریت وعده‌های ثبت‌شده
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="rounded-xl border border-border bg-surface px-5 py-3 text-primary transition hover:opacity-80"
          >
            بازگشت به داشبورد
          </button>
        </div>

        {/* Date Filter */}
        <div className="rounded-2xl border border-border bg-surface p-5">
          <label className="mb-3 block font-medium text-primary">
            انتخاب تاریخ
          </label>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-border bg-background px-4 py-3 text-primary"
          />
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-muted">
            در حال دریافت اطلاعات...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-300 bg-red-50 p-5 text-red-700">
            {error}

            <button
              onClick={fetchMeals}
              className="mt-3 block rounded-lg bg-red-600 px-4 py-2 text-white"
            >
              تلاش مجدد
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filteredMeals.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center">
            <div className="mb-4 text-5xl">🍽️</div>

            <h2 className="text-xl font-bold text-primary">
              وعده‌ای برای این تاریخ ثبت نشده است
            </h2>

            <p className="mt-3 text-muted">
              می‌توانید یک وعده غذایی جدید ثبت کنید.
            </p>

            <button
              onClick={() => router.push("/dashboard/meals/new")}
              className="mt-6 rounded-xl bg-primary px-6 py-3 text-white transition hover:opacity-80"
            >
              ثبت وعده جدید
            </button>
          </div>
        )}

        {/* Meal List */}
        {!loading &&
          !error &&
          filteredMeals.map((meal) => {
            const totals = calculateMealTotals(meal);

            return (
              <div
                key={meal.id}
                className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
              >
                {/* Meal Header */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-primary">
                      {mealTypeLabels[meal.meal_type] ||
                        meal.meal_type}
                    </h2>

                    <p className="mt-1 text-sm text-muted">
                      {meal.meal_date}
                    </p>
                  </div>

                  <button
                    onClick={() => deleteMeal(meal.id)}
                    className="rounded-xl border border-red-300 px-4 py-2 text-red-600 transition hover:bg-red-50"
                  >
                    حذف وعده 🗑️
                  </button>
                </div>

                {/* Foods */}
                <div className="space-y-3">
                  {meal.items?.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-background p-4"
                    >
                      <div>
                        <p className="font-medium text-primary">
                          {item.food?.name || "ماده غذایی"}
                        </p>

                        <p className="mt-1 text-sm text-muted">
                          مقدار: {item.quantity_grams} گرم
                        </p>
                      </div>

                      <div className="text-left">
                        <p className="font-bold text-primary">
                          {Number(item.calories).toFixed(0)} کیلوکالری
                        </p>

                        <p className="text-xs text-muted">
                          پروتئین: {Number(item.protein).toFixed(1)} گرم
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
                  <div className="rounded-xl bg-background p-3 text-center">
                    <p className="text-sm text-muted">کالری</p>
                    <p className="mt-1 font-bold text-primary">
                      {totals.calories.toFixed(0)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-background p-3 text-center">
                    <p className="text-sm text-muted">پروتئین</p>
                    <p className="mt-1 font-bold text-primary">
                      {totals.protein.toFixed(1)} g
                    </p>
                  </div>

                  <div className="rounded-xl bg-background p-3 text-center">
                    <p className="text-sm text-muted">کربوهیدرات</p>
                    <p className="mt-1 font-bold text-primary">
                      {totals.carbohydrates.toFixed(1)} g
                    </p>
                  </div>

                  <div className="rounded-xl bg-background p-3 text-center">
                    <p className="text-sm text-muted">چربی</p>
                    <p className="mt-1 font-bold text-primary">
                      {totals.fat.toFixed(1)} g
                    </p>
                  </div>
                </div>

                {/* Notes */}
                {meal.notes && (
                  <div className="mt-4 rounded-xl bg-background p-4">
                    <p className="text-sm text-muted">یادداشت:</p>
                    <p className="mt-1 text-primary">{meal.notes}</p>
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </main>
  );
}
