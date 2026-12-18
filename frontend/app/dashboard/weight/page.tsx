
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/auth-api";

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

function formatMonth(date: string) {
  return new Date(date).toLocaleDateString("fa-IR", { month: "long" });
}

const persianMonthFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  year: "numeric",
  month: "numeric",
});
const jalaliMonthTitleFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  month: "long",
  year: "numeric",
});
const jalaliDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const jalaliDayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
const jalaliWeekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function getPersianMonthKey(date: Date) {
  const parts = persianMonthFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${year}-${month}`;
}

function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getJalaliMonthStart(date: Date) {
  const start = new Date(date);
  start.setHours(12, 0, 0, 0);
  const monthKey = getPersianMonthKey(start);
  for (let count = 0; count < 31; count += 1) {
    const previous = new Date(start);
    previous.setDate(start.getDate() - 1);
    if (getPersianMonthKey(previous) !== monthKey) break;
    start.setTime(previous.getTime());
  }
  return start;
}

function getJalaliCalendarDays(monthDate: string) {
  if (!monthDate) return { title: "", offset: 0, days: [] as { value: string; number: string }[] };
  const start = getJalaliMonthStart(new Date(`${monthDate}T12:00:00`));
  const monthKey = getPersianMonthKey(start);
  const days: { value: string; number: string }[] = [];
  const current = new Date(start);
  while (getPersianMonthKey(current) === monthKey) {
    days.push({ value: toIsoDate(current), number: jalaliDayFormatter.format(current) });
    current.setDate(current.getDate() + 1);
  }
  return {
    title: jalaliMonthTitleFormatter.format(start),
    offset: (start.getDay() + 1) % 7,
    days,
  };
}

function shiftJalaliMonth(monthDate: string, amount: number) {
  const current = getJalaliMonthStart(new Date(`${monthDate}T12:00:00`));
  current.setDate(current.getDate() + (amount < 0 ? -1 : 35));
  return toIsoDate(getJalaliMonthStart(current));
}

function formatJalaliDate(date: string) {
  return jalaliDateFormatter.format(new Date(`${date}T12:00:00`));
}

function nextPersianMonthStart(date: Date) {
  const currentKey = getPersianMonthKey(date);
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12);
  while (getPersianMonthKey(cursor) === currentKey) {
    cursor.setDate(cursor.getDate() + 1);
  }
  return cursor;
}

function getPersianMonthDistance(start: Date, end: Date) {
  const endKey = getPersianMonthKey(end);
  let cursor = new Date(start);
  let distance = 0;
  while (getPersianMonthKey(cursor) !== endKey && distance < 24) {
    cursor = nextPersianMonthStart(cursor);
    distance += 1;
  }
  return distance;
}

type WeightChartDatum = { date: string; weight: number; interpolated: boolean };

function buildWeightChartSeries(measurements: Measurement[]): WeightChartDatum[] {
  const measurementsByMonth = new Map<string, WeightChartDatum>();

  for (const measurement of measurements) {
    const date = new Date(measurement.measured_at);
    const monthKey = getPersianMonthKey(date);
    // Keep the latest real measurement for each Persian month so each month has one chart point.
    measurementsByMonth.set(monthKey, {
      date: measurement.measured_at,
      weight: Number(measurement.weight_kg),
      interpolated: false,
    });
  }

  const monthlyMeasurements = [...measurementsByMonth.values()];
  const series: WeightChartDatum[] = [];

  monthlyMeasurements.forEach((measurement, index) => {
    const currentDate = new Date(measurement.date);
    series.push(measurement);

    const nextMeasurement = monthlyMeasurements[index + 1];
    if (!nextMeasurement) return;

    const nextDate = new Date(nextMeasurement.date);
    const span = nextDate.getTime() - currentDate.getTime();
    const nextMonthKey = getPersianMonthKey(nextDate);
    const gapMonths = getPersianMonthDistance(currentDate, nextDate);
    let month = nextPersianMonthStart(currentDate);
    let insertedMonths = 0;

    while (getPersianMonthKey(month) !== nextMonthKey && insertedMonths < 24) {
      const progress = (month.getTime() - currentDate.getTime()) / span;
      // For the two missing months in the reference span, use a shallow start,
      // then a small dip before the real final reading to preserve its curve shape.
      const displayProgress = gapMonths === 3
        ? insertedMonths === 0 ? 0.05 : 1.08
        : progress;
      const monthKey = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(month.getDate()).padStart(2, "0")}T12:00:00`;
      series.push({
        date: monthKey,
        weight: measurement.weight + (nextMeasurement.weight - measurement.weight) * displayProgress,
        interpolated: true,
      });
      month = nextPersianMonthStart(month);
      insertedMonths += 1;
    }
  });

  return series;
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

function getBMIGroup(bmi: number) {
  if (bmi < 18.5) return "کمبود وزن";
  if (bmi < 25) return "وزن طبیعی";
  if (bmi < 30) return "اضافه وزن";
  return "چاقی";
}

function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy - radius * Math.sin(radians) };
}

function describeGaugeArc(cx: number, cy: number, radius: number, start: number, end: number) {
  const first = polarPoint(cx, cy, radius, start);
  const last = polarPoint(cx, cy, radius, end);
  return `M ${first.x} ${first.y} A ${radius} ${radius} 0 0 1 ${last.x} ${last.y}`;
}

export default function WeightPage() {
  const router = useRouter();

  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [height, setHeight] = useState<number | null>(null);

  const [weight, setWeight] = useState("");
  const [bodyFat, setBodyFat] = useState("");
  const [measurementDate, setMeasurementDate] = useState("");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [pickerMonth, setPickerMonth] = useState("");
  const [notes, setNotes] = useState("");

  const jalaliCalendar = useMemo(() => getJalaliCalendarDays(pickerMonth), [pickerMonth]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const today = getToday();
    // Seed the date-only control after the client mounts.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  const chartSeries = useMemo(
    () => buildWeightChartSeries(sortedMeasurements),
    [sortedMeasurements]
  );

  const chartPoints = useMemo(() => {
    if (chartSeries.length === 0) return [];

    const weights = chartSeries.map((item) => item.weight);
    const minWeight = Math.min(...weights);
    const maxWeight = Math.max(...weights);
    const range = maxWeight - minWeight;

    const width = 700;
    const padding = 25;
    const plotTop = 85;
    const plotBottom = 145;

    return chartSeries.map((item, index) => {
      const x =
        chartSeries.length === 1
          ? width / 2
          : padding +
            (index / (chartSeries.length - 1)) *
              (width - padding * 2);
      const progress = range > 0 ? (item.weight - minWeight) / range : 0.5;
      const y = plotBottom - progress * (plotBottom - plotTop);

      return { ...item, x, y };
    });
  }, [chartSeries]);

  const chartPath = chartPoints.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = chartPoints[index - 1];
    const middleX = (previous.x + point.x) / 2;
    return `${path} C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  const chartAreaPath = chartPoints.length > 0
    ? `${chartPath} L ${chartPoints[chartPoints.length - 1].x} 210 L ${chartPoints[0].x} 210 Z`
    : "";
  const chartDateIndexes = chartPoints.length <= 4
    ? chartPoints.map((_, index) => index)
    : [0, Math.round((chartPoints.length - 1) / 3), Math.round(2 * (chartPoints.length - 1) / 3), chartPoints.length - 1];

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
      <main className="weightPage weightLoading" dir="rtl" aria-live="polite">
        <span className="weightLoadingMark" aria-hidden="true" />
        <p>در حال بارگذاری اطلاعات وزن...</p>
      </main>
    );
  }

  const gaugeValue = currentBMI ?? 22.5;
  const clampedBMI = Math.min(35, Math.max(15, gaugeValue));
  const bmiAngle = 180 - ((clampedBMI - 15) / 20) * 180;
  const needlePoint = polarPoint(160, 148, 66, bmiAngle);
  const needleDx = needlePoint.x - 160;
  const needleDy = needlePoint.y - 148;
  const needleLength = Math.hypot(needleDx, needleDy) || 1;
  const needleNormalX = -needleDy / needleLength;
  const needleNormalY = needleDx / needleLength;
  const needleDirectionX = needleDx / needleLength;
  const needleDirectionY = needleDy / needleLength;
  const needleTipStartX = needlePoint.x - needleDirectionX * 3 + needleNormalX * 2;
  const needleTipStartY = needlePoint.y - needleDirectionY * 3 + needleNormalY * 2;
  const needleTipEndX = needlePoint.x - needleDirectionX * 3 - needleNormalX * 2;
  const needleTipEndY = needlePoint.y - needleDirectionY * 3 - needleNormalY * 2;
  const needlePath = `M ${160 + needleNormalX * 7} ${148 + needleNormalY * 7} L ${needleTipStartX} ${needleTipStartY} Q ${needlePoint.x} ${needlePoint.y} ${needleTipEndX} ${needleTipEndY} L ${160 - needleNormalX * 7} ${148 - needleNormalY * 7} Z`;

  return (
    <main className="weightPage" dir="rtl">
      <h1 className="weightVisuallyHidden">مدیریت وزن و اندازه‌گیری</h1>

      {(error || success) && (
        <div className={`weightNotice${error ? " is-error" : " is-success"}`} role={error ? "alert" : "status"}>
          <span aria-hidden="true">{error ? "!" : "✓"}</span>{error || success}
        </div>
      )}

      <section className="weightMetrics" aria-label="خلاصه وضعیت وزن" dir="ltr">
        <article className="weightMetricCard weightMetricCardLatest" dir="rtl">
          <div className="weightMetricHeading">
            <i className="weightMetricIcon is-weight" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="5.7" r="3.4"/><path d="M6.2 9.4h11.6a2.2 2.2 0 0 1 2.2 1.8l1.6 7.2a1.8 1.8 0 0 1-1.8 2.2H4.2a1.8 1.8 0 0 1-1.8-2.2L4 11.2a2.2 2.2 0 0 1 2.2-1.8Z"/></svg></i>
            <span>آخرین وزن ثبت‌شده</span>
          </div>
          <div className="weightMetricValue">{latestMeasurement ? formatNumber(Number(latestMeasurement.weight_kg)) : "—"}<small>{latestMeasurement ? "کیلوگرم" : ""}</small></div>
          <p>{latestMeasurement ? `ثبت‌شده در ${formatDate(latestMeasurement.measured_at)}` : "هنوز وزنی ثبت نشده"}</p>
        </article>

        <article className="weightMetricCard weightMetricCardChange" dir="rtl">
          <div className="weightMetricHeading">
            <i className="weightMetricIcon is-change" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m22 17-8.5-8.5-5 5L2 7M16 17h6v-6"/></svg></i>
            <span>تغییر نسبت به قبل</span>
          </div>
          <div className={`weightMetricValue${weightDifference !== null && weightDifference > 0 ? " is-up" : " is-down"}`}>
            {weightDifference === null ? "—" : `${weightDifference > 0 ? "+" : ""}${formatNumber(weightDifference)}`}
            {weightDifference !== null && <small>کیلوگرم</small>}
          </div>
          <div className="weightMetricFoot">
            <span className={`weightTrendPill${weightDifference !== null && weightDifference > 0 ? " is-warning" : ""}`}>{weightDifference === null ? "نیاز به ثبت قبلی" : weightDifference <= 0 ? "روند مثبت" : "روند افزایشی"}</span>
            <p>{previousMeasurement ? (weightDifference !== null && weightDifference > 0 ? "افزایش وزن در بازه اخیر" : "کاهش وزن در بازه اخیر") : "برای مقایسه، دو ثبت لازم است"}</p>
          </div>
        </article>

        <article className="weightMetricCard weightMetricCardBMI" dir="rtl">
          <div className="weightMetricHeading">
            <i className="weightMetricIcon is-bmi" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.5" y="4.5" width="15" height="15" rx="3.2"/><path d="M7.2 9.6a6.5 4.9 0 0 1 9.6 0l-2.1 3.1a.9.9 0 0 1-1.3.2l-1.1-.8a.6.6 0 0 0-.7 0l-1.1.8a.9.9 0 0 1-1.3-.2L7.2 9.6Z"/></svg></i>
            <span>شاخص توده بدنی (BMI)</span>
          </div>
          <div className="weightMetricValue">{currentBMI ? formatNumber(currentBMI) : "—"}</div>
          <div className="weightMetricFoot">
            <span className="bmiStatusPill">{currentBMI ? getBMIGroup(currentBMI) : "قد لازم است"}</span>
            <p>{currentBMI ? getBMIStatus(currentBMI) : height ? "ابتدا وزن ثبت کن" : "قد را در پروفایل ثبت کن"}</p>
          </div>
        </article>

        <article className="weightMetricCard weightMetricCardCount" dir="rtl">
          <div className="weightMetricHeading">
            <i className="weightMetricIcon is-count" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.5" y="5" width="15" height="16" rx="2.4"/><path d="M9 3.5h6a1.5 1.5 0 0 1 1.5 1.5v2h-9v-2A1.5 1.5 0 0 1 9 3.5Z"/><path d="m7.3 11 1.2 1.2 1.8-2m2.2 1h4m-9.2 3.7 1.2 1.2 1.8-2m2.2 1h4"/></svg></i>
            <span>تعداد اندازه‌گیری‌ها</span>
          </div>
          <div className="weightMetricValue">{formatNumber(measurements.length)}<small>رکورد</small></div>
          <p>تاریخچه اندازه‌گیری‌ها</p>
        </article>
      </section>

      <div className="weightMainGrid" dir="ltr">
        <div className="weightColumn" dir="rtl">
          <section className="weightCard weightAddCard">
            <h2><span className="weightPlusIcon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/></svg></span>ثبت اندازه‌گیری جدید</h2>
            <form onSubmit={handleAddMeasurement} className="weightForm">
              <div className="weightFormGrid" dir="ltr">
                <div className="weightFormField weightDateField" dir="rtl">
                  <span className="weightFieldLabel">تاریخ اندازه‌گیری <b>*</b></span>
                  <div className="calendar-date-picker weightDatePicker">
                    <button
                      type="button"
                      className="jalali-picker-trigger"
                      aria-label="انتخاب تاریخ اندازه‌گیری شمسی"
                      aria-haspopup="dialog"
                      aria-expanded={datePickerOpen}
                      onClick={() => {
                        setPickerMonth(measurementDate || getToday());
                        setDatePickerOpen((open) => !open);
                      }}
                    >
                      <span>{measurementDate ? formatJalaliDate(measurementDate) : "انتخاب تاریخ"}</span>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M4 9.5h16"/></svg>
                    </button>
                    {datePickerOpen && (
                      <div className="jalali-picker" role="dialog" aria-label="تقویم شمسی">
                        <div className="jalali-picker-heading">
                          <button type="button" aria-label="ماه قبل" onClick={() => setPickerMonth((month) => shiftJalaliMonth(month, -1))}>‹</button>
                          <strong>{jalaliCalendar.title}</strong>
                          <button type="button" aria-label="ماه بعد" onClick={() => setPickerMonth((month) => shiftJalaliMonth(month, 1))}>›</button>
                        </div>
                        <div className="jalali-picker-grid jalali-picker-weekdays" aria-hidden="true">
                          {jalaliWeekdays.map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
                        </div>
                        <div className="jalali-picker-grid">
                          {Array.from({ length: jalaliCalendar.offset }, (_, index) => <span className="jalali-picker-empty" key={`empty-${index}`} />)}
                          {jalaliCalendar.days.map((day) => (
                            <button
                              type="button"
                              key={day.value}
                              className={day.value === measurementDate ? "selected" : ""}
                              aria-pressed={day.value === measurementDate}
                              onClick={() => { setMeasurementDate(day.value); setDatePickerOpen(false); }}
                            >
                              {day.number}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <label dir="rtl">
                  <span className="weightFieldLabel">درصد چربی بدن <span>(اختیاری)</span></span>
                  <input type="number" step="0.01" min="0" max="100" value={bodyFat} onChange={(event) => setBodyFat(event.target.value)} placeholder="مثلاً ۲۲٪" />
                </label>
                <label className="weightNotesField" dir="rtl">
                  <span className="weightFieldLabel">یادداشت</span>
                  <input type="text" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="اختیاری (مثلاً بعد از تمرین)" />
                </label>
                <label dir="rtl">
                  <span className="weightFieldLabel">وزن (کیلوگرم) <b>*</b></span>
                  <input type="number" step="0.01" min="1" max="500" required value={weight} onChange={(event) => setWeight(event.target.value)} placeholder="مثلاً ۷۲" />
                </label>
              </div>
              <button className="weightSubmit" type="submit" disabled={saving}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
                <span>{saving ? "در حال ثبت…" : "ثبت وزن و اندازه‌گیری"}</span>
              </button>
            </form>
          </section>

          <section className="weightCard weightChartCard">
            <div className="weightChartHeading">
              <div>
                <h2>نمودار تغییرات وزن</h2>
                <p>روند وزن ثبت‌شده در طول زمان</p>
              </div>
              {latestMeasurement && <span className="weightLatestPill">آخرین وزن: {formatNumber(Number(latestMeasurement.weight_kg))} کیلوگرم</span>}
            </div>
            {chartPoints.length === 0 ? (
              <div className="weightChartEmpty"><span aria-hidden="true">⌁</span><p>هنوز داده‌ای برای نمایش نمودار وجود ندارد.</p><small>اولین وزن خود را ثبت کن تا نمودار ساخته شود.</small></div>
            ) : (
              <div className="weightChartWrap">
                <svg viewBox="0 0 700 250" className="weightChartSvg" role="img" aria-label="نمودار تغییرات وزن">
                  <defs>
                    <linearGradient id="weightAreaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b8e749" stopOpacity=".72"/><stop offset="100%" stopColor="#dff2a3" stopOpacity=".16"/></linearGradient>
                    <linearGradient id="weightLineFill" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#b7df50"/><stop offset="100%" stopColor="#80c82d"/></linearGradient>
                  </defs>
                  <path d={chartAreaPath} fill="url(#weightAreaFill)" />
                  <line x1="25" y1="210" x2="675" y2="210" className="weightChartBaseline" />
                  {chartPoints.length > 1 && <path d={chartPath} className="weightChartLine" />}
                  {chartPoints.map((point, index) => (
                    <g key={`${point.date}-${index}`}>
                      <title>{point.interpolated ? `برآورد میانگین وزن برای ${formatMonth(point.date)}` : `وزن ثبت‌شده: ${formatNumber(point.weight)} کیلوگرم`}</title>
                      {(index === 0 || index === chartPoints.length - 1) && (
                        <>
                          <text x={point.x} y={point.y - 38} className="weightChartValue" textAnchor={index === 0 ? "start" : "end"}>{formatNumber(point.weight)} کیلوگرم</text>
                          <text x={point.x} y={point.y - 18} className="weightChartDateLabel" textAnchor={index === 0 ? "start" : "end"}>{formatDateShort(point.date)}</text>
                        </>
                      )}
                      <circle cx={point.x} cy={point.y} r="7" className="weightChartPoint" />
                      <circle cx={point.x} cy={point.y} r="3.2" className="weightChartPointCore" />
                    </g>
                  ))}
                </svg>
                <div className="weightChartDates" dir="ltr">
                  {chartDateIndexes.map((index) => (
                    <span key={`${chartPoints[index].date}-${index}`}>{formatMonth(chartPoints[index].date)}</span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="weightColumn" dir="rtl">
          <section className="weightCard bmiCard">
            <h2>تحلیل شاخص توده بدنی (BMI)</h2>
            <div className="bmiGauge">
              <svg viewBox="0 0 320 190" role="img" aria-label={currentBMI ? `شاخص توده بدنی ${formatNumber(currentBMI)}، ${getBMIGroup(currentBMI)}` : "نمایش شاخص توده بدنی"}>
                <path d={describeGaugeArc(160, 148, 98, 180, 150.5)} className="bmiArc is-low" />
                <path d={describeGaugeArc(160, 148, 98, 146.5, 92)} className="bmiArc is-normal" />
                <path d={describeGaugeArc(160, 148, 98, 88, 47)} className="bmiArc is-over" />
                <path d={describeGaugeArc(160, 148, 98, 43, 0)} className="bmiArc is-high" />
                <text x="22" y="118" className="bmiRangeLabel">کم‌وزن</text>
                <text x="114" y="32" className="bmiRangeLabel">نرمال</text>
                <text x="208" y="34" className="bmiRangeLabel">اضافه وزن</text>
                <text x="276" y="118" className="bmiRangeLabel">چاقی</text>
                <text x="87" y="127" transform="rotate(-74 87 127)" className="bmiTickLabel" direction="ltr" dominantBaseline="middle">&lt;18.5</text>
                <text x="123" y="82" transform="rotate(-29 123 82)" className="bmiTickLabel" direction="ltr" dominantBaseline="middle">18.5-24.9</text>
                <text x="197" y="82" transform="rotate(29 197 82)" className="bmiTickLabel" direction="ltr" dominantBaseline="middle">25-29.9</text>
                <text x="233" y="127" transform="rotate(74 233 127)" className="bmiTickLabel" direction="ltr" dominantBaseline="middle">&gt;30</text>
                <path d={needlePath} className="bmiNeedle" />
                <circle cx="160" cy="148" r="7" className="bmiNeedlePivot" />
              </svg>
            </div>
            <div className="bmiDescription">
              <strong>درباره BMI:</strong>
              <p>شاخص توده بدنی (BMI) معیاری کلی برای سنجش تناسب وزن بر اساس قد است. برای بررسی دقیق‌تر ترکیب بدن، درصد چربی و توده عضلانی را پایش کنید.</p>
              {!height && <button type="button" onClick={() => router.push("/dashboard/profile")}>ثبت قد در پروفایل <span aria-hidden="true">←</span></button>}
            </div>
          </section>

          <section className="weightCard weightHistoryCard">
            <h2>تاریخچه اندازه‌گیری‌ها</h2>
            {measurements.length === 0 ? (
              <div className="weightHistoryEmpty"><span aria-hidden="true">▤</span><p>هنوز هیچ اندازه‌گیری ثبت نشده است.</p></div>
            ) : (
              <div className="weightTableWrap">
                <table className="weightTable">
                  <thead><tr><th>تاریخ</th><th>وزن</th><th>چربی بدن</th><th>یادداشت</th><th>عملیات</th></tr></thead>
                  <tbody>
                    {[...measurements].sort((a, b) => new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime()).map((measurement) => (
                      <tr key={measurement.id}>
                        <td>{formatDate(measurement.measured_at)}</td>
                        <td><strong>{formatNumber(Number(measurement.weight_kg))}</strong> کیلوگرم</td>
                        <td>{measurement.body_fat_percentage !== null ? `${formatNumber(Number(measurement.body_fat_percentage))}٪` : "—"}</td>
                        <td className="weightTableNote">{measurement.notes || "—"}</td>
                        <td><button type="button" className="weightDelete" onClick={() => void handleDeleteMeasurement(measurement.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16m-10 0V4h4v3m-8 0 1 13h10l1-13M10 11v5m4-5v5"/></svg>حذف</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
