"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./login.module.css";

type AuthResponse = {
  message?: string;
  token?: string;
  user?: { id: number; name: string; email: string };
};

function FieldIcon({ kind }: { kind: "user" | "mail" | "lock" }) {
  if (kind === "user") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2" /><path d="M5.5 19c.6-3.3 2.8-5 6.5-5s5.9 1.7 6.5 5" /></svg>;
  }
  if (kind === "mail") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="12" rx="1.5" /><path d="m5 7 7 6 7-6" /></svg>;
  }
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
      <div className={styles.card}>
        <section className={styles.illustrationPanel} aria-label="Smart Diet wellness illustration">
          <Image
            src="/login-meditation-illustration.png"
            alt="زنی در حال مدیتیشن برای شروع سبک زندگی سالم"
            width={1408}
            height={1024}
            priority
            className={styles.illustration}
          />
        </section>

        <section className={styles.formPanel}>
          <div className={styles.formContent}>
            <header className={styles.heading}>
              <h1>Welcome!</h1>
              <p>{isSignUp ? "Sign up to continue" : "Sign in to continue"}</p>
            </header>

            <form className={styles.form} onSubmit={handleSubmit}>
              {isSignUp && (
                <label className={styles.fieldLabel}>
                  <span>Name</span>
                  <span className={styles.inputFrame}>
                    <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Type your name" autoComplete="name" required />
                    <span className={styles.fieldIcon}><FieldIcon kind="user" /></span>
                  </span>
                </label>
              )}

              <label className={styles.fieldLabel}>
                <span>E-mail</span>
                <span className={styles.inputFrame}>
                  <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Type your e-mail" autoComplete="email" required />
                  <span className={styles.fieldIcon}><FieldIcon kind="mail" /></span>
                </span>
              </label>

              <label className={styles.fieldLabel}>
                <span>Password</span>
                <span className={styles.inputFrame}>
                  <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignUp ? "Create a password" : "Type your password"} autoComplete={isSignUp ? "new-password" : "current-password"} minLength={isSignUp ? 8 : undefined} required />
                  <span className={styles.fieldIcon}><FieldIcon kind="lock" /></span>
                </span>
              </label>

              {isSignUp && (
                <label className={styles.fieldLabel}>
                  <span>Repeat Password</span>
                  <span className={styles.inputFrame}>
                    <input type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} placeholder="Repeat your password" autoComplete="new-password" minLength={8} required />
                    <span className={styles.fieldIcon}><FieldIcon kind="lock" /></span>
                  </span>
                </label>
              )}

              {error && <div className={styles.error} role="alert">{error}</div>}

              <div className={styles.formActions}>
                <label className={styles.remember}>
                  <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                  <span>Remember me</span>
                </label>
                <button className={styles.submit} type="submit" disabled={loading}>
                  {loading ? "PLEASE WAIT" : isSignUp ? "SIGN UP" : "LOG IN"}
                </button>
              </div>
            </form>

            <footer className={styles.footer}>
              <span>{isSignUp ? "Already have an account?" : "New to Smart Diet?"}</span>
              <button type="button" onClick={switchMode} className={styles.modeToggle}>
                {isSignUp ? "Login" : "Sign up"}
              </button>
              <span className={styles.brand}>Smart Diet</span>
            </footer>
          </div>
        </section>
      </div>
    </main>
  );
}
