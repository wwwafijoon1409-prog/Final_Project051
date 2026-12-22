"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const API_URL = "/auth-api";

type ExerciseLog = {
  id: number;
  activity_name: string;
  duration_minutes: number;
  calories_burned: number | null;
  performed_at: string;
  notes: string | null;
};

const numberFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
const dateTimeFormat = new Intl.DateTimeFormat("fa-IR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function getLocalDateTimeInput() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

function getLocalDateKey(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function getTodayKey() {
  return getLocalDateKey(new Date());
}

export default function ExercisePage() {
  const router = useRouter();
  const [logs, setLogs] = useState<ExerciseLog[]>([]);
  const [activityName, setActivityName] = useState("");
  const [duration, setDuration] = useState("");
  const [calories, setCalories] = useState("");
  const [performedAt, setPerformedAt] = useState("");
  const [todayKey, setTodayKey] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchLogs = useCallback(async (token: string) => {
    const response = await fetch(`${API_URL}/exercise-logs`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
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
    // Initialize the local form date and load this user's saved exercise logs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPerformedAt(getLocalDateTimeInput());
    setTodayKey(getTodayKey());
    void fetchLogs(token)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "دریافت سوابق ورزش انجام نشد."))
      .finally(() => setLoading(false));
  }, [fetchLogs, router]);

  const todaySummary = useMemo(() => {
    const today = todayKey;
    const todayLogs = logs.filter((log) => {
      const parsed = new Date(log.performed_at);
      return Number.isNaN(parsed.getTime()) ? false : getLocalDateKey(parsed) === today;
    });
    return {
      sessions: todayLogs.length,
      minutes: todayLogs.reduce((sum, log) => sum + Number(log.duration_minutes || 0), 0),
      calories: todayLogs.reduce((sum, log) => sum + Number(log.calories_burned || 0), 0),
    };
  }, [logs, todayKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/exercise-logs`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          activity_name: activityName.trim(),
          duration_minutes: Number(duration),
          calories_burned: calories === "" ? null : Number(calories),
          performed_at: performedAt,
          notes: notes.trim() || null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        const validationMessage = result.errors ? Object.values(result.errors).flat()[0] : null;
        throw new Error(validationMessage || result.message || "ثبت فعالیت ورزشی انجام نشد.");
      }
      setLogs((previous) => [result.data as ExerciseLog, ...previous]);
      setActivityName("");
      setDuration("");
      setCalories("");
      setNotes("");
      setPerformedAt(getLocalDateTimeInput());
      setSuccess("فعالیت ورزشی با موفقیت ثبت شد.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "ثبت فعالیت ورزشی انجام نشد.");
    } finally {
      setSaving(false);
    }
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
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "حذف فعالیت ورزشی انجام نشد.");
      setLogs((previous) => previous.filter((log) => log.id !== id));
      setSuccess("فعالیت ورزشی حذف شد.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "حذف فعالیت ورزشی انجام نشد.");
    }
  }

  return (
    <main className="exercisePage" dir="rtl">
      <header className="exerciseHero">
        <div className="exerciseHeroIcon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12" /></svg></div>
        <div>
          <h1>فعالیت ورزشی</h1>
          <p>تمرین‌های روزانه‌ات را ثبت کن و روند فعالیت بدنی‌ات را دنبال کن.</p>
        </div>
      </header>

      <section className="exerciseStats" aria-label="خلاصه فعالیت امروز">
        <article><span>جلسه‌های امروز</span><strong>{numberFormat.format(todaySummary.sessions)}</strong><small>جلسه</small></article>
        <article><span>مدت تمرین امروز</span><strong>{numberFormat.format(todaySummary.minutes)}</strong><small>دقیقه</small></article>
        <article><span>کالری سوزانده‌شده</span><strong>{numberFormat.format(todaySummary.calories)}</strong><small>کیلوکالری</small></article>
      </section>

      {(error || success) && <p className={`exerciseNotice${error ? " is-error" : " is-success"}`} role={error ? "alert" : "status"}>{error || success}</p>}

      <div className="exerciseColumns">
        <section className="exerciseCard exerciseFormCard">
          <h2>ثبت تمرین جدید</h2>
          <p className="exerciseCardHint">فعالیت امروزت را وارد کن تا در سوابق ذخیره شود.</p>
          <form onSubmit={handleSubmit}>
            <label>نوع فعالیت
              <input value={activityName} onChange={(event) => setActivityName(event.target.value)} placeholder="مثلاً پیاده‌روی یا تمرین قدرتی" maxLength={120} required />
            </label>
            <div className="exerciseFormPair">
              <label>مدت تمرین (دقیقه)
                <input type="number" inputMode="numeric" min="1" max="1440" value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="۴۵" required />
              </label>
              <label>کالری مصرف‌شده
                <input type="number" inputMode="numeric" min="0" max="5000" value={calories} onChange={(event) => setCalories(event.target.value)} placeholder="اختیاری" />
              </label>
            </div>
            <label>تاریخ و ساعت
              <input type="datetime-local" value={performedAt} onChange={(event) => setPerformedAt(event.target.value)} required />
            </label>
            <label>یادداشت <span className="exerciseOptional">(اختیاری)</span>
              <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} maxLength={2000} placeholder="حس و حال یا جزئیات تمرین…" />
            </label>
            <button className="exerciseSubmit" type="submit" disabled={saving}>{saving ? "در حال ذخیره…" : "ذخیره فعالیت"}</button>
          </form>
        </section>

        <section className="exerciseCard exerciseHistoryCard">
          <div className="exerciseHistoryHeading"><div><h2>سوابق تمرین</h2><p className="exerciseCardHint">آخرین فعالیت‌های ثبت‌شده</p></div><span>{numberFormat.format(logs.length)} مورد</span></div>
          {loading ? <p className="exerciseEmpty">در حال دریافت سوابق…</p> : logs.length === 0 ? (
            <div className="exerciseEmpty"><span aria-hidden="true">＋</span><p>هنوز تمرینی ثبت نکرده‌ای.</p><small>بعد از ثبت اولین فعالیت، سوابق اینجا نمایش داده می‌شود.</small></div>
          ) : (
            <ul className="exerciseLogList">
              {logs.map((log) => (
                <li key={log.id} className="exerciseLogItem">
                  <span className="exerciseLogMark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12" /></svg></span>
                  <div className="exerciseLogInfo">
                    <strong>{log.activity_name}</strong>
                    <time dateTime={log.performed_at}>{dateTimeFormat.format(new Date(log.performed_at))}</time>
                    {log.notes && <p>{log.notes}</p>}
                  </div>
                  <div className="exerciseLogNumbers"><b>{numberFormat.format(log.duration_minutes)} دقیقه</b>{log.calories_burned !== null && <small>{numberFormat.format(log.calories_burned)} کیلوکالری</small>}</div>
                  <button type="button" className="exerciseDelete" onClick={() => void handleDelete(log.id)} aria-label={`حذف ${log.activity_name}`} title="حذف فعالیت">×</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
