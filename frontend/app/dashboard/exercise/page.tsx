"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

const API_URL = "/auth-api";
const WEEKDAY_NAMES = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const DEFAULT_WEIGHT_KG = 70;

const activityTypes = [
  { label: "پیاده‌روی", icon: "/exercise-activity-walk.png" },
  { label: "تمرین قدرتی", icon: "/exercise-activity-strength.png" },
  { label: "دویدن", icon: "/exercise-activity-run.png" },
  { label: "دوچرخه‌سواری", icon: "/exercise-activity-bike.png" },
  { label: "یوگا", icon: "/exercise-activity-yoga.png" },
] as const;

type ActivityType = (typeof activityTypes)[number]["label"];
const ACTIVITY_MET: Record<ActivityType, number> = {
  "پیاده‌روی": 3.5,
  "تمرین قدرتی": 5.8,
  "دویدن": 8.3,
  "دوچرخه‌سواری": 7.5,
  "یوگا": 3,
};

type BodyMeasurement = { weight_kg: number | string; measured_at: string };
type ExerciseIconName = "strength" | "walk" | "run" | "bike" | "yoga" | "timer" | "flame" | "chart" | "calendar" | "clock" | "edit" | "pencil" | "trash" | "check" | "minus" | "plus";

type ExerciseLog = {
  id: number;
  activity_name: string;
  duration_minutes: number;
  calories_burned: number | null;
  performed_at: string;
  notes: string | null;
};

type ApiResult = {
  success?: boolean;
  message?: string;
  data?: ExerciseLog;
  errors?: Record<string, string[]>;
};

const numberFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
const jalaliMonthPartsFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { year: "numeric", month: "numeric" });
const jalaliMonthTitleFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" });
const jalaliDayFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
const jalaliDateFieldFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });
const persianTimeFormatter = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const persianTimeDigitsFormatter = new Intl.NumberFormat("fa-IR", { minimumIntegerDigits: 2, maximumFractionDigits: 0, useGrouping: false });
const jalaliWeekdays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function getLocalDateTimeInput(value = new Date()) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 16);
}

function getLocalDateKey(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function getTodayKey() {
  return getLocalDateKey(new Date());
}

function getJalaliMonthKey(date: Date) {
  const parts = jalaliMonthPartsFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${year}-${month}`;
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

function getJalaliCalendarDays(monthDate: string) {
  if (!monthDate) return { title: "", offset: 0, days: [] as { value: string; number: string }[] };
  const start = getJalaliMonthStart(new Date(`${monthDate}T12:00:00`));
  const monthKey = getJalaliMonthKey(start);
  const days: { value: string; number: string }[] = [];
  const cursor = new Date(start);
  while (getJalaliMonthKey(cursor) === monthKey) {
    days.push({ value: getLocalDateKey(cursor), number: jalaliDayFormatter.format(cursor) });
    cursor.setDate(cursor.getDate() + 1);
  }
  return { title: jalaliMonthTitleFormatter.format(start), offset: (start.getDay() + 1) % 7, days };
}

function shiftJalaliMonth(monthDate: string, amount: number) {
  const current = getJalaliMonthStart(new Date(`${monthDate}T12:00:00`));
  current.setDate(current.getDate() + (amount < 0 ? -1 : 35));
  return getLocalDateKey(getJalaliMonthStart(current));
}

function formatExerciseHistoryDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const today = new Date();
  const todayKey = getLocalDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const dateKey = getLocalDateKey(parsed);
  if (dateKey === todayKey) return `امروز · ${persianTimeFormatter.format(parsed)}`;
  if (dateKey === getLocalDateKey(yesterday)) return `دیروز · ${persianTimeFormatter.format(parsed)}`;
  const parts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "short" }).formatToParts(parsed);
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${day} ${month}`;
}

function formatJalaliDateTimeField(value: string) {
  if (!value) return "تاریخ و ساعت را انتخاب کنید";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "تاریخ و ساعت را انتخاب کنید";
  const parts = jalaliDateFieldFormatter.formatToParts(parsed);
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  return `${day} ${month} ${year}، ${persianTimeFormatter.format(parsed)}`;
}

function formatPersianTimeValue(value: string) {
  const match = value.match(/T(\d{2}):(\d{2})/);
  if (!match) return "۰۰:۰۰";
  return `${persianTimeDigitsFormatter.format(Number(match[1]))}:${persianTimeDigitsFormatter.format(Number(match[2]))}`;
}

function buildSmoothChartPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M${points[0].x} ${points[0].y}`;

  const slopes = points.slice(0, -1).map((point, index) => {
    const next = points[index + 1];
    return (next.y - point.y) / (next.x - point.x);
  });
  const tangents = Array(points.length).fill(0) as number[];
  tangents[0] = slopes[0];
  tangents[tangents.length - 1] = slopes[slopes.length - 1];
  for (let index = 1; index < points.length - 1; index += 1) {
    const before = slopes[index - 1];
    const after = slopes[index];
    tangents[index] = before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  }

  for (let index = 0; index < slopes.length; index += 1) {
    const slope = slopes[index];
    if (slope === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      continue;
    }
    const alpha = tangents[index] / slope;
    const beta = tangents[index + 1] / slope;
    const magnitude = Math.hypot(alpha, beta);
    if (magnitude > 3) {
      const scale = 3 / magnitude;
      tangents[index] = scale * alpha * slope;
      tangents[index + 1] = scale * beta * slope;
    }
  }

  let path = `M${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const step = next.x - current.x;
    path += ` C${current.x + step / 3} ${current.y + tangents[index] * step / 3} ${next.x - step / 3} ${next.y - tangents[index + 1] * step / 3} ${next.x} ${next.y}`;
  }
  return path;
}

function estimateCalories(activityName: ActivityType, durationMinutes: number, weightKg: number) {
  return Math.round((ACTIVITY_MET[activityName] * 3.5 * weightKg * durationMinutes) / 200);
}

async function fetchLatestWeight(token: string): Promise<number | null> {
  try {
    const response = await fetch(`${API_URL}/body-measurements`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    });
    const result = (await response.json()) as { success?: boolean; data?: BodyMeasurement[] };
    if (!response.ok || !result.success || !Array.isArray(result.data)) return null;
    const latest = [...result.data].sort((a, b) => Date.parse(b.measured_at) - Date.parse(a.measured_at))[0];
    const weight = Number(latest?.weight_kg);
    return Number.isFinite(weight) && weight > 0 ? weight : null;
  } catch {
    return null;
  }
}

function getIconForActivity(activityName: string): ExerciseIconName {
  if (activityName.includes("دوچرخه")) return "bike";
  if (activityName.includes("دویدن")) return "run";
  if (activityName.includes("یوگا")) return "yoga";
  if (activityName.includes("پیاده")) return "walk";
  return "strength";
}

function getActivityKindLabel(activityName: string) {
  if (activityName.includes("یوگا")) return "انعطاف‌پذیری";
  if (activityName.includes("پیاده") || activityName.includes("دویدن") || activityName.includes("دوچرخه")) return "هوازی";
  return "قدرتی";
}

function ExerciseIcon({ name }: { name: ExerciseIconName }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  switch (name) {
    case "strength":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12" /></svg>;
    case "walk":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="14.5" cy="4.5" r="2" /><path d="m12 8-3 4 3.5 2.5-1 5M12 8l4 2 2 4m-9-2-3 4m5-1 4 3 2 4" /></svg>;
    case "run":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="15.5" cy="4" r="2" /><path d="m13 7-3 4 4 2 2-3 3 2m-9-1-4 3m8-1-3 4-1 5m1-5 5 2 2 4" /></svg>;
    case "bike":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="6" cy="16" r="4" /><circle cx="18" cy="16" r="4" /><path d="m6 16 4-7 4 7H6Zm4-7h4m-1-2h3m-3 2 5 7" /></svg>;
    case "yoga":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="4" r="2" /><path d="M12 7v5m0-3-5 2-3 4m8-6 5 2 3 4m-8-2-4 7m4-7 4 7M5 21h14" /></svg>;
    case "timer":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6m-3 0v3" /></svg>;
    case "flame":
      return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13 2c1 5-4 6-3 10 1-1 2-2 2-3 4 2 6 5 5 9a6 6 0 0 1-12 0c0-4 3-6 3-10 2 1 3 2 3 4 2-3 3-6 2-10Z" /></svg>;
    case "chart":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M3 3v18h18M7 14l4-4 3 2 6-7" /><path d="M17 5h3v3" /></svg>;
    case "calendar":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /></svg>;
    case "clock":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "edit":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5 4 16.5Z" /><path d="m13.8 6.7 3.5 3.5" /></svg>;
    case "pencil":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m4 17 11.8-11.8 3 3L7 20H4v-3Z" /><path d="M3 22h18" /></svg>;
    case "trash":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M4 7h16m-10-3h4m-7 3 1 13h8l1-13m-6 3v7m3-7v7" /></svg>;
    case "check":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="m5 12 4.5 4.5L19 7" /></svg>;
    case "minus":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M5 12h14" /></svg>;
    case "plus":
      return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}><path d="M12 5v14M5 12h14" /></svg>;
  }
}

export default function ExercisePage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const datePickerTriggerRef = useRef<HTMLButtonElement>(null);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const [datePickerPosition, setDatePickerPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [activityName, setActivityName] = useState<ActivityType>("تمرین قدرتی");
  const [duration, setDuration] = useState("");
  const [weightKg, setWeightKg] = useState(DEFAULT_WEIGHT_KG);
  const [performedAt, setPerformedAt] = useState("");
  const [calendarMonth, setCalendarMonth] = useState("");
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [timeOptionsOpen, setTimeOptionsOpen] = useState(false);
  const [todayKey, setTodayKey] = useState("");
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!datePickerOpen) return;
    let frame = 0;
    const positionPicker = () => {
      const trigger = datePickerTriggerRef.current;
      const picker = datePickerRef.current;
      if (!trigger || !picker) return;

      const rect = trigger.getBoundingClientRect();
      const width = Math.min(290, window.innerWidth - 24);
      picker.style.width = `${width}px`;
      const height = picker.getBoundingClientRect().height;
      const below = rect.bottom + 6;
      const top = below + height <= window.innerHeight - 12
        ? below
        : Math.max(12, rect.top - height - 6);
      const left = Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12));
      setDatePickerPosition({ top, left, width });
    };
    const schedulePosition = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(positionPicker);
    };

    schedulePosition();
    window.addEventListener("resize", schedulePosition);
    window.addEventListener("scroll", schedulePosition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedulePosition);
      window.removeEventListener("scroll", schedulePosition, true);
    };
  }, [datePickerOpen, calendarMonth, timeOptionsOpen]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("openCalendar") !== "1") return;
    const frame = window.requestAnimationFrame(() => {
      const trigger = datePickerTriggerRef.current;
      if (trigger) {
        trigger.scrollIntoView({ behavior: "smooth", block: "center" });
        trigger.click();
      }
      url.searchParams.delete("openCalendar");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const fetchLogs = useCallback(async (token: string) => {
    const response = await fetch(`${API_URL}/exercise-logs`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    });
    const result = (await response.json()) as ApiResult & { data?: ExerciseLog[] };
    if (response.status === 401) {
      localStorage.removeItem("smart_diet_token");
      localStorage.removeItem("smart_diet_user");
      router.replace("/auth/login");
      return;
    }
    if (!response.ok || !result.success) throw new Error(result.message || "دریافت سوابق ورزش انجام نشد.");
    setLogs(Array.isArray(result.data) ? result.data : []);
  }, [router]);

  useEffect(() => {
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    void fetchLatestWeight(token).then((latestWeight) => {
      if (latestWeight !== null) setWeightKg(latestWeight);
    });
    // Loading remote data is the effect's synchronization with the API.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchLogs(token)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "دریافت سوابق ورزش انجام نشد."))
      .finally(() => {
        const now = getLocalDateTimeInput();
        setPerformedAt(now);
        setCalendarMonth(now.slice(0, 10));
        setTodayKey(getTodayKey());
        setLoading(false);
      });
  }, [fetchLogs, router]);

  const todaySummary = useMemo(() => {
    const todayLogs = logs.filter((log) => {
      const parsed = new Date(log.performed_at);
      return !Number.isNaN(parsed.getTime()) && getLocalDateKey(parsed) === todayKey;
    });
    return {
      sessions: todayLogs.length,
      minutes: todayLogs.reduce((sum, log) => sum + Number(log.duration_minutes || 0), 0),
      calories: todayLogs.reduce((sum, log) => sum + Number(log.calories_burned || 0), 0),
    };
  }, [logs, todayKey]);

  const estimatedCalories = useMemo(() => {
    const minutes = Number(duration);
    if (!Number.isFinite(minutes) || minutes <= 0) return null;
    return estimateCalories(activityName, minutes, weightKg);
  }, [activityName, duration, weightKg]);

  const selectedDateKey = performedAt ? performedAt.slice(0, 10) : "";
  const calendarData = useMemo(
    () => getJalaliCalendarDays(calendarMonth || selectedDateKey || todayKey),
    [calendarMonth, selectedDateKey, todayKey],
  );

  const weeklyData = useMemo(() => {
    const today = new Date(`${todayKey || "2000-01-01"}T12:00:00`);
    const saturdayOffset = (today.getDay() + 1) % 7;
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - saturdayOffset);
    const buckets = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + index);
      return { key: getLocalDateKey(date), label: WEEKDAY_NAMES[index], minutes: 0, calories: 0, sessions: 0 };
    });
    const byDate = new Map(buckets.map((day) => [day.key, day]));
    logs.forEach((log) => {
      const parsed = new Date(log.performed_at);
      if (Number.isNaN(parsed.getTime())) return;
      const day = byDate.get(getLocalDateKey(parsed));
      if (!day) return;
      day.minutes += Number(log.duration_minutes || 0);
      day.calories += Number(log.calories_burned || 0);
      day.sessions += 1;
    });
    return buckets;
  }, [logs, todayKey]);

  const weeklySummary = useMemo(() => ({
    sessions: weeklyData.reduce((sum, day) => sum + day.sessions, 0),
    minutes: weeklyData.reduce((sum, day) => sum + day.minutes, 0),
  }), [weeklyData]);

  const chartPaths = useMemo(() => {
    const maxMinutes = Math.max(60, ...weeklyData.map((day) => day.minutes));
    const maxCalories = Math.max(150, ...weeklyData.map((day) => day.calories));
    const points = weeklyData.map((day, index) => {
      const x = 29 + index * 43;
      return {
        x,
        minuteY: 180 - (day.minutes / maxMinutes) * 112,
        calorieY: 180 - (day.calories / maxCalories) * 92,
        barHeight: (day.minutes / maxMinutes) * 136,
      };
    });
    const minuteLine = buildSmoothChartPath(points.map((point) => ({ x: point.x, y: point.minuteY })));
    const calorieLine = buildSmoothChartPath(points.map((point) => ({ x: point.x, y: point.calorieY })));
    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    const minuteArea = points.length > 0 ? `${minuteLine} L${lastPoint.x} 184 L${firstPoint.x} 184 Z` : "";
    return { points, minutes: minuteLine, calories: calorieLine, minuteArea };
  }, [weeklyData]);

  function updatePerformedDate(dateKey: string) {
    const time = performedAt.slice(11, 16) || "12:00";
    setPerformedAt(`${dateKey}T${time}`);
    setCalendarMonth(dateKey);
    setDatePickerOpen(false);
    setTimeOptionsOpen(false);
  }

  function updatePerformedTime(time: string) {
    const dateKey = selectedDateKey || todayKey || getTodayKey();
    setPerformedAt(`${dateKey}T${time}`);
  }

  function resetForm() {
    setActivityName("تمرین قدرتی");
    setDuration("");
    setNotes("");
    const now = getLocalDateTimeInput();
    setPerformedAt(now);
    setCalendarMonth(now.slice(0, 10));
    setDatePickerOpen(false);
    setTimeOptionsOpen(false);
    setEditingId(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(performedAt)) {
      setError("لطفاً تاریخ و ساعت تمرین را انتخاب کنید.");
      return;
    }
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    setSaving(true);
    try {
      const isEditing = editingId !== null;
      const response = await fetch(`${API_URL}/exercise-logs${isEditing ? `/${editingId}` : ""}`, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          activity_name: activityName.trim(),
          duration_minutes: Number(duration),
          calories_burned: estimateCalories(activityName, Number(duration), weightKg),
          performed_at: performedAt,
          notes: notes.trim() || null,
        }),
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok || !result.success || !result.data) {
        const validationMessage = result.errors ? Object.values(result.errors).flat()[0] : null;
        throw new Error(validationMessage || result.message || "ثبت فعالیت ورزشی انجام نشد.");
      }
      if (isEditing) {
        setLogs((previous) => previous.map((log) => log.id === editingId ? result.data as ExerciseLog : log).sort((a, b) => new Date(b.performed_at).getTime() - new Date(a.performed_at).getTime()));
      } else {
        setLogs((previous) => [result.data as ExerciseLog, ...previous]);
      }
      resetForm();
      setSuccess(isEditing ? "فعالیت ورزشی ویرایش شد." : "فعالیت ورزشی با موفقیت ثبت شد.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "ثبت فعالیت ورزشی انجام نشد.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(log: ExerciseLog) {
    const matchingActivity = activityTypes.find((type) => type.label === log.activity_name)?.label;
    setActivityName(matchingActivity || "تمرین قدرتی");
    setDuration(String(log.duration_minutes));
    const dateTime = getLocalDateTimeInput(new Date(log.performed_at));
    setPerformedAt(dateTime);
    setCalendarMonth(dateTime.slice(0, 10));
    setDatePickerOpen(false);
    setTimeOptionsOpen(false);
    setNotes(log.notes || "");
    setEditingId(log.id);
    setError("");
    setSuccess("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleDelete(id: number) {
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`${API_URL}/exercise-logs/${id}`, {
        method: "DELETE",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok || !result.success) throw new Error(result.message || "حذف فعالیت ورزشی انجام نشد.");
      setLogs((previous) => previous.filter((log) => log.id !== id));
      if (editingId === id) resetForm();
      setSuccess("فعالیت ورزشی حذف شد.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "حذف فعالیت ورزشی انجام نشد.");
    }
  }

  const weeklyProgress = Math.min(100, Math.round((weeklySummary.sessions / 5) * 100));

  return (
    <main className="exercisePage exercisePageReference" dir="rtl">
      <section className="exerciseHero exerciseHeroReference">
        <div className="exerciseHeroIcon" aria-hidden="true"><Image src="/exercise-dumbbell-reference.png" alt="" width={190} height={190} priority /></div>
        <div className="exerciseWeeklyGoalCopy" dir="rtl">
          <span>هدف هفتگی</span>
          <strong>{numberFormat.format(Math.min(weeklySummary.sessions, 5))} از ۵ جلسه تمرین</strong>
        </div>
        <div className="exerciseHeroText" dir="rtl">
          <h1>تمرین و فعالیت بدنی روزانه</h1>
          <p>ثبت منظم فعالیت‌ها به بهبود سوخت‌وساز و دستیابی سریع‌تر به اهداف سلامتی کمک می‌کند.</p>
        </div>
        <div className="exerciseGoalRing" style={{ "--goal-progress": `${weeklyProgress}%` } as React.CSSProperties} aria-label={`${numberFormat.format(weeklyProgress)} درصد از هدف هفتگی`}>
          <span>{numberFormat.format(weeklyProgress)}٪</span>
        </div>
      </section>

      <section className="exerciseStats exerciseStatsReference" aria-label="خلاصه فعالیت ورزشی">
        <article className="exerciseMetric">
          <span className="exerciseMetricIcon is-weekly" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5v15h16"/><path d="m7 15 4-5 3 3 6-7"/></svg></span>
          <div><span>میانگین هفتگی</span><strong>{numberFormat.format(weeklySummary.minutes)} <small>دقیقه</small></strong><p>{numberFormat.format(weeklySummary.sessions)} جلسه در هفتهٔ اخیر</p></div>
        </article>
        <article className="exerciseMetric">
          <span className="exerciseMetricIcon is-calories" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.5c.9 2.8-.1 4.4-1.3 5.7-.6-.9-.9-1.8-.9-2.7C7.1 7.8 5 10.7 5 13.7a7 7 0 0 0 14 0c0-4.3-2.5-7.8-7-11.2Z"/><path fill="#fff0e9" d="M12 12.2c-1.2 1.1-2 2.1-2 3.4a2 2 0 0 0 4 0c0-1.2-.8-2.4-2-3.4Z"/></svg></span>
          <div><span>کالری سوزانده‌شده</span><strong>{numberFormat.format(todaySummary.calories)} <small>کیلوکالری</small></strong><p>سوخت‌وساز فعال امروز</p></div>
        </article>
        <article className="exerciseMetric">
          <span className="exerciseMetricIcon is-duration" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="14" r="7.5"/><path d="M12 10v4l2.6 1.5M9.5 3h5M12 3v3M17.5 6l1.3 1.3"/></svg></span>
          <div><span>مدت تمرین امروز</span><strong>{numberFormat.format(todaySummary.minutes)} <small>دقیقه</small></strong><p>تمرین قدرتی و هوازی</p></div>
        </article>
        <article className="exerciseMetric">
          <span className="exerciseMetricIcon is-sessions" aria-hidden="true"><Image src="/exercise-metric-dumbbell.png" alt="" width={27} height={27} /></span>
          <div><span>جلسه‌های امروز</span><strong>{numberFormat.format(todaySummary.sessions)} <small>جلسه</small></strong><p>ثبت‌شده برای امروز</p></div>
        </article>
      </section>

      {(error || success) && <p className={`exerciseNotice${error ? " is-error" : " is-success"}`} role={error ? "alert" : "status"}>{error || success}</p>}

      <div className="exerciseColumns exerciseWorkspace">
        <section className="exerciseCard exerciseHistoryCard exerciseReferenceCard" aria-labelledby="exercise-history-title">
          <div className="exerciseHistoryHeading">
            <div><h2 id="exercise-history-title">سوابق تمرین</h2><p className="exerciseCardHint">آخرین فعالیت‌های ثبت‌شده</p></div>
          </div>
          {loading ? <p className="exerciseEmpty">در حال دریافت سوابق…</p> : logs.length === 0 ? (
            <div className="exerciseEmpty exerciseEmptyReference"><span aria-hidden="true"><ExerciseIcon name="strength" /></span><p>هنوز تمرینی ثبت نکرده‌ای.</p><small>بعد از ثبت اولین فعالیت، سوابق اینجا نمایش داده می‌شود.</small></div>
          ) : (
            <ul className="exerciseLogList exerciseLogListReference">
              {logs.map((log) => {
                const icon = log.notes?.includes("تردمیل") ? "treadmill" : getIconForActivity(log.activity_name);
                return (
                  <li key={log.id} className="exerciseLogItem exerciseLogItemReference">
                    <span className={`exerciseLogMark${icon === "bike" ? " exerciseHistoryBikeMark" : ""}`} aria-hidden="true"><Image className={icon === "bike" ? "exerciseHistoryBikeImage" : ""} src={icon === "bike" ? "/exercise-history-bike.svg" : `/exercise-history-${icon}.png`} alt="" width={34} height={34} /></span>
                    <span className="exerciseLogType">{getActivityKindLabel(log.activity_name)}</span>
                    <div className="exerciseLogTopLine">
                      <strong className="exerciseLogActivityName">{log.activity_name}</strong>
                      <div className="exerciseLogNumbers"><b>{numberFormat.format(log.duration_minutes)} دقیقه</b>{log.calories_burned !== null && <small>{numberFormat.format(log.calories_burned)} کیلوکالری</small>}</div>
                      <time dateTime={log.performed_at}>{formatExerciseHistoryDate(log.performed_at)}</time>
                    </div>
                    <div className="exerciseLogInfo exerciseLogInfoReference">
                      <div className="exerciseLogActions">
                        <button type="button" className="exerciseEdit" onClick={() => startEdit(log)} aria-label={`ویرایش ${log.activity_name}`}><ExerciseIcon name="pencil" />ویرایش</button>
                        <button type="button" className="exerciseDelete" onClick={() => void handleDelete(log.id)} aria-label={`حذف ${log.activity_name}`}><ExerciseIcon name="trash" />حذف</button>
                      </div>
                      {log.notes && <p className="exerciseLogNote">{log.notes}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="exerciseCard exerciseChartCard exerciseReferenceCard" aria-labelledby="exercise-chart-title">
          <div className="exerciseChartHeading"><div><h2 id="exercise-chart-title">روند فعالیت هفتگی</h2><p className="exerciseCardHint">مدت و نوع فعالیت‌های ثبت‌شده</p></div></div>
          <div className="exerciseChartMeta">
            <span className="exerciseWeeklyDurationBadge" aria-label={`${numberFormat.format(weeklySummary.minutes)} دقیقه در این هفته`}>
              <ExerciseIcon name="pencil" />
              <span dir="rtl">{numberFormat.format(weeklySummary.minutes)} دقیقه</span>
            </span>
            <div className="exerciseChartLegend"><span><i className="is-duration" />مدت تمرین امروز</span><span><ExerciseIcon name="flame" />تمرین قدرتی و هوازی</span></div>
          </div>
          <div className="exerciseChartPlot">
            <svg viewBox="0 0 320 205" role="img" aria-label="نمودار روند فعالیت هفت روز گذشته">
              <defs>
                <linearGradient id="exercise-duration-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#78b95e" stopOpacity=".2" /><stop offset="100%" stopColor="#78b95e" stopOpacity="0" /></linearGradient>
                <linearGradient id="exercise-duration-bars" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a9d78e" /><stop offset="100%" stopColor="#d8eccb" /></linearGradient>
              </defs>
              {[42, 78, 114, 150, 184].map((y) => <line key={y} x1="9" x2="310" y1={y} y2={y} className="exerciseChartGrid" />)}
              <path d={chartPaths.minuteArea} className="exerciseChartArea" />
              {chartPaths.points.map((point, index) => <rect key={`bar-${weeklyData[index].key}`} className="exerciseChartBar" x={point.x - 7} y={184 - point.barHeight} width="13" height={point.barHeight} rx="6.5" />)}
              <path d={chartPaths.minutes} className="exerciseChartLine is-duration" />
              <path d={chartPaths.calories} className="exerciseChartLine is-intensity" />
              {chartPaths.points.map((point, index) => <circle key={`minute-${weeklyData[index].key}`} className="exerciseChartDot is-duration" cx={point.x} cy={point.minuteY} r="3.5" />)}
              {chartPaths.points.map((point, index) => <circle key={`calorie-${weeklyData[index].key}`} className="exerciseChartDot is-intensity" cx={point.x} cy={point.calorieY} r="3.5" />)}
            </svg>
            <div className="exerciseChartDays">{weeklyData.map((day) => <span key={day.key}>{day.label}</span>)}</div>
          </div>
        </section>

        <section className="exerciseCard exerciseFormCard exerciseEntryCard exerciseReferenceCard" aria-labelledby="exercise-form-title">
          <h2 id="exercise-form-title">{editingId ? "ویرایش تمرین" : "ثبت تمرین جدید"}</h2>
          <p className="exerciseCardHint">فعالیت امروزت را وارد کن تا در سوابق ذخیره شود.</p>
          <form id="exercise-entry-form" ref={formRef} onSubmit={handleSubmit}>
            <div className="exerciseFieldGroup">
              <label className="exerciseFieldLabel">نوع فعالیت</label>
              <div className="exerciseActivityOptions" role="group" aria-label="انتخاب نوع فعالیت">
                {activityTypes.map((type) => (
                  <button key={type.label} className={`exerciseActivityOption${activityName === type.label ? " is-selected" : ""}`} type="button" aria-pressed={activityName === type.label} onClick={() => setActivityName(type.label)}>
                    <Image src={type.icon} alt="" width={26} height={30} /><span>{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="exerciseFormPair exerciseFormPairReference">
              <label className="exerciseFieldLabel"><span>مدت تمرین (دقیقه) <span className="exerciseRequired">*</span></span>
                <span className="exerciseStepper">
                  <button className="exerciseDurationStepButton" type="button" aria-label="افزایش مدت تمرین" onClick={() => setDuration((value) => String(Math.min(1440, Number(value || 0) + 5)))}><ExerciseIcon name="plus" /></button>
                  <span className="exerciseDurationValue">
                    <input type="number" inputMode="numeric" min="1" max="1440" value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="۴۵" required />
                    <span>دقیقه</span>
                  </span>
                  <button className="exerciseDurationStepButton" type="button" aria-label="کاهش مدت تمرین" onClick={() => setDuration((value) => String(Math.max(1, Number(value || 0) - 5)))}><ExerciseIcon name="minus" /></button>
                </span>
              </label>
              <label className="exerciseFieldLabel">کالری مصرف‌شده (کیلوکالری)
                <input type="text" value={estimatedCalories === null ? "" : numberFormat.format(estimatedCalories)} placeholder="پس از انتخاب ورزش و زمان" readOnly title="محاسبه خودکار بر اساس نوع فعالیت، مدت تمرین و آخرین وزن ثبت‌شده" aria-live="polite" />
              </label>
            </div>

            <div className="exerciseFieldLabel exerciseDateTimeGroup">
              <span>تاریخ و ساعت <span className="exerciseRequired">*</span></span>
              <div className="exerciseDateTimeField">
                <button id="exercise-date-time-trigger" ref={datePickerTriggerRef} className="exerciseDateTimeTrigger" type="button" aria-haspopup="dialog" aria-controls="exercise-jalali-picker" aria-expanded={datePickerOpen} aria-label={`انتخاب تاریخ و ساعت، ${formatJalaliDateTimeField(performedAt)}`} onClick={() => {
                  if (!datePickerOpen) {
                    setCalendarMonth(selectedDateKey || todayKey || getTodayKey());
                    setDatePickerPosition(null);
                  } else {
                    setTimeOptionsOpen(false);
                  }
                  setDatePickerOpen((open) => !open);
                }}>
                  <span>{formatJalaliDateTimeField(performedAt)}</span>
                  <span className="exerciseDateTimeIcons" aria-hidden="true"><ExerciseIcon name="calendar" /><ExerciseIcon name="clock" /></span>
                </button>
                {datePickerOpen && typeof document !== "undefined" && createPortal(
                  <div
                    ref={datePickerRef}
                    id="exercise-jalali-picker"
                    className="exerciseJalaliPicker"
                    role="dialog"
                    aria-label="انتخاب تاریخ شمسی و ساعت"
                    style={{
                      top: datePickerPosition?.top ?? 0,
                      left: datePickerPosition?.left ?? 0,
                      width: datePickerPosition?.width ?? 290,
                      visibility: datePickerPosition ? "visible" : "hidden",
                    }}
                  >
                    <div className="exerciseJalaliPickerHeading">
                      <button type="button" aria-label="ماه بعد" onClick={() => setCalendarMonth(shiftJalaliMonth(calendarMonth || selectedDateKey || todayKey, 1))}>‹</button>
                      <strong>{calendarData.title}</strong>
                      <button type="button" aria-label="ماه قبل" onClick={() => setCalendarMonth(shiftJalaliMonth(calendarMonth || selectedDateKey || todayKey, -1))}>›</button>
                    </div>
                    <div className="exerciseJalaliCalendar" role="grid" aria-label={calendarData.title}>
                      {jalaliWeekdays.map((day, index) => <span key={`weekday-${index}`} className="exerciseJalaliWeekday" role="columnheader">{day}</span>)}
                      {Array.from({ length: calendarData.offset }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
                      {calendarData.days.map((day) => <button key={day.value} type="button" role="gridcell" aria-selected={selectedDateKey === day.value} className={selectedDateKey === day.value ? "is-selected" : ""} onClick={() => updatePerformedDate(day.value)}>{day.number}</button>)}
                    </div>
                    <div className="exerciseJalaliTime">
                      <span className="exerciseJalaliTimeLabel">ساعت</span>
                      <button className="exerciseJalaliTimeButton" type="button" aria-controls="exercise-time-options" aria-expanded={timeOptionsOpen} onClick={() => setTimeOptionsOpen((open) => !open)}>
                        <span>{timeOptionsOpen ? "بستن انتخابگر" : "انتخاب ساعت"}</span><ExerciseIcon name="clock" />
                      </button>
                      <output className="exerciseJalaliTimeValue" dir="ltr">{formatPersianTimeValue(performedAt)}</output>
                    </div>
                    {timeOptionsOpen && <div id="exercise-time-options" className="exerciseJalaliTimeOptions" dir="rtl">
                      <label>ساعت
                        <select aria-label="ساعت تمرین" value={performedAt.slice(11, 13) || "00"} onChange={(event) => updatePerformedTime(`${event.target.value}:${performedAt.slice(14, 16) || "00"}`)}>
                          {Array.from({ length: 24 }, (_, hour) => {
                            const value = String(hour).padStart(2, "0");
                            return <option key={value} value={value}>{persianTimeDigitsFormatter.format(hour)}</option>;
                          })}
                        </select>
                      </label>
                      <span aria-hidden="true">:</span>
                      <label>دقیقه
                        <select aria-label="دقیقه تمرین" value={performedAt.slice(14, 16) || "00"} onChange={(event) => updatePerformedTime(`${performedAt.slice(11, 13) || "00"}:${event.target.value}`)}>
                          {Array.from({ length: 60 }, (_, minute) => {
                            const value = String(minute).padStart(2, "0");
                            return <option key={value} value={value}>{persianTimeDigitsFormatter.format(minute)}</option>;
                          })}
                        </select>
                      </label>
                    </div>}
                  </div>,
                  document.querySelector(".dashboard-shell") ?? document.body,
                )}
              </div>
            </div>

            <label className="exerciseFieldLabel">یادداشت (اختیاری)
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} maxLength={2000} spellCheck={false} placeholder="تمرین عضلات پا و شکم - حس و حال عالی" />
            </label>

            <div className="exerciseFormActions">
              {editingId !== null && <button className="exerciseCancelEdit" type="button" onClick={resetForm}>لغو ویرایش</button>}
              <button className="exerciseSubmit exerciseSubmitReference" type="submit" disabled={saving}>{saving ? "در حال ذخیره…" : editingId ? "ذخیره تغییرات" : "ذخیره فعالیت ورزشی"}<ExerciseIcon name="check" /></button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
