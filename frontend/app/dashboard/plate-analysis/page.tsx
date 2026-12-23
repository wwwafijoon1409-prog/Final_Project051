"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

const API_URL = "/auth-api";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const numberFormat = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 1 });

type PlateAnalysis = {
  food_name: string;
  estimated_weight_grams: number;
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  confidence: "high" | "medium" | "low";
  description: string;
};

type AnalysisResponse = {
  success?: boolean;
  message?: string;
  data?: PlateAnalysis;
  errors?: Record<string, string[]>;
};

const confidenceLabels: Record<PlateAnalysis["confidence"], string> = {
  high: "زیاد",
  medium: "متوسط",
  low: "کم",
};

export default function PlateAnalysisPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [analysis, setAnalysis] = useState<PlateAnalysis | null>(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function chooseImage(file: File | undefined) {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("فقط تصویرهای JPG، PNG یا WebP قابل بارگذاری هستند.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("حجم تصویر باید کمتر از ۱۰ مگابایت باشد.");
      return;
    }
    setError("");
    setAnalysis(null);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    chooseImage(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    chooseImage(event.dataTransfer.files?.[0]);
  }

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!imageFile || isAnalyzing) return;

    const token = localStorage.getItem("smart_diet_token");
    if (!token) {
      router.replace("/auth/login");
      return;
    }

    setError("");
    setAnalysis(null);
    setIsAnalyzing(true);
    const body = new FormData();
    body.append("image", imageFile);

    try {
      const response = await fetch(`${API_URL}/food-image-analysis`, {
        method: "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        body,
      });
      const payload = (await response.json().catch(() => ({}))) as AnalysisResponse;
      if (response.status === 401) {
        localStorage.removeItem("smart_diet_token");
        localStorage.removeItem("smart_diet_user");
        router.replace("/auth/login");
        return;
      }
      if (!response.ok || !payload.success || !payload.data) {
        throw new Error(payload.message || "تحلیل تصویر انجام نشد. دوباره تلاش کن.");
      }
      setAnalysis(payload.data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "ارتباط با سرویس تحلیل برقرار نشد.");
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <main className="plateAnalysisPage" dir="rtl">
      <section className="plateAnalysisHero">
        <div className="plateAnalysisHeroIcon" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="11"/><path d="M6 7v9m4-9v9M4 12h8m-4 4v25M39 7c-3 2-5 6-5 11h7V7Zm-1 11v23"/></svg>
        </div>
        <div>
          <span className="plateAnalysisEyebrow">تحلیل هوشمند غذا</span>
          <h1>تحلیل بشقاب غذا</h1>
          <p>از غذایت عکس بگیر یا تصویری بارگذاری کن تا برآورد مواد مغذی همان وعده را ببینی.</p>
        </div>
      </section>

      {error && <p className="plateAnalysisNotice" role="alert">{error}</p>}

      <div className="plateAnalysisLayout">
        <section className="plateAnalysisCard" aria-labelledby="plate-upload-title">
          <div className="plateAnalysisCardHeading">
            <div>
              <h2 id="plate-upload-title">تصویر بشقاب را بارگذاری کن</h2>
              <p>برای تخمین بهتر، کل بشقاب و مواد غذایی را واضح ثبت کن.</p>
            </div>
            <span className="plateAnalysisBadge">JPG · PNG · WebP</span>
          </div>

          <form onSubmit={handleAnalyze}>
            <div
              className={`plateUploadZone${isDragging ? " is-dragging" : ""}${previewUrl ? " has-preview" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {previewUrl ? (
                <>
                  <Image src={previewUrl} alt="پیش‌نمایش تصویر بشقاب غذا" width={720} height={520} unoptimized className="plateUploadPreview" />
                  <div className="platePreviewActions">
                    <span>{imageFile?.name}</span>
                    <button type="button" onClick={() => fileInputRef.current?.click()}>تعویض تصویر</button>
                  </div>
                </>
              ) : (
                <div className="plateUploadPrompt">
                  <span className="plateUploadGlyph" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 16.5v2A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-2M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5"/><rect x="3" y="3" width="18" height="18" rx="4"/></svg>
                  </span>
                  <strong>تصویر را اینجا رها کن</strong>
                  <span>یا برای انتخاب از دستگاه کلیک کن</span>
                  <small>حداکثر حجم ۱۰ مگابایت</small>
                  <button type="button" onClick={() => fileInputRef.current?.click()}>انتخاب تصویر</button>
                </div>
              )}
            </div>
            <input ref={fileInputRef} className="plateFileInput" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} aria-label="انتخاب تصویر غذا" />
            <button className="plateAnalyzeButton" type="submit" disabled={!imageFile || isAnalyzing}>
              {isAnalyzing ? <><span className="plateSpinner" aria-hidden="true" />در حال تحلیل تصویر…</> : "تحلیل بشقاب"}
            </button>
          </form>
          <p className="plateAnalysisPrivacy">تصویر فقط برای تحلیل ارسال می‌شود و در سوابق وعده‌ها ذخیره نمی‌شود.</p>
        </section>

        <section className="plateAnalysisCard plateResultCard" aria-labelledby="plate-result-title" aria-live="polite">
          <div className="plateAnalysisCardHeading">
            <div>
              <h2 id="plate-result-title">نتیجهٔ تحلیل</h2>
              <p>برآوردها بر اساس تصویر و اندازهٔ قابل مشاهده هستند.</p>
            </div>
          </div>
          {!analysis ? (
            <div className="plateEmptyResult">
              <span aria-hidden="true">🍽️</span>
              <strong>{isAnalyzing ? "در حال بررسی تصویر غذا" : "نتیجه پس از تحلیل اینجا نمایش داده می‌شود"}</strong>
              <p>{isAnalyzing ? "لطفاً چند لحظه صبر کن." : "مقادیر تغذیه‌ای تخمینی هستند و جایگزین اندازه‌گیری دقیق نمی‌شوند."}</p>
            </div>
          ) : (
            <div className="plateResultContent">
              <div className="plateResultFoodName"><span>غذای شناسایی‌شده</span><strong>{analysis.food_name}</strong></div>
              <div className="plateNutritionGrid">
                <article><span>کالری</span><strong>{numberFormat.format(analysis.calories)}</strong><small>کیلوکالری</small></article>
                <article><span>وزن تخمینی</span><strong>{numberFormat.format(analysis.estimated_weight_grams)}</strong><small>گرم</small></article>
                <article><span>پروتئین</span><strong>{numberFormat.format(analysis.protein)}</strong><small>گرم</small></article>
                <article><span>کربوهیدرات</span><strong>{numberFormat.format(analysis.carbohydrates)}</strong><small>گرم</small></article>
                <article><span>چربی</span><strong>{numberFormat.format(analysis.fat)}</strong><small>گرم</small></article>
                <article><span>اطمینان تحلیل</span><strong>{confidenceLabels[analysis.confidence] ?? "نامشخص"}</strong><small>کیفیت شناسایی</small></article>
              </div>
              <p className="plateResultDescription">{analysis.description}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
