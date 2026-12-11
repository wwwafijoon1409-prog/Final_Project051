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
      <span className="glassLogin__orb glassLogin__orbTopLeft" aria-hidden="true" />
      <span className="glassLogin__orb glassLogin__orbTopRight" aria-hidden="true" />
      <span className="glassLogin__orb glassLogin__orbRight" aria-hidden="true" />
      <span className="glassLogin__orb glassLogin__orbBottomLeft" aria-hidden="true" />

      <section className="glassLogin__card" aria-labelledby="login-title">
        <Image
          className="glassLogin__logo"
          src="/smart-diet-logo.png"
          alt="Smart Diet"
          width={665}
          height={589}
          priority
        />
        <h1 id="login-title" className="glassLogin__title">ورود</h1>

        <form className="glassLogin__form" onSubmit={handleSubmit}>
          <label className="glassLogin__field">
            <span className="glassLogin__visuallyHidden">ایمیل</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="ایمیل"
              autoComplete="email"
              required
            />
          </label>
          <label className="glassLogin__field">
            <span className="glassLogin__visuallyHidden">رمز عبور</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="رمز عبور"
              autoComplete="current-password"
              required
            />
          </label>

          {error && <p className="glassLogin__message" role="alert">{error}</p>}
          {resetNotice && <p className="glassLogin__message">برای بازیابی رمز عبور، با پشتیبانی Smart Diet تماس بگیرید.</p>}

          <button className="glassLogin__submit" type="submit" disabled={loading}>
            {loading ? "در حال ورود..." : "ورود به حساب"}
          </button>
        </form>

        <p className="glassLogin__forgot">
          رمز عبورت را فراموش کرده‌ای؟{" "}
          <button type="button" onClick={() => setResetNotice((shown) => !shown)}>اینجا کلیک کن</button>
        </p>
      </section>
    </main>
  );
}
