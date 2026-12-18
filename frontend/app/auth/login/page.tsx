"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

type AuthResponse = {
  message?: string;
  token?: string;
  user?: { id: number; name: string; email: string };
  errors?: Record<string, string[]>;
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resetNotice, setResetNotice] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`/auth-api/${isRegistering ? "register" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(isRegistering
          ? { name, email, password, password_confirmation: passwordConfirmation }
          : { email, password }),
      });
      const result = (await response.json()) as AuthResponse;
      if (!response.ok || !result.token || !result.user) {
        const validationMessage = result.errors ? Object.values(result.errors).flat()[0] : undefined;
        throw new Error(validationMessage || result.message || (isRegistering ? "ثبت‌نام انجام نشد." : "ایمیل یا رمز عبور نادرست است."));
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

      <div className={`glassLogin__showcase${isRegistering ? " is-registering" : ""}`}>
        <section className={`glassLogin__card${isRegistering ? " is-registering" : ""}`} aria-labelledby="login-title">
          <Image
            className="glassLogin__logo"
            src="/smart-diet-logo.png"
            alt="Smart Diet"
            width={665}
            height={589}
            priority
          />
          <h1 id="login-title" className="glassLogin__title">{isRegistering ? "ساخت حساب کاربری" : "ورود به حساب"}</h1>

          <form className="glassLogin__form" onSubmit={handleSubmit}>
            {isRegistering && (
              <label className="glassLogin__field">
                <span className="glassLogin__fieldLabel">نام و نام خانوادگی</span>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="نام خود را وارد کنید"
                  autoComplete="name"
                  required
                />
              </label>
            )}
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
                  autoComplete={isRegistering ? "new-password" : "current-password"}
                  minLength={isRegistering ? 8 : undefined}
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
            {isRegistering && (
              <label className="glassLogin__field">
                <span className="glassLogin__fieldLabel">تکرار رمز عبور</span>
                <input
                  type="password"
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  placeholder="رمز عبور را دوباره وارد کنید"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </label>
            )}

            {error && <p className="glassLogin__message" role="alert">{error}</p>}
            {!isRegistering && resetNotice && <p className="glassLogin__message">برای بازیابی رمز عبور، با پشتیبانی Smart Diet تماس بگیرید.</p>}

            {!isRegistering && (
              <p className="glassLogin__forgot">
                رمز عبورت را فراموش کرده‌ای؟{" "}
                <button type="button" onClick={() => setResetNotice((shown) => !shown)}>اینجا کلیک کن</button>
              </p>
            )}
            <button className="glassLogin__submit" type="submit" disabled={loading}>
              {loading ? (isRegistering ? "در حال ثبت‌نام..." : "در حال ورود...") : (isRegistering ? "ثبت‌نام" : "ورود")}
            </button>
            <button
              className="glassLogin__secondary"
              type="button"
              onClick={() => {
                setIsRegistering((registering) => !registering);
                setError("");
                setResetNotice(false);
              }}
            >
              {isRegistering ? "بازگشت به ورود" : "ایجاد حساب کاربری"}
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
