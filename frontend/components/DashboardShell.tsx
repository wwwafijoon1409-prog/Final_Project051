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
  { href: "/dashboard/reports", label: "گزارش‌ها", icon: "activity" },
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
      return <svg viewBox="0 0 24 24" {...common}><path d="M12 3a9 9 0 1 1-8.1 5.1" /><path d="M12 6a6 6 0 1 1-5.3 3.2" /><path d="M12 9a3 3 0 1 1-2.5 1.3" /><circle cx="12" cy="12" r=".75" fill="currentColor" stroke="none" /></svg>;
    case "dumbbell":
      return <svg viewBox="0 0 24 24" {...common}><rect x="2.5" y="9" width="2" height="6" rx="1" /><rect x="6" y="4.5" width="4" height="15" rx="1.8" /><path d="M10 12h4" /><rect x="14" y="4.5" width="4" height="15" rx="1.8" /><rect x="19.5" y="9" width="2" height="6" rx="1" /></svg>;
    case "messages":
      return <svg viewBox="0 0 24 24" {...common}><path d="M5 4.5h14a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-4.5l-4 4v-4H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3" /><circle cx="9" cy="10" r=".65" fill="currentColor" stroke="none" /><circle cx="12" cy="10" r=".65" fill="currentColor" stroke="none" /><circle cx="15" cy="10" r=".65" fill="currentColor" stroke="none" /><path d="M17.5 15.5a3 3 0 0 0 3.5 2.8v2.2l-3.2-1.7" /></svg>;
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
