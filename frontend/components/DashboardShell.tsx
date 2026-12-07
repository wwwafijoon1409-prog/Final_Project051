"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import ThemeToggle from "./ThemeToggle";

const links = [
  { href: "/dashboard", label: "نمای کلی", icon: "⌂", exact: true },
  { href: "/dashboard/meals/new", label: "ثبت وعده", icon: "＋" },
  { href: "/dashboard/meals/history", label: "تاریخچه وعده‌ها", icon: "◷" },
  { href: "/dashboard/goals", label: "اهداف تغذیه", icon: "◎" },
  { href: "/dashboard/weight", label: "وزن و اندازه‌گیری", icon: "↗" },
  { href: "/dashboard/reports", label: "گزارش‌ها", icon: "▥" },
  { href: "/dashboard/profile", label: "پروفایل من", icon: "♙" },
];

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
          <Image src="/smart-diet-logo.png" alt="Smart Diet" width={970} height={240} priority className="dashboard-brand-image" />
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
                className={`dashboard-nav-link${active ? " is-active" : ""}`}
                aria-label={link.label}
                title={link.label}
                data-label={link.label}
                aria-current={active ? "page" : undefined}
              >
                <span className="nav-icon" aria-hidden="true">{link.icon}</span>
                <span>{link.label}</span>
                {active && <span className="nav-indicator" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-user">
          <span className="user-avatar" aria-hidden="true">س</span>
          <span className="user-meta">
            <strong>کاربر عزیز</strong>
            <small>حساب کاربری</small>
          </span>
          <button className="logout-icon" onClick={logout} aria-label="خروج از حساب" title="خروج از حساب">↪</button>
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
