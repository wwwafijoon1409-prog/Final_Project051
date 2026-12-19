"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "/dashboard", label: "نمای کلی", icon: "home", exact: true },
  { href: "/dashboard/meals/new", label: "ثبت وعده", icon: "calendar" },
  { href: "/dashboard/meals/history", label: "تاریخچه وعده‌ها", icon: "activity" },
  { href: "/dashboard/goals", label: "اهداف تغذیه", icon: "dumbbell" },
  { href: "/dashboard/exercise", label: "ورزش", icon: "exercise" },
  { href: "/dashboard/weight", label: "وزن و اندازه‌گیری", icon: "messages" },
  { href: "/dashboard/reports", label: "گزارش‌ها", icon: "activity" },
  { href: "/dashboard/profile", label: "پروفایل من", icon: "hexagon" },
];

type SidebarIconName = (typeof links)[number]["icon"];

function SidebarIcon({ name }: { name: SidebarIconName }) {
  if (name !== "home") {
    const iconPath = name === "dumbbell" ? "/sidebar-icons/goals-target-icon-centered.png" : name === "exercise" ? "/sidebar-icons/dumbbell.png" : `/sidebar-icons/${name}.png`;
    return <Image src={iconPath} alt="" width={40} height={40} className="sidebar-reference-icon" />;
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d="m2.8 10.8 8.25-7a1.5 1.5 0 0 1 1.9 0l8.25 7" />
      <path d="M5 9.4v9.1a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.4M9.5 20.5v-5a2.5 2.5 0 0 1 5 0v5" />
    </svg>
  );
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [userName, setUserName] = useState("دوست من");

  useEffect(() => {
    const savedUser = localStorage.getItem("smart_diet_user");
    if (!savedUser) return;
    try {
      const user = JSON.parse(savedUser) as { name?: unknown };
      if (typeof user.name === "string" && user.name.trim()) {
        // Resolve the signed-in user's name after the browser mounts.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUserName(user.name.trim());
      }
    } catch {
      // Ignore malformed cached user data and keep the generic greeting.
    }
  }, []);

  function logout() {
    localStorage.removeItem("smart_diet_token");
    localStorage.removeItem("smart_diet_user");
    router.replace("/auth/login");
  }

  return (
    <div className="dashboard-shell" dir="rtl">
      <aside className="dashboard-sidebar">
        <Link href="/dashboard" className="dashboard-brand" aria-label="Smart Diet، داشبورد">
          <Image src="/smart-diet-logo.png" alt="Smart Diet" width={665} height={589} priority className="dashboard-brand-image" />
        </Link>

        <div className="sidebar-caption">فضای شخصی</div>
        <nav className="dashboard-nav" aria-label="ناوبری داشبورد">
          {links.filter((link) => link.label.includes(query.trim())).map((link) => {
            const active = link.exact
              ? pathname === link.href
              : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`dashboard-nav-link${active ? " is-active" : ""}${link.exact && active ? " is-home-active" : ""}`}
                aria-label={link.label}
                title={link.label}
                aria-current={active ? "page" : undefined}
              >
                <span className={`nav-icon nav-icon-${link.icon}`} aria-hidden="true"><SidebarIcon name={link.icon} /></span>
                <span>{link.label}</span>
                {active && <span className="nav-indicator" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-user">
          <button className="logout-icon" onClick={logout} aria-label="خروج از حساب" title="خروج از حساب">
            <Image src="/sidebar-icons/logout-reference.png" width={32} height={35} alt="" aria-hidden="true" />
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className={`dashboard-topbar${pathname === "/dashboard/weight" ? " weight-page-topbar" : ""}`}>
          <div className="topbar-heading">
            {pathname === "/dashboard/weight" ? (
              <>
                <span className="topbar-eyebrow weight-topbar-greeting">سلام {userName} <span aria-hidden="true">🌱</span></span>
                <span className="topbar-title">مدیریت وزن، ثبت، پایش و تحلیل تغییرات ترکیب بدن</span>
              </>
            ) : (
              <>
                <span className="topbar-eyebrow">Smart Diet · همراه سبک زندگی سالم</span>
                <span className="topbar-title">امروز را با یک انتخاب خوب شروع کن 🌱</span>
              </>
            )}
          </div>
          <div className="topbar-actions">
            <label className="topbar-search">
              <span className="topbar-search-water" aria-hidden="true">
                <svg viewBox="0 0 500 160" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="topbar-water-glass" x1="0" y1="0" x2="0" y2="1">
                      <stop className="water-stop-top" offset="0" />
                      <stop className="water-stop-mid" offset=".48" />
                      <stop className="water-stop-bottom" offset="1" />
                    </linearGradient>
                    <radialGradient id="topbar-water-drop" cx="32%" cy="25%" r="78%">
                      <stop className="water-drop-highlight" offset="0" />
                      <stop className="water-drop-color" offset=".65" />
                      <stop className="water-drop-shadow" offset="1" />
                    </radialGradient>
                  </defs>
                  <path className="water-splash-body water-splash-top" d="M36 54c35 0 43-42 72-42 26 0 38 37 61 34 27-3 35-44 63-40 27 4 33 39 59 38 26-1 31-36 58-32 23 3 33 40 57 36 25-4 35-25 61-12l-1 18H36Z" />
                  <path className="water-splash-body water-splash-bottom" d="M36 106c35 0 43 42 72 42 26 0 38-37 61-34 27 3 35 44 63 40 27-4 33-39 59-38 26 1 31 36 58 32 23-3 33-40 57-36 25 4 35 25 61 12l-1-16H36Z" />
                  <path className="water-splash-glint" d="M78 50c24-3 34-33 53-33 22 0 32 30 54 26s34-32 54-32 30 24 47 25m-212 3c22-2 28-25 47-27" />
                  <path className="water-splash-glint water-splash-glint-low" d="M112 110c21 2 26 29 46 29 21 0 29-28 49-28m59 1c17-1 25 27 43 27 20 0 25-28 43-30" />
                  <circle className="water-drop water-drop-one" cx="76" cy="18" r="7" />
                  <circle className="water-drop water-drop-two" cx="157" cy="33" r="3.5" />
                  <circle className="water-drop water-drop-three" cx="275" cy="14" r="8" />
                  <circle className="water-drop water-drop-four" cx="385" cy="37" r="5" />
                  <circle className="water-drop water-drop-five" cx="102" cy="129" r="5.5" />
                  <circle className="water-drop water-drop-six" cx="216" cy="149" r="3.5" />
                  <circle className="water-drop water-drop-seven" cx="366" cy="132" r="7" />
                </svg>
              </span>
              <span className="topbar-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="10.8" cy="10.8" r="6.3" />
                  <path d="m15.5 15.5 4.2 4.2" />
                </svg>
              </span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجو در بخش‌ها" aria-label="جستجو در بخش‌های داشبورد" />
            </label>
            {pathname === "/dashboard/weight" && (
              <Link href="/dashboard" className="weightBackLink">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m0 0 6 6m-6-6 6-6" /></svg>
                <span>بازگشت به داشبورد</span>
              </Link>
            )}
            <button type="button" className="notification-chip" aria-label="اعلان‌ها" title="اعلان‌ها">
              <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7.3 22.2c1.4-1.5 2-3.3 2-6.4 0-4.5 2.7-7.8 6.7-7.8s6.7 3.3 6.7 7.8c0 3.1.6 4.9 2 6.4.8.9.2 2.3-1 2.3H8.3c-1.2 0-1.8-1.4-1-2.3Z"/><path d="M13.1 26.2c.4 1.2 1.4 1.9 2.9 1.9s2.5-.7 2.9-1.9"/></svg>
            </button>
            <ThemeToggle />
          </div>
        </header>
        <div className="dashboard-page-content">{children}</div>
      </div>
    </div>
  );
}
