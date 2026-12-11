"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type AuthResponse = {
  message?: string;
  token?: string;
  user?: { id: number; name: string; email: string };
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetNotice, setResetNotice] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/auth-api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as AuthResponse;
      if (!response.ok || !result.token || !result.user) {
        throw new Error(result.message || "ایمیل یا رمز عبور نادرست است.");
      }

      localStorage.setItem("smart_diet_token", result.token);
      localStorage.setItem("smart_diet_user", JSON.stringify(result.user));
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="glassLogin__page">
      <span className="glassLogin__shape glassLogin__shapeTopLeft" aria-hidden="true" />
      <span className="glassLogin__shape glassLogin__shapeTopRight" aria-hidden="true" />
      <span className="glassLogin__shape glassLogin__shapeBottomRight" aria-hidden="true" />
      <span className="glassLogin__shape glassLogin__shapeBottomLeft" aria-hidden="true" />

      <div className="glassLogin__showcase">
        <section className="glassLogin__card" aria-labelledby="login-title">
          <Image
            className="glassLogin__logo"
            src="/smart-diet-logo.png"
            alt="Smart Diet"
            width={665}
            height={589}
            priority
          />
          <h1 id="login-title" className="glassLogin__title">ورود به حساب</h1>

          <form className="glassLogin__form" onSubmit={handleSubmit}>
            <label className="glassLogin__field">
              <span className="glassLogin__fieldLabel">ایمیل</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="example@email.com"
                autoComplete="email"
                required
              />
            </label>
            <label className="glassLogin__field">
              <span className="glassLogin__fieldLabel">رمز عبور</span>
              <span className="glassLogin__passwordBox">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="رمز عبور خود را وارد کنید"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="glassLogin__eye"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></svg>
                </button>
              </span>
            </label>

            {error && <p className="glassLogin__message" role="alert">{error}</p>}
            {resetNotice && <p className="glassLogin__message">برای بازیابی رمز عبور، با پشتیبانی Smart Diet تماس بگیرید.</p>}

            <p className="glassLogin__forgot">
              رمز عبورت را فراموش کرده‌ای؟{" "}
              <button type="button" onClick={() => setResetNotice((shown) => !shown)}>اینجا کلیک کن</button>
            </p>
            <button className="glassLogin__submit" type="submit" disabled={loading}>
              {loading ? "در حال ورود..." : "ورود"}
            </button>
          </form>
        </section>

        <aside className="glassLogin__poster" aria-label="روتین صبحگاهی برای سلامتی">
          <Image
            src="/login-morning-routine.jpg"
            alt="روتین صبحگاهی برای سلامتی و شادابی"
            fill
            priority
            sizes="(max-width: 700px) 90vw, 38vw"
            className="glassLogin__posterImage"
          />
        </aside>
      </div>
    </main>
  );
}
