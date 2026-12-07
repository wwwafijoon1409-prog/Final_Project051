
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface DailyGoals {
  target_calories: number;
  target_protein: number;
  target_carbohydrates: number;
  target_fat: number;
  start_date?: string;
  end_date?: string | null;
}

const API_URL = "http://127.0.0.1:8000/api";

function getLocalDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function GoalsPage() {
  const router = useRouter();

  const [goals, setGoals] = useState<DailyGoals>({
    target_calories: 2000,
    target_protein: 100,
    target_carbohydrates: 250,
    target_fat: 65,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchGoals();
  }, []);

  async function fetchGoals() {
    setLoading(true);
    setError("");

    const token = localStorage.getItem("smart_diet_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/daily-goals`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "دریافت اهداف ناموفق بود."
        );
      }

      let goalData = result.data;

      if (Array.isArray(goalData)) {
        goalData = goalData.length > 0 ? goalData[0] : null;
      }

      if (goalData?.data && Array.isArray(goalData.data)) {
        goalData = goalData.data[0] || null;
      }

      if (goalData) {
        setGoals({
          target_calories: Number(
            goalData.target_calories ?? 2000
          ),
          target_protein: Number(
            goalData.target_protein ?? 100
          ),
          target_carbohydrates: Number(
            goalData.target_carbohydrates ?? 250
          ),
          target_fat: Number(
            goalData.target_fat ?? 65
          ),
          start_date: goalData.start_date,
          end_date: goalData.end_date,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت اهداف تغذیه‌ای"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    field: keyof DailyGoals,
    value: string
  ) {
    setGoals((previous) => ({
      ...previous,
      [field]: value === "" ? 0 : Number(value),
    }));

    setSuccess("");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    const token = localStorage.getItem("smart_diet_token");

    if (!token) {
      router.replace("/login");
      setSaving(false);
      return;
    }

    if (
      goals.target_calories <= 0 ||
      goals.target_protein < 0 ||
      goals.target_carbohydrates < 0 ||
      goals.target_fat < 0
    ) {
      setError("لطفاً مقادیر معتبر وارد کنید.");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/daily-goals`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          target_calories: goals.target_calories,
          target_protein: goals.target_protein,
          target_carbohydrates: goals.target_carbohydrates,
          target_fat: goals.target_fat,
          start_date: goals.start_date || getLocalDate(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "ذخیره اهداف ناموفق بود."
        );
      }

      setSuccess(
        "اهداف تغذیه‌ای با موفقیت ذخیره شدند. 🎉"
      );

      if (result.data) {
        const savedData = Array.isArray(result.data)
          ? result.data[0]
          : result.data;

        if (savedData?.start_date) {
          setGoals((previous) => ({
            ...previous,
            start_date: savedData.start_date,
          }));
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در ذخیره اهداف"
      );
    } finally {
      setSaving(false);
    }
  }

  const goalFields = [
    {
      key: "target_calories" as const,
      title: "کالری روزانه",
      unit: "کیلوکالری",
      icon: "🔥",
      description: "میزان انرژی موردنظر در روز",
    },
    {
      key: "target_protein" as const,
      title: "پروتئین",
      unit: "گرم",
      icon: "💪",
      description: "هدف مصرف پروتئین روزانه",
    },
    {
      key: "target_carbohydrates" as const,
      title: "کربوهیدرات",
      unit: "گرم",
      icon: "🍚",
      description: "هدف مصرف کربوهیدرات روزانه",
    },
    {
      key: "target_fat" as const,
      title: "چربی",
      unit: "گرم",
      icon: "🥑",
      description: "هدف مصرف چربی روزانه",
    },
  ];

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">
              اهداف تغذیه‌ای
            </h1>

            <p className="mt-2 text-muted">
              اهداف روزانه خود را تنظیم و مدیریت کنید.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="rounded-xl border border-border bg-surface px-5 py-3 text-primary transition hover:opacity-80"
          >
            بازگشت به داشبورد
          </button>
        </div>

        {/* Information */}
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-start gap-3">
            <span className="text-3xl">🎯</span>

            <div>
              <h2 className="font-bold text-primary">
                تنظیم اهداف روزانه
              </h2>

              <p className="mt-2 text-sm leading-7 text-muted">
                با تعیین اهداف تغذیه‌ای، میزان مصرف روزانه خود را
                با مقادیر هدف مقایسه کنید و روند تغذیه خود را
                بهتر مدیریت کنید.
              </p>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-muted">
            در حال دریافت اطلاعات...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="space-y-6"
          >
            {/* Goal Inputs */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {goalFields.map((field) => (
                <div
                  key={field.key}
                  className="rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <span className="text-3xl">
                      {field.icon}
                    </span>

                    <div>
                      <h3 className="font-bold text-primary">
                        {field.title}
                      </h3>

                      <p className="text-sm text-muted">
                        {field.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={goals[field.key]}
                      onChange={(e) =>
                        handleChange(
                          field.key,
                          e.target.value
                        )
                      }
                      className="w-full rounded-xl border border-border bg-background p-3 text-primary outline-none transition focus:border-primary"
                      required
                    />

                    <span className="whitespace-nowrap text-sm text-muted">
                      {field.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
                {error}
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-700">
                {success}
              </div>
            )}

            {/* Save Button */}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-primary px-6 py-4 font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "در حال ذخیره..."
                : "ذخیره اهداف تغذیه‌ای"}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm leading-7 text-muted">
            مقادیر این صفحه صرفاً برای مدیریت اهداف تغذیه‌ای
            سامانه استفاده می‌شوند. تعیین اهداف مناسب باید با
            توجه به شرایط فردی و نیازهای بدن انجام شود.
          </p>
        </div>

      </div>
    </main>
  );
}
