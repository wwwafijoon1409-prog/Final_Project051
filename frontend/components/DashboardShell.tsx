"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "/dashboard", label: "نمای کلی", icon: "home", exact: true },
  { href: "/dashboard/meals/new", label: "ثبت وعده", icon: "calendar" },
  { href: "/dashboard/meals/history", label: "تاریخچه وعده‌ها", icon: "activity" },
  { href: "/dashboard/goals", label: "اهداف تغذیه", icon: "dumbbell" },
  { href: "/dashboard/weight", label: "وزن و اندازه‌گیری", icon: "messages" },
  { href: "/dashboard/reports", label: "گزارش‌ها", icon: "chart" },
  { href: "/dashboard/profile", label: "پروفایل من", icon: "hexagon" },
];

type SidebarIconName = (typeof links)[number]["icon"];

function SidebarIcon({ name }: { name: SidebarIconName }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  switch (name) {
    case "home":
      return <svg viewBox="0 0 24 24" {...common}><path d="m2.8 10.8 8.25-7a1.5 1.5 0 0 1 1.9 0l8.25 7" /><path d="M5 9.4v9.1a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9.4M9.5 20.5v-5a2.5 2.5 0 0 1 5 0v5" /></svg>;
    case "calendar":
      return <svg viewBox="0 0 24 24" {...common}><rect x="4" y="5.5" width="16" height="15" rx="2.5" /><path d="M8 3.5v4M16 3.5v4M4 9.5h16M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01M16 16.5h.01" /></svg>;
    case "activity":
      return <svg viewBox="0 0 24 24" {...common}><path d="M12 3.5a8.5 8.5 0 1 1-8.2 10.7M12 7a5 5 0 1 1-4.8 6.4M12 10.5a1.5 1.5 0 1 1-1.4 1.9" /><path d="M4 3.8v4h4" /></svg>;
    case "dumbbell":
      return <svg viewBox="0 0 24 24" {...common}><rect x="3.5" y="9" width="3" height="6" rx="1.3" /><rect x="7" y="6.5" width="3" height="11" rx="1.2" /><path d="M10 12h4" /><rect x="14" y="6.5" width="3" height="11" rx="1.2" /><rect x="17.5" y="9" width="3" height="6" rx="1.3" /></svg>;
    case "messages":
      return <svg viewBox="0 0 24 24" {...common}><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2h10A3.5 3.5 0 0 1 21 5.5v6a3.5 3.5 0 0 1-3.5 3.5H12l-4.5 4v-4.1A3.5 3.5 0 0 1 4 11.5z" /><path d="M8 8h.01M12 8h.01M16 8h.01M8.5 18.5a3 3 0 0 0 3 3H15l2.5 1v-3" /></svg>;
    case "chart":
      return <svg viewBox="0 0 24 24" {...common}><path d="M4 19.5h16M5.5 17V12M10 17V7M14.5 17v-4M19 17V4.5" /></svg>;
    case "hexagon":
      return <svg viewBox="0 0 24 24" {...common}><path d="m12 2.8 8.2 4.7v9.1L12 21.2l-8.2-4.6V7.5z" /><circle cx="12" cy="12" r="3" /></svg>;
  }
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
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
                data-label={link.label}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true"><SidebarIcon name={link.icon} /></span>
                <span>{link.label}</span>
                {active && <span className="nav-indicator" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-user">
          <button className="logout-icon" onClick={logout} aria-label="خروج از حساب" title="خروج از حساب">
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5.5A2.5 2.5 0 0 0 3 6.5v11A2.5 2.5 0 0 0 5.5 20H10" /><path d="m11 8-4 4 4 4M7 12h10" /></svg>
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-heading">
            <span className="topbar-eyebrow">Smart Diet · همراه سبک زندگی سالم</span>
            <span className="topbar-title">امروز را با یک انتخاب خوب شروع کن 🌱</span>
          </div>
          <div className="topbar-actions">
            <label className="topbar-search">
              <span aria-hidden="true">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="جستجو در بخش‌ها" aria-label="جستجو در بخش‌های داشبورد" />
              <span className="search-filter" aria-hidden="true">☷</span>
            </label>
            <span className="notification-chip" aria-label="اعلان‌ها" title="اعلان‌ها">♧<i /></span>
            <ThemeToggle />
          </div>
        </header>
        <div className="dashboard-page-content">{children}</div>
      </div>
    </div>
  );
}
