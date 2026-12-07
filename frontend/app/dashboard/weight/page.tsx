
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "http://127.0.0.1:8000/api";

type Measurement = {
  id: number;
  user_id: number;
  weight_kg: string | number;
  body_fat_percentage: string | number | null;
  measured_at: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type Profile = {
  height_cm?: number | string | null;
};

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

  return `${year}-${month}-${day}`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatDateShort(date: string) {
  return new Date(date).toLocaleDateString("fa-IR", {
    month: "short",
    day: "numeric",
  });
}

function getBMI(weight: number, heightCm: number) {
  const heightInMeters = heightCm / 100;

  if (heightInMeters <= 0) return 0;

  return weight / (heightInMeters * heightInMeters);
}

function getBMIStatus(bmi: number) {
  if (bmi < 18.5) return "کمتر از محدوده معمول";
  if (bmi < 25) return "محدوده معمول";
  if (bmi < 30) return "بالاتر از محدوده معمول";
  return "محدوده بالاتر";
}

export default function WeightPage() {
  const router = useRouter();

  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [height, setHeight] = useState<number | null>(null);

  const [weight, setWeight] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [measurementDate, setMeasurementDate] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const today = getToday();
    setMeasurementDate(today);

    const token = localStorage.getItem("smart_diet_token");
    const savedUser = localStorage.getItem("smart_diet_user");

    if (!token || !savedUser) {
      router.replace("/auth/login");
      return;
    }

    async function fetchData() {
      try {
        const [measurementsResponse, profileResponse] = await Promise.all([
          fetch(`${API_URL}/body-measurements`, {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_URL}/profile`, {
            headers: {
              Accept: "application/json",
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        if (
          measurementsResponse.status === 401 ||
          profileResponse.status === 401
        ) {
          localStorage.removeItem("smart_diet_token");
          localStorage.removeItem("smart_diet_user");
          router.replace("/auth/login");
          return;
        }

        const measurementsResult = await measurementsResponse.json();
        const profileResult = await profileResponse.json();

        if (!measurementsResponse.ok || !measurementsResult.success) {
          throw new Error("دریافت تاریخچه وزن ناموفق بود.");
        }

        setMeasurements(measurementsResult.data ?? []);

        if (profileResponse.ok) {
          const profileData =
            profileResult.data?.profile ??
            profileResult.data ??
            profileResult.profile ??
            profileResult;

          const profileHeight = Number(profileData?.height_cm);

          if (profileHeight > 0) {
            setHeight(profileHeight);
          }
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "ارتباط با سرور برقرار نشد. مطمئن شو Laravel در حال اجراست."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [router]);

  const sortedMeasurements = useMemo(() => {
    return [...measurements].sort(
      (a, b) =>
        new Date(a.measured_at).getTime() -
        new Date(b.measured_at).getTime()
    );
  }, [measurements]);

  const latestMeasurement = sortedMeasurements.at(-1) ?? null;

  const previousMeasurement =
    sortedMeasurements.length >= 2
      ? sortedMeasurements[sortedMeasurements.length - 2]
      : null;

  const weightDifference =
    latestMeasurement && previousMeasurement
      ? Number(latestMeasurement.weight_kg) -
        Number(previousMeasurement.weight_kg)
      : null;

  const currentBMI =
    latestMeasurement && height
      ? getBMI(Number(latestMeasurement.weight_kg), height)
      : null;

  const chartPoints = useMemo(() => {
    if (sortedMeasurements.length === 0) return [];

    const weights = sortedMeasurements.map((item) =>
      Number(item.weight_kg)
    );

    const minWeight = Math.min(...weights);
    const maxWeight = Math.max(...weights);

    const range = maxWeight - minWeight || 1;

    const width = 700;
    const height = 220;
    const padding = 25;

    return sortedMeasurements.map((item, index) => {
      const x =
        sortedMeasurements.length === 1
          ? width / 2
          : width -
            padding -
            (index / (sortedMeasurements.length - 1)) *
              (width - padding * 2);

      const y =
        height -
        padding -
        ((Number(item.weight_kg) - minWeight) / range) *
          (height - padding * 2);

      return {
        x,
        y,
        weight: Number(item.weight_kg),
        date: item.measured_at,
      };
    });
  }, [sortedMeasurements]);

  const chartPath = chartPoints
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  async function handleAddMeasurement(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const numericWeight = Number(weight);

    if (!numericWeight || numericWeight <= 0) {
      setError("وزن واردشده معتبر نیست.");
      return;
    }

    if (!measurementDate) {
      setError("تاریخ اندازه‌گیری را انتخاب کن.");
      return;
    }

    if (bodyFat && (Number(bodyFat) < 0 || Number(bodyFat) > 100)) {
      setError("درصد چربی بدن باید بین ۰ تا ۱۰۰ باشد.");
      return;
    }

    const token = localStorage.getItem("smart_diet_token");

    if (!token) {
      router.replace("/auth/login");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/body-measurements`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weight_kg: numericWeight,
          body_fat_percentage: bodyFat ? Number(bodyFat) : null,
          measured_at: `${measurementDate}T12:00:00`,
          notes: notes.trim() || null,
        }),
      });

      if (response.status === 401) {
        localStorage.removeItem("smart_diet_token");
        localStorage.removeItem("smart_diet_user");
        router.replace("/auth/login");
        return;
      }

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "ثبت وزن با خطا مواجه شد."
        );
      }

      setMeasurements((previous) => [
        ...previous,
        result.data,
      ]);

      setWeight("");
      setBodyFat("");
      setNotes("");
      setMeasurementDate(getToday());

      setSuccess("وزن جدید با موفقیت ثبت شد.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "ثبت وزن انجام نشد. اتصال سرور را بررسی کن."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMeasurement(id: number) {
    const confirmed = window.confirm(
      "آیا از حذف این اندازه‌گیری مطمئن هستی؟"
    );

    if (!confirmed) return;

    const token = localStorage.getItem("smart_diet_token");

    if (!token) {
      router.replace("/auth/login");
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/body-measurements/${id}`,
        {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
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
        throw new Error(result.message || "حذف رکورد ناموفق بود.");
      }

      setMeasurements((previous) =>
        previous.filter((item) => item.id !== id)
      );

      setSuccess("رکورد وزن با موفقیت حذف شد.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "حذف رکورد انجام نشد."
      );
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted">در حال بارگذاری اطلاعات وزن...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background p-4 sm:p-6 lg:p-8" dir="rtl">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-primary">
              مدیریت وزن
            </h1>
            <p className="text-muted mt-2">
              ثبت و بررسی روند تغییرات وزن بدن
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

        {/* Messages */}
        {error && (
          <div className="mb-6 rounded-2xl border border-red-300 bg-red-50 text-red-700 p-4">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-2xl border border-green-300 bg-green-50 text-green-700 p-4">
            {success}
          </div>
        )}

        {/* Summary cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">

          {/* Current weight */}
          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-3">⚖️</div>
            <p className="text-muted text-sm mb-2">آخرین وزن ثبت‌شده</p>

            <h2 className="text-3xl font-bold text-primary">
              {latestMeasurement
                ? formatNumber(Number(latestMeasurement.weight_kg))
                : "—"}
              {latestMeasurement && (
                <span className="text-base mr-2 text-muted">کیلوگرم</span>
              )}
            </h2>

            {latestMeasurement && (
              <p className="text-muted text-xs mt-3">
                {formatDate(latestMeasurement.measured_at)}
              </p>
            )}
          </div>

          {/* Weight difference */}
          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-3">📈</div>
            <p className="text-muted text-sm mb-2">تغییر نسبت به ثبت قبلی</p>

            <h2 className="text-3xl font-bold">
              {weightDifference === null
                ? "—"
                : `${weightDifference > 0 ? "+" : ""}${formatNumber(weightDifference)}`}
              {weightDifference !== null && (
                <span className="text-base mr-2 text-muted">کیلوگرم</span>
              )}
            </h2>

            <p className="text-muted text-xs mt-3">
              {previousMeasurement
                ? "مقایسه با اندازه‌گیری قبلی"
                : "برای مقایسه، حداقل دو رکورد لازم است"}
            </p>
          </div>

          {/* BMI */}
          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-3">🧮</div>
            <p className="text-muted text-sm mb-2">شاخص توده بدنی (BMI)</p>

            <h2 className="text-3xl font-bold">
              {currentBMI ? formatNumber(currentBMI) : "—"}
            </h2>

            <p className="text-muted text-xs mt-3">
              {currentBMI
                ? getBMIStatus(currentBMI)
                : height
                  ? "ابتدا وزن ثبت کن"
                  : "قد را در پروفایل ثبت کن"}
            </p>
          </div>

          {/* Total measurements */}
          <div className="bg-surface border border-border rounded-2xl p-6">
            <div className="text-3xl mb-3">📋</div>
            <p className="text-muted text-sm mb-2">تعداد اندازه‌گیری‌ها</p>

            <h2 className="text-3xl font-bold">
              {formatNumber(measurements.length)}
            </h2>

            <p className="text-muted text-xs mt-3">
              رکورد ذخیره‌شده
            </p>
          </div>
        </section>

        {/* Add measurement form */}
        <section className="bg-surface border border-border rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-bold mb-6">
            ثبت اندازه‌گیری جدید
          </h2>

          <form onSubmit={handleAddMeasurement}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">

              <div>
                <label className="block text-sm font-medium mb-2">
                  وزن (کیلوگرم) *
                </label>

                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max="500"
                  required
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="مثلاً 70.5"
                  className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  درصد چربی بدن (اختیاری)
                </label>

                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={bodyFat}
                  onChange={(e) => setBodyFat(e.target.value)}
                  placeholder="مثلاً 22"
                  className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  تاریخ اندازه‌گیری *
                </label>

                <input
                  type="date"
                  required
                  value={measurementDate}
                  onChange={(e) => setMeasurementDate(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  یادداشت
                </label>

                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="اختیاری"
                  className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-primary"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 rounded-xl bg-primary text-white px-6 py-3 font-semibold hover:opacity-90 transition disabled:opacity-50"
            >
              {saving ? "در حال ثبت..." : "ثبت وزن"}
            </button>
          </form>
        </section>

        {/* Weight chart */}
        <section className="bg-surface border border-border rounded-2xl p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <h2 className="text-xl font-bold">
                نمودار تغییرات وزن
              </h2>
              <p className="text-muted text-sm mt-1">
                روند وزن ثبت‌شده در طول زمان
              </p>
            </div>

            {latestMeasurement && (
              <div className="text-primary font-bold">
                آخرین وزن: {formatNumber(Number(latestMeasurement.weight_kg))} کیلوگرم
              </div>
            )}
          </div>

          {chartPoints.length === 0 ? (
            <div className="py-16 text-center text-muted">
              <div className="text-5xl mb-4">📊</div>
              <p>هنوز داده‌ای برای نمایش نمودار وجود ندارد.</p>
              <p className="text-sm mt-2">
                اولین وزن خود را ثبت کن تا نمودار ساخته شود.
              </p>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 700 250"
                className="w-full min-w-[500px]"
                role="img"
                aria-label="نمودار تغییرات وزن"
              >
                {/* Grid */}
                {[50, 100, 150, 200].map((y) => (
                  <line
                    key={y}
                    x1="20"
                    y1={y}
                    x2="680"
                    y2={y}
                    stroke="currentColor"
                    opacity="0.08"
                    strokeDasharray="5 5"
                  />
                ))}

                {/* Chart line */}
                {chartPoints.length > 1 && (
                  <path
                    d={chartPath}
                    fill="none"
                    stroke="var(--color-primary, #315f4c)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Points */}
                {chartPoints.map((point, index) => (
                  <g key={index}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r="7"
                      fill="var(--color-primary, #315f4c)"
                    />

                    <text
                      x={point.x}
                      y={point.y - 15}
                      textAnchor="middle"
                      fontSize="13"
                      fill="currentColor"
                    >
                      {formatNumber(point.weight)}
                    </text>
                  </g>
                ))}
              </svg>

              <div className="flex justify-between text-xs text-muted mt-2">
                <span>
                  {formatDateShort(sortedMeasurements[0].measured_at)}
                </span>

                <span>
                  {formatDateShort(
                    sortedMeasurements[sortedMeasurements.length - 1]
                      .measured_at
                  )}
                </span>
              </div>
            </div>
          )}
        </section>

        {/* History */}
        <section className="bg-surface border border-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">
              تاریخچه اندازه‌گیری‌ها
            </h2>
          </div>

          {measurements.length === 0 ? (
            <div className="text-center py-12 text-muted">
              <div className="text-5xl mb-4">⚖️</div>
              <p>هنوز هیچ اندازه‌گیری ثبت نشده است.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-right">
                <thead>
                  <tr className="border-b border-border text-muted text-sm">
                    <th className="py-4 px-3">تاریخ</th>
                    <th className="py-4 px-3">وزن</th>
                    <th className="py-4 px-3">چربی بدن</th>
                    <th className="py-4 px-3">یادداشت</th>
                    <th className="py-4 px-3">عملیات</th>
                  </tr>
                </thead>

                <tbody>
                  {[...measurements]
                    .sort(
                      (a, b) =>
                        new Date(b.measured_at).getTime() -
                        new Date(a.measured_at).getTime()
                    )
                    .map((measurement) => (
                      <tr
                        key={measurement.id}
                        className="border-b border-border last:border-0 hover:bg-background transition"
                      >
                        <td className="py-4 px-3 whitespace-nowrap">
                          {formatDate(measurement.measured_at)}
                        </td>

                        <td className="py-4 px-3 font-bold">
                          {formatNumber(Number(measurement.weight_kg))}
                          <span className="text-muted text-xs mr-1">
                            کیلوگرم
                          </span>
                        </td>

                        <td className="py-4 px-3">
                          {measurement.body_fat_percentage !== null
                            ? `${formatNumber(Number(measurement.body_fat_percentage))}٪`
                            : "—"}
                        </td>

                        <td className="py-4 px-3 max-w-[200px] truncate">
                          {measurement.notes || "—"}
                        </td>

                        <td className="py-4 px-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteMeasurement(measurement.id)
                            }
                            className="text-red-500 hover:text-red-700 transition"
                          >
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* BMI information */}
        <section className="mt-8 bg-surface border border-border rounded-2xl p-6">
          <h2 className="font-bold text-lg mb-3">
            درباره شاخص توده بدنی
          </h2>

          <p className="text-muted text-sm leading-8">
            شاخص توده بدنی (BMI) از تقسیم وزن بر مجذور قد بر حسب متر
            محاسبه می‌شود. این شاخص یک معیار کلی است و به‌تنهایی
            وضعیت سلامت یا ترکیب بدن را مشخص نمی‌کند.
          </p>

          {!height && (
            <button
              type="button"
              onClick={() => router.push("/dashboard/profile")}
              className="mt-4 text-primary font-semibold hover:underline"
            >
              تکمیل قد در پروفایل ←
            </button>
          )}
        </section>

      </div>
    </main>
  );
}
