
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface UserProfile {
  gender: string;
  birth_date: string;
  height_cm: number | string;
  activity_level: string;
  goal_type: string;
}

const API_URL = "http://127.0.0.1:8000/api";

const initialProfile: UserProfile = {
  gender: "",
  birth_date: "",
  height_cm: "",
  activity_level: "",
  goal_type: "",
};

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile>(initialProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    setLoading(true);
    setError("");

    const token = localStorage.getItem("smart_diet_token");

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "دریافت اطلاعات پروفایل ناموفق بود."
        );
      }

      let data = result.data;

      if (data?.profile) {
        data = data.profile;
      }

      if (data?.user_profile) {
        data = data.user_profile;
      }

      if (data) {
        setProfile({
          gender: data.gender ?? "",
          birth_date: data.birth_date
            ? String(data.birth_date).slice(0, 10)
            : "",
          height_cm: data.height_cm ?? "",
          activity_level: data.activity_level ?? "",
          goal_type: data.goal_type ?? "",
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت اطلاعات پروفایل"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    field: keyof UserProfile,
    value: string
  ) {
    setProfile((previous) => ({
      ...previous,
      [field]: value,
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
      !profile.gender ||
      !profile.birth_date ||
      !profile.height_cm ||
      !profile.activity_level ||
      !profile.goal_type
    ) {
      setError("لطفاً تمام فیلدهای ضروری را تکمیل کنید.");
      setSaving(false);
      return;
    }

    if (
      Number(profile.height_cm) <= 0 ||
      Number(profile.height_cm) > 250
    ) {
      setError("قد واردشده معتبر نیست.");
      setSaving(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/profile`, {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          gender: profile.gender,
          birth_date: profile.birth_date,
          height_cm: Number(profile.height_cm),
          activity_level: profile.activity_level,
          goal_type: profile.goal_type,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        if (result.errors) {
          const validationErrors = Object.values(
            result.errors
          ).flat();

          throw new Error(
            validationErrors.join(" ")
          );
        }

        throw new Error(
          result.message || "ذخیره پروفایل ناموفق بود."
        );
      }

      setSuccess("اطلاعات پروفایل با موفقیت ذخیره شد. 🎉");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در ذخیره اطلاعات پروفایل"
      );
    } finally {
      setSaving(false);
    }
  }

  const activityOptions = [
    {
      value: "sedentary",
      label: "کم‌تحرک",
      description: "فعالیت روزانه کم و نشستن طولانی",
    },
    {
      value: "light",
      label: "فعالیت سبک",
      description: "فعالیت سبک یا ورزش ۱ تا ۳ روز در هفته",
    },
    {
      value: "moderate",
      label: "فعالیت متوسط",
      description: "ورزش یا فعالیت متوسط ۳ تا ۵ روز در هفته",
    },
    {
      value: "active",
      label: "فعال",
      description: "فعالیت بدنی زیاد یا ورزش منظم",
    },
    {
      value: "very_active",
      label: "بسیار فعال",
      description: "تمرین سنگین یا فعالیت بدنی روزانه",
    },
  ];

  const goalOptions = [
    {
      value: "lose_weight",
      label: "کاهش وزن",
      icon: "⚖️",
    },
    {
      value: "maintain_weight",
      label: "حفظ وزن",
      icon: "🎯",
    },
    {
      value: "gain_weight",
      label: "افزایش وزن",
      icon: "📈",
    },
  ];

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-4xl space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-primary">
              پروفایل سلامت
            </h1>

            <p className="mt-2 text-muted">
              اطلاعات بدنی و سبک زندگی خود را مدیریت کنید.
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

        {/* Intro */}
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-start gap-3">
            <span className="text-3xl">👤</span>

            <div>
              <h2 className="font-bold text-primary">
                اطلاعات شخصی و بدنی
              </h2>

              <p className="mt-2 text-sm leading-7 text-muted">
                اطلاعات خود را ثبت کنید تا سامانه بتواند
                در مراحل بعدی تحلیل‌های تغذیه‌ای و پیشنهادهای
                متناسب‌تری ارائه دهد.
              </p>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-muted">
            در حال دریافت اطلاعات پروفایل...
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="space-y-6"
          >
            {/* Basic Information */}
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="mb-5 text-xl font-bold text-primary">
                اطلاعات فردی
              </h2>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                {/* Gender */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-primary">
                    جنسیت
                  </label>

                  <select
                    value={profile.gender}
                    onChange={(e) =>
                      handleChange("gender", e.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-border bg-background p-3 text-primary outline-none focus:border-primary"
                  >
                    <option value="">انتخاب جنسیت</option>
                    <option value="male">مرد</option>
                    <option value="female">زن</option>
                  </select>
                </div>

                {/* Birth Date */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-primary">
                    تاریخ تولد
                  </label>

                  <input
                    type="date"
                    value={profile.birth_date}
                    onChange={(e) =>
                      handleChange("birth_date", e.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-border bg-background p-3 text-primary outline-none focus:border-primary"
                  />
                </div>

                {/* Height */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-primary">
                    قد
                  </label>

                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      max="250"
                      step="0.1"
                      value={profile.height_cm}
                      onChange={(e) =>
                        handleChange("height_cm", e.target.value)
                      }
                      required
                      placeholder="مثلاً 175"
                      className="w-full rounded-xl border border-border bg-background p-3 text-primary outline-none focus:border-primary"
                    />

                    <span className="whitespace-nowrap text-sm text-muted">
                      سانتی‌متر
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Activity Level */}
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="mb-2 text-xl font-bold text-primary">
                میزان فعالیت بدنی
              </h2>

              <p className="mb-5 text-sm text-muted">
                سطح فعالیت روزانه خود را انتخاب کنید.
              </p>

              <div className="space-y-3">
                {activityOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      profile.activity_level === option.value
                        ? "border-primary bg-background"
                        : "border-border hover:opacity-80"
                    }`}
                  >
                    <input
                      type="radio"
                      name="activity_level"
                      value={option.value}
                      checked={
                        profile.activity_level === option.value
                      }
                      onChange={(e) =>
                        handleChange(
                          "activity_level",
                          e.target.value
                        )
                      }
                      className="mt-1 accent-current"
                    />

                    <div>
                      <p className="font-medium text-primary">
                        {option.label}
                      </p>

                      <p className="mt-1 text-sm text-muted">
                        {option.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </section>

            {/* Goal */}
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="mb-5 text-xl font-bold text-primary">
                هدف تغذیه‌ای
              </h2>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {goalOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border p-5 text-center transition ${
                      profile.goal_type === option.value
                        ? "border-primary bg-background"
                        : "border-border hover:opacity-80"
                    }`}
                  >
                    <input
                      type="radio"
                      name="goal_type"
                      value={option.value}
                      checked={
                        profile.goal_type === option.value
                      }
                      onChange={(e) =>
                        handleChange(
                          "goal_type",
                          e.target.value
                        )
                      }
                      className="accent-current"
                    />

                    <span className="text-3xl">
                      {option.icon}
                    </span>

                    <span className="font-medium text-primary">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            {/* Error */}
            {error && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-700">
                {error}
              </div>
            )}

            {/* Success */}
            {success && (
              <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-700">
                {success}
              </div>
            )}

            {/* Save */}
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-primary px-6 py-4 font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "در حال ذخیره اطلاعات..."
                : "ذخیره پروفایل"}
            </button>
          </form>
        )}

        {/* Footer */}
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-sm leading-7 text-muted">
            اطلاعات ثبت‌شده برای شخصی‌سازی امکانات سامانه
            استفاده می‌شوند. اطلاعات سلامت و توصیه‌های غذایی
            باید با درنظرگرفتن شرایط فردی بررسی شوند.
          </p>
        </div>

      </div>
    </main>
  );
}
