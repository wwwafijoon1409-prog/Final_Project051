"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./login.module.css";

type AuthResponse = {
  message?: string;
  token?: string;
  user?: { id: number; name: string; email: string };
};

function FieldIcon({ kind }: { kind: "user" | "mail" | "lock" }) {
  if (kind === "user") return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2" /><path d="M5.5 19c.6-3.3 2.8-5 6.5-5s5.9 1.7 6.5 5" /></svg>;
  if (kind === "mail") return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="12" rx="1.5" /><path d="m5 7 7 6 7-6" /></svg>;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="10" width="12" height="10" rx="2" /><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3" /><path d="M12 14v2" /></svg>;
}

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (isSignUp && password !== passwordConfirmation) {
      setError("تکرار رمز عبور با رمز واردشده یکسان نیست.");
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSignUp ? "register" : "login";
      const payload = isSignUp
        ? { name, email, password, password_confirmation: passwordConfirmation }
        : { email, password };
      const response = await fetch(`/auth-api/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as AuthResponse;
      if (!response.ok || !result.token || !result.user) {
        throw new Error(result.message || (isSignUp ? "ثبت‌نام انجام نشد." : "ایمیل یا رمز عبور اشتباه است."));
      }

      localStorage.setItem("smart_diet_token", result.token);
      localStorage.setItem("smart_diet_user", JSON.stringify(result.user));
      if (remember) localStorage.setItem("smart_diet_remember", "true");
      else localStorage.removeItem("smart_diet_remember");
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  function switchMode() {
    setIsSignUp((current) => !current);
    setError("");
  }

  return (
    <main className={styles.page}>
      <div className={styles.composition}>
        <div className={styles.leftStack}>
          <section className={styles.loginPanel} aria-labelledby="auth-title">
            <header className={styles.panelHeader}>
              <Image className={styles.logo} src="/smart-diet-logo.png" alt="Smart Diet" width={665} height={589} priority />
              <span className={styles.headerNote}>{isSignUp ? "به جمع ما بپیوندید" : "سلامتی از همین‌جا شروع می‌شود"}</span>
            </header>

            <h1 id="auth-title" className={styles.title}>{isSignUp ? "ساخت حساب" : "ورود به حساب"}</h1>
            <p className={styles.subtitle}>{isSignUp ? "برای شروع مسیر سالم‌تر ثبت‌نام کنید." : "برای ادامه، اطلاعات حساب خود را وارد کنید."}</p>

            <form className={styles.form} onSubmit={handleSubmit}>
              {isSignUp && (
                <label className={styles.inputRow}>
                  <span className={styles.visuallyHidden}>نام</span>
                  <input value={name} onChange={(event) => setName(event.target.value)} placeholder="نام و نام خانوادگی" autoComplete="name" required />
                  <span className={styles.inputIcon}><FieldIcon kind="user" /></span>
                </label>
              )}
              <label className={styles.inputRow}>
                <span className={styles.visuallyHidden}>نشانی ایمیل</span>
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="نشانی ایمیل" autoComplete="email" required />
                <span className={styles.inputIcon}><FieldIcon kind="mail" /></span>
              </label>
              <label className={styles.inputRow}>
                <span className={styles.visuallyHidden}>رمز عبور</span>
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="رمز عبور" autoComplete={isSignUp ? "new-password" : "current-password"} minLength={isSignUp ? 8 : undefined} required />
                <span className={styles.inputIcon}><FieldIcon kind="lock" /></span>
              </label>
              {isSignUp && (
                <label className={styles.inputRow}>
                  <span className={styles.visuallyHidden}>تکرار رمز عبور</span>
                  <input type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} placeholder="تکرار رمز عبور" autoComplete="new-password" minLength={8} required />
                  <span className={styles.inputIcon}><FieldIcon kind="lock" /></span>
                </label>
              )}

              {error && <div className={styles.error} role="alert">{error}</div>}

              <div className={styles.formBottom}>
                <label className={styles.remember}>
                  <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                  <span>مرا به خاطر بسپار</span>
                </label>
                <button className={styles.submit} type="submit" disabled={loading} aria-label={isSignUp ? "ثبت‌نام" : "ورود"}>
                  {loading ? <span className={styles.spinner} /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 6l6 6-6 6" /></svg>}
                </button>
              </div>
            </form>

            <p className={styles.smallCopy}>با ورود به اسمارت دیت، یک قدم به سبک زندگی سالم‌تر نزدیک‌تر می‌شوید.</p>
            <div className={styles.modeLine}>
              <span>{isSignUp ? "از قبل حساب دارید؟" : "حساب کاربری ندارید؟"}</span>
              <button type="button" onClick={switchMode}>{isSignUp ? "وارد شوید" : "ثبت‌نام کنید"}</button>
            </div>
          </section>

          <section className={styles.featureCard}>
            <div>
              <h2>مسیر سلامتی</h2>
              <p>هر روز، یک انتخاب بهتر</p>
            </div>
            <Link href="/dashboard?preview=1" className={styles.featureLink}>پیش‌نمایش داشبورد <span aria-hidden="true">←</span></Link>
          </section>
        </div>

        <aside className={styles.dateCard} aria-label="الهام روزانه">
          <div className={styles.dateStrip}>
            <div>
              <span className={styles.month}>آذر</span>
              <span className={styles.year}>۱۴۰۵</span>
            </div>
            <p>دوشنبه، ۱۶ آذر<br />شروع یک مسیر تازه</p>
            <span className={styles.dateBrand}>Smart Diet</span>
          </div>
          <div className={styles.dateArt}>
            <p className={styles.dateTagline}>سبک زندگی سالم<br />با انتخاب‌های کوچک</p>
            <span className={styles.pinkOrb} aria-hidden="true" />
            <span className={styles.orbLine} aria-hidden="true" />
            <div className={styles.dateAction}>از امروز شروع کن <span aria-hidden="true">←</span></div>
          </div>
        </aside>
      </div>
    </main>
  );
}
