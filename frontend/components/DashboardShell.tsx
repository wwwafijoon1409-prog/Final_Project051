"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const cursorRef = useRef<HTMLSpanElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    let hideTimer: number | undefined;
    const hideCursor = () => {
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      cursor.classList.remove("is-visible", "is-pressed");
    };
    const moveCursor = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        hideCursor();
        return;
      }
      cursor.style.setProperty("--cursor-x", `${event.clientX}px`);
      cursor.style.setProperty("--cursor-y", `${event.clientY}px`);
      cursor.classList.add("is-visible");
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(hideCursor, 700);
    };
    const pressCursor = (event: PointerEvent) => {
      if (event.pointerType !== "touch") cursor.classList.add("is-pressed");
    };
    const releaseCursor = () => cursor.classList.remove("is-pressed");

    window.addEventListener("pointermove", moveCursor, { passive: true });
    window.addEventListener("pointerdown", pressCursor, { passive: true });
    window.addEventListener("pointerup", releaseCursor, { passive: true });
    window.addEventListener("blur", hideCursor);
    document.addEventListener("mouseleave", hideCursor);
    return () => {
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      window.removeEventListener("pointermove", moveCursor);
      window.removeEventListener("pointerdown", pressCursor);
      window.removeEventListener("pointerup", releaseCursor);
      window.removeEventListener("blur", hideCursor);
      document.removeEventListener("mouseleave", hideCursor);
    };
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;
    const closeOnPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !notificationsRef.current?.contains(event.target)) setNotificationsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [notificationsOpen]);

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

      <div className={`dashboard-main${pathname === "/dashboard/exercise" ? " exercise-dashboard-main" : ""}`}>
        <header className={`dashboard-topbar${pathname === "/dashboard/weight" ? " weight-page-topbar" : pathname === "/dashboard/exercise" ? " exercise-page-topbar" : ""}`}>
          <div className="topbar-heading">
            {pathname === "/dashboard/weight" ? (
              <>
                <span className="topbar-eyebrow weight-topbar-greeting">سلام {userName} <span aria-hidden="true">🌱</span></span>
                <span className="topbar-title">مدیریت وزن، ثبت، پایش و تحلیل تغییرات ترکیب بدن</span>
              </>
            ) : pathname === "/dashboard/exercise" ? (
              <>
                <span className="topbar-eyebrow exercise-topbar-greeting">سلام {userName} <span aria-hidden="true">🌿</span></span>
                <span className="topbar-title">فعالیت ورزشی · تمرین‌های روزانه‌ات را ثبت کن و روند فعالیت بدنی‌ات را دنبال کن</span>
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
              <span className="topbar-search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="10.8" cy="10.8" r="6.3" />
                  <path d="m15.5 15.5 4.2 4.2" />
                </svg>
              </span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={pathname === "/dashboard/exercise" ? "جستجو در تمرین‌ها و فعالیت‌ها..." : "جستجو در بخش‌ها"} aria-label={pathname === "/dashboard/exercise" ? "جستجو در تمرین‌ها و فعالیت‌ها" : "جستجو در بخش‌های داشبورد"} />
            </label>
            {pathname === "/dashboard/weight" && (
              <Link href="/dashboard" className="weightBackLink">
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m0 0 6 6m-6-6 6-6" /></svg>
                <span>بازگشت به داشبورد</span>
              </Link>
            )}
            <div className="notificationControl" ref={notificationsRef}>
              <button type="button" className="notification-chip" aria-label="اعلان‌ها" title="اعلان‌ها" aria-expanded={notificationsOpen} aria-controls="dashboard-notification-panel" onClick={() => setNotificationsOpen((open) => !open)}>
                <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7.3 22.2c1.4-1.5 2-3.3 2-6.4 0-4.5 2.7-7.8 6.7-7.8s6.7 3.3 6.7 7.8c0 3.1.6 4.9 2 6.4.8.9.2 2.3-1 2.3H8.3c-1.2 0-1.8-1.4-1-2.3Z"/><path d="M13.1 26.2c.4 1.2 1.4 1.9 2.9 1.9s2.5-.7 2.9-1.9"/></svg>
              </button>
              {notificationsOpen && <div id="dashboard-notification-panel" className="notificationPanel" role="status"><strong>اعلان‌ها</strong><p>اعلان تازه‌ای برای نمایش ندارید.</p></div>}
            </div>
            {pathname === "/dashboard/exercise" ? (
              <>
                <button type="button" className="exerciseTopbarIcon" aria-label="تقویم" title="تقویم" onClick={() => {
                  const dateTrigger = document.getElementById("exercise-date-time-trigger") as HTMLButtonElement | null;
                  dateTrigger?.scrollIntoView({ behavior: "smooth", block: "center" });
                  dateTrigger?.click();
                }}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="2.4"/><path d="M7.5 3v4m9-4v4M3.5 9.5h17"/><path d="M8 13h.01m4-.01h.01m4-.01h.01M8 16.5h.01m4-.01h.01" strokeWidth="2.4"/></svg>
                </button>
                <Link href="/dashboard/profile" className="exerciseTopbarAvatar" aria-label={`پروفایل ${userName}`} title={userName}>
                  <Image src="/exercise-avatar-reference.png" alt="" width={78} height={78} priority />
                </Link>
                <ThemeToggle />
              </>
            ) : <ThemeToggle />}
          </div>
        </header>
        <div className="dashboard-page-content">{children}</div>
      </div>
      <span ref={cursorRef} className="dashboard-ghost-cursor" aria-hidden="true" />
    </div>
  );
}
