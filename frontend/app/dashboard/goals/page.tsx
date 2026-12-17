"use client";

import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

interface ProfileSummary {
  height: number | null;
  weight: number | null;
  activity: string | null;
}

interface DailyGoals {
  target_calories: number;
  target_protein: number;
  target_carbohydrates: number;
  target_fat: number;
  start_date?: string;
  end_date?: string | null;
}

const API_URL = "/auth-api";
const defaultGoals: DailyGoals = {
  target_calories: 2000,
  target_protein: 100,
  target_carbohydrates: 250,
  target_fat: 65,
};
const numberFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 });
const goalInputFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });
type GoalNumericField = "target_calories" | "target_protein" | "target_carbohydrates" | "target_fat";
const goalModeLabels: Record<string, string> = { maintain: "تثبیت وزن", gain: "افزایش حجم", loss: "کاهش وزن" };
const activityLabels: Record<string, string> = { sedentary: "کم‌تحرک", light: "سبک", moderate: "متوسط", active: "زیاد", very_active: "خیلی زیاد" };

function getDonutLabelPoint(offset: number, size: number) {
  const angle = (offset + size / 2) * 3.6 - 90;
  const radians = (angle * Math.PI) / 180;
  return { x: 60 + 43 * Math.cos(radians), y: 60 + 43 * Math.sin(radians) };
}

type ApiResponse = { success?: boolean; message?: string; data?: unknown };

async function readApiResponse(response: Response): Promise<ApiResponse> {
  const body = await response.text();
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(`پاسخ سرور JSON نیست (کد ${response.status}). اتصال بک‌اند یا آدرس API را بررسی کنید.`);
  }
  try {
    return JSON.parse(body) as ApiResponse;
  } catch {
    throw new Error(`پاسخ سرور JSON معتبر نیست (کد ${response.status}).`);
  }
}

function getLocalDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
}

function TargetIllustration() {
  return <Image className="goals-heroIllustration" src="/goals-target-reference.png" width={238} height={215} alt="" aria-hidden="true" priority />;
}

function GoalModeIcon({ mode }: { mode: string }) {
  if (mode === "maintain") return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6h14M5 6l-3 6h6L5 6Zm10 0-3 6h6l-3-6ZM10 6v9m-4 2h8" /></svg>;
  if (mode === "gain") return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 15 5-5 3 3 6-7m-5 0h5v5" /></svg>;
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 5 5 5 3-3 6 7m-5 0h5v-5" /></svg>;
}

function GoalIcon({ kind }: { kind: string }) {
  if (kind === "calories") return <Image src="/goals-calorie-reference.png" alt="" aria-hidden="true" width={42} height={42} className="goal-calorieReferenceIcon" />;
  if (kind === "protein") return <Image src="/goals-protein-reference.png" alt="" aria-hidden="true" width={42} height={42} className="goal-proteinReferenceIcon" />;
  if (kind === "carbs") return <Image src="/goals-carbs-reference.png" alt="" aria-hidden="true" width={42} height={42} className="goal-carbsReferenceIcon" />;
  return <Image src="/goals-fat-reference.png" alt="" aria-hidden="true" width={42} height={42} className="goal-fatReferenceIcon" />;
}

export default function GoalsPage() {
  const router = useRouter();
  const [goals, setGoals] = useState<DailyGoals>(defaultGoals);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedGoalMode, setSelectedGoalMode] = useState("maintain");
  const [inputDrafts, setInputDrafts] = useState<Partial<Record<GoalNumericField, string>>>({});
  const [profileSummary, setProfileSummary] = useState<ProfileSummary>({ height: null, weight: null, activity: null });

  async function fetchGoals() {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }
    try {
      const response = await fetch(`${API_URL}/daily-goals`, {
        method: "GET",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || "دریافت اهداف ناموفق بود.");
      let goalData = result.data;
      if (Array.isArray(goalData)) goalData = goalData.length > 0 ? goalData[0] : null;
      if (goalData && typeof goalData === "object" && "data" in goalData && Array.isArray(goalData.data)) goalData = goalData.data[0] || null;
      if (goalData && typeof goalData === "object") {
        const savedGoal = goalData as Partial<DailyGoals>;
        setGoals({
          target_calories: Number(savedGoal.target_calories ?? 2000),
          target_protein: Number(savedGoal.target_protein ?? 100),
          target_carbohydrates: Number(savedGoal.target_carbohydrates ?? 250),
          target_fat: Number(savedGoal.target_fat ?? 65),
          start_date: savedGoal.start_date,
          end_date: savedGoal.end_date,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت اهداف تغذیه‌ای");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Load remote data after mount; state is updated when the request resolves.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchGoals();
    // fetchGoals only runs on first render to load the current user's saved targets.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("smart_diet_token");
    if (!token) return;
    let cancelled = false;
    const headers = { Accept: "application/json", Authorization: `Bearer ${token}` };
    void Promise.all([
      fetch(`${API_URL}/profile`, { headers }).then(readApiResponse).catch(() => null),
      fetch(`${API_URL}/body-measurements`, { headers }).then(readApiResponse).catch(() => null),
    ]).then(([profileResponse, measurementsResponse]) => {
      if (cancelled) return;
      const profileData = profileResponse?.data as { height_cm?: number | string | null; activity_level?: string | null; profile?: { height_cm?: number | string | null; activity_level?: string | null } } | null | undefined;
      const profile = profileData?.profile ?? profileData;
      let measurements: unknown = measurementsResponse?.data;
      if (measurements && typeof measurements === "object" && "data" in measurements) measurements = measurements.data;
      const latest = Array.isArray(measurements) ? measurements[0] as { weight_kg?: number | string | null } | undefined : undefined;
      const height = Number(profile?.height_cm);
      const weight = Number(latest?.weight_kg);
      setProfileSummary({
        height: Number.isFinite(height) && height > 0 ? height : null,
        weight: Number.isFinite(weight) && weight > 0 ? weight : null,
        activity: profile?.activity_level || null,
      });
    });
    return () => { cancelled = true; };
  }, []);

  function handleChange(field: GoalNumericField, value: number) {
    setGoals((previous) => ({ ...previous, [field]: value }));
    setInputDrafts((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
    setSuccess("");
  }

  function handleGoalInput(field: GoalNumericField, rawValue: string) {
    setInputDrafts((previous) => ({ ...previous, [field]: rawValue }));
    const normalized = rawValue
      .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/[٬,]/g, "")
      .replace(/٫/g, ".");
    if (!/^\d*(\.\d*)?$/.test(normalized)) return;
    if (normalized === "") setGoals((previous) => ({ ...previous, [field]: 0 }));
    else if (/^\d+(\.\d+)?$/.test(normalized)) setGoals((previous) => ({ ...previous, [field]: Number(normalized) }));
    setSuccess("");
  }

  function finishGoalInput(field: GoalNumericField) {
    const draft = inputDrafts[field];
    if (draft !== undefined) {
      const normalized = draft
        .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
        .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
        .replace(/[٬,]/g, "")
        .replace(/٫/g, ".");
      if (normalized === "") setGoals((previous) => ({ ...previous, [field]: 0 }));
      else if (/^\d+(\.\d+)?$/.test(normalized)) setGoals((previous) => ({ ...previous, [field]: Number(normalized) }));
    }
    setInputDrafts((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      setSaving(false);
      return;
    }
    if (goals.target_calories <= 0 || goals.target_protein < 0 || goals.target_carbohydrates < 0 || goals.target_fat < 0) {
      setError("لطفاً مقادیر معتبر وارد کنید.");
      setSaving(false);
      return;
    }
    try {
      const response = await fetch(`${API_URL}/daily-goals`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          target_calories: goals.target_calories,
          target_protein: goals.target_protein,
          target_carbohydrates: goals.target_carbohydrates,
          target_fat: goals.target_fat,
          start_date: goals.start_date || getLocalDate(),
        }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.message || "ذخیره اهداف ناموفق بود.");
      setSuccess("اهداف تغذیه‌ای با موفقیت ذخیره شدند. 🎉");
      if (result.data) {
        const savedData = (Array.isArray(result.data) ? result.data[0] : result.data) as Partial<DailyGoals> | null | undefined;
        if (savedData?.start_date) setGoals((previous) => ({ ...previous, start_date: savedData.start_date }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ذخیره اهداف");
    } finally {
      setSaving(false);
    }
  }

  const macroEnergy = useMemo(() => ({
    protein: goals.target_protein * 4,
    carbohydrates: goals.target_carbohydrates * 4,
    fat: goals.target_fat * 9,
  }), [goals.target_protein, goals.target_carbohydrates, goals.target_fat]);
  const macroEnergyTotal = macroEnergy.protein + macroEnergy.carbohydrates + macroEnergy.fat || 1;
  const proteinPct = (macroEnergy.protein / macroEnergyTotal) * 100;
  const carbsPct = (macroEnergy.carbohydrates / macroEnergyTotal) * 100;
  const fatPct = (macroEnergy.fat / macroEnergyTotal) * 100;
  const fatLabelPoint = getDonutLabelPoint(0, fatPct);
  const proteinLabelPoint = getDonutLabelPoint(fatPct, proteinPct);
  const carbsLabelPoint = getDonutLabelPoint(fatPct + proteinPct, carbsPct);
  const macroDonut = { background: `conic-gradient(#f1b93f 0 ${fatPct}%, #a3d942 ${fatPct}% ${fatPct + proteinPct}%, #55b9c8 ${fatPct + proteinPct}% 100%)` };
  const goalFields = [
    { key: "target_calories" as const, title: "کالری روزانه", unit: "کیلوکالری", kind: "calories", description: "میزان انرژی مورد نیاز روزانه", min: 1200, max: 3500, step: 50, tone: "calorie" },
    { key: "target_protein" as const, title: "پروتئین", unit: "گرم", kind: "protein", description: "هدف مصرف پروتئین روزانه", min: 0, max: 250, step: 5, tone: "protein" },
    { key: "target_carbohydrates" as const, title: "کربوهیدرات", unit: "گرم", kind: "carbs", description: "هدف مصرف کربوهیدرات روزانه", min: 0, max: 500, step: 10, tone: "carbs" },
    { key: "target_fat" as const, title: "چربی", unit: "گرم", kind: "fat", description: "هدف مصرف چربی روزانه", min: 0, max: 180, step: 5, tone: "fat" },
  ];

  return (
    <main className="nutritionGoals" dir="rtl">
      <section className="goals-hero" aria-labelledby="goals-title">
        <TargetIllustration />
        <div className="goals-heroCopy">
          <h1 id="goals-title">تنظیم اهداف روزانه</h1>
          <p>با تعیین دقیق اهداف تغذیه‌ای، میزان مصرف روزانهٔ خود را با مقادیر هدف مقایسه کنید و روند تغذیهٔ خود را هوشمندانه مدیریت کنید.</p>
          <div className="goals-heroTags">
            <button type="button" className="goals-calculateButton" onClick={() => document.getElementById("target_calories")?.focus()}><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3.5" y="4.5" width="13" height="13" rx="1.8"/><path d="M7 2.8v3.5M13 2.8v3.5M3.5 8.5h13M7 11.5h.01M10 11.5h.01M13 11.5h.01M7 14.5h.01M10 14.5h.01"/></svg>محاسبه بر اساس وزن و فعالیت</button>
            <span className="goals-selectedMode" role="status" aria-label={`هدف انتخاب‌شده: ${goalModeLabels[selectedGoalMode]}`}><GoalModeIcon mode={selectedGoalMode} />هدف: {goalModeLabels[selectedGoalMode]}</span>
            <span className="goals-methodDivider" aria-hidden="true" />
            <div className="goals-modeGroup" role="group" aria-label="انتخاب هدف وزنی">
              {Object.entries(goalModeLabels).map(([mode, label]) => <button type="button" key={mode} className={selectedGoalMode === mode ? "is-selected" : ""} aria-pressed={selectedGoalMode === mode} onClick={() => setSelectedGoalMode(mode)}><GoalModeIcon mode={mode} />{label}</button>)}
            </div>
          </div>
        </div>
        <button type="button" className="goals-backButton" onClick={() => router.push("/dashboard")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7"/></svg><span>بازگشت به داشبورد</span></button>
      </section>

      {error && <div className="goals-notice is-error" role="alert">{error}</div>}
      {success && <div className="goals-notice is-success" role="status">{success}</div>}

      {loading ? <div className="goals-loading" role="status">در حال دریافت اهداف تغذیه‌ای…</div> : (
        <form className="goals-layout" onSubmit={handleSave}>
          <section className="goals-editor" aria-label="مقادیر اهداف تغذیه‌ای">
            <div className="goals-fieldGrid">
              {goalFields.map((field) => {
                const value = goals[field.key];
                const progress = Math.max(0, Math.min(100, ((value - field.min) / (field.max - field.min)) * 100));
                return (
                  <article className={`goal-fieldCard tone-${field.tone}`} key={field.key}>
                    <header className="goal-fieldHeading">
                      <span className="goal-fieldIcon" aria-hidden="true"><GoalIcon kind={field.kind} /></span>
                      <div><h2>{field.title}</h2><p>{field.description}</p></div>
                    </header>
                    <div className="goal-inputRow">
                      <label className={`goal-numberInput${field.kind === "calories" ? " is-calorie" : ""}`}>
                        <input id={field.kind === "calories" ? "target_calories" : undefined} type="text" inputMode="decimal" autoComplete="off" value={inputDrafts[field.key] ?? goalInputFormat.format(value)} onChange={(event) => handleGoalInput(field.key, event.target.value)} onBlur={() => finishGoalInput(field.key)} aria-label={`${field.title} هدف روزانه`} required />
                        <span>{field.unit}</span>
                      </label>
                      {field.kind === "calories" ? (
                        <div className="goal-stepper" aria-label="تغییر کالری به میزان ۵۰">
                          <button type="button" aria-label="افزایش ۵۰ کالری" onClick={() => handleChange(field.key, value + 50)}>＋</button>
                          <button type="button" aria-label="کاهش ۵۰ کالری" onClick={() => handleChange(field.key, Math.max(1200, value - 50))}>−</button>
                        </div>
                      ) : (
                        <div className="goal-stepper" aria-label={`تغییر ${field.title}`}>
                          <button type="button" aria-label={`افزایش ${field.step} ${field.unit}`} onClick={() => handleChange(field.key, value + field.step)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 12 4-4 4 4" /></svg></button>
                          <button type="button" aria-label={`کاهش ${field.step} ${field.unit}`} onClick={() => handleChange(field.key, Math.max(0, value - field.step))}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 8 4 4 4-4" /></svg></button>
                        </div>
                      )}
                    </div>
                    <div className={`goal-rangeCaption${field.kind === "calories" ? " is-calorieRecommendation" : ""}`}>
                      {field.kind === "calories" ? <span>توصیه شده بر اساس مشخصات شما: ۱٬۹۵۰ – ۲٬۱۰۰ kcal</span> : <span className="goal-equivalent">معادل {Math.round((value * (field.kind === "fat" ? 9 : 4) / goals.target_calories) * 100)}٪ از کل کالری روزانه ({numberFormat.format(Math.round(value * (field.kind === "fat" ? 9 : 4)))} کیلوکالری)</span>}
                    </div>
                    <input className="goal-range" type="range" min={field.min} max={field.max} step={field.step} value={Math.min(field.max, Math.max(field.min, value))} style={{ "--goal-progress": `${progress}%` } as CSSProperties} onChange={(event) => handleChange(field.key, Number(event.target.value))} aria-label={`تنظیم ${field.title}`} />
                    {field.kind === "calories" && <div className="goal-rangeEnds"><span>{numberFormat.format(field.min)}</span><span>{numberFormat.format(field.max)}</span></div>}
                  </article>
                );
              })}
            </div>
            <div className="goals-saveBar">
              <button className="goals-saveButton" type="submit" disabled={saving}>
                {saving ? "در حال ذخیره اهداف…" : "ذخیره اهداف تغذیه‌ای"}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
              </button>
            </div>
          </section>

          <aside className="goals-aside">
            <section className="goals-sideCard goals-macroCard">
              <h2>توزیع درشت‌مغذی‌ها (ماکروها)</h2>
              <div className="goals-macroChartArea">
                <div className="goals-macroNotes">
                  <div className="macro-carbs"><strong><i aria-hidden="true"/>کربوهیدرات</strong><span>{numberFormat.format(goals.target_carbohydrates)} گرم · {numberFormat.format(Math.round(carbsPct))}٪</span></div>
                  <div className="macro-fat"><strong><i aria-hidden="true"/>چربی</strong><span>{numberFormat.format(goals.target_fat)} گرم · {numberFormat.format(Math.round(fatPct))}٪</span></div>
                  <div className="macro-protein"><strong><i aria-hidden="true"/>پروتئین</strong><span>{numberFormat.format(goals.target_protein)} گرم · {numberFormat.format(Math.round(proteinPct))}٪</span></div>
                </div>
                <div className="goals-donut" style={macroDonut} role="img" aria-label={`توزیع اهداف: کربوهیدرات ${numberFormat.format(Math.round(carbsPct))} درصد، چربی ${numberFormat.format(Math.round(fatPct))} درصد، پروتئین ${numberFormat.format(Math.round(proteinPct))} درصد`}>
                  <div><strong>{numberFormat.format(goals.target_calories)}</strong><small>kcal روزانه</small></div>
                  <svg className="goals-donutLabels" viewBox="0 0 120 120" aria-hidden="true">
                    <text x={carbsLabelPoint.x} y={carbsLabelPoint.y}>{numberFormat.format(Math.round(carbsPct))}٪</text>
                    <text x={fatLabelPoint.x} y={fatLabelPoint.y}>{numberFormat.format(Math.round(fatPct))}٪</text>
                    <text x={proteinLabelPoint.x} y={proteinLabelPoint.y}>{numberFormat.format(Math.round(proteinPct))}٪</text>
                  </svg>
                </div>
                <div className="goals-macroPercentages"><span>{Math.round(carbsPct)}٪</span><span>{Math.round((macroEnergy.fat / macroEnergyTotal) * 100)}٪</span><span>{Math.round(proteinPct)}٪</span></div>
              </div>
              <div className="goals-totalLine"><span>مجموع هدف روزانه:</span><strong>{numberFormat.format(goals.target_calories)} kcal</strong></div>
            </section>

            <section className="goals-sideCard goals-adviceCard">
              <h2>مشخصات و توصیه‌های هوشمند</h2>
              <div className="goals-statPills"><span>قد: <b>{profileSummary.height === null ? "ثبت نشده" : `${numberFormat.format(profileSummary.height)} سانتی‌متر`}</b></span><span>وزن: <b>{profileSummary.weight === null ? "ثبت نشده" : `${new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 }).format(profileSummary.weight)} کیلوگرم`}</b></span><span>فعالیت: <b>{profileSummary.activity ? activityLabels[profileSummary.activity] || profileSummary.activity : "ثبت نشده"}</b></span></div>
              <ul>
                <li><span className="goals-checkIcon" aria-hidden="true"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7"/><path d="m5.7 9 2.1 2.1 4.6-4.6"/></svg></span>دریافت {numberFormat.format(goals.target_protein)} گرم پروتئین برای حفظ عضلات عالی است</li>
                <li><span className="goals-checkIcon" aria-hidden="true"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7"/><path d="m5.7 9 2.1 2.1 4.6-4.6"/></svg></span>مصرف کربوهیدرات پیچیده (غلات کامل) توصیه می‌شود</li>
                <li><span className="goals-checkIcon" aria-hidden="true"><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7"/><path d="m5.7 9 2.1 2.1 4.6-4.6"/></svg></span>چربی‌های سالم (آجیل، زیتون) را در اولویت قرار دهید</li>
              </ul>
            </section>
          </aside>
        </form>
      )}
      <p className="goals-footnote">اهداف تغذیه‌ای پیشنهادی را متناسب با شرایط فردی و نیازهای بدن خود تنظیم کنید.</p>
    </main>
  );
}
