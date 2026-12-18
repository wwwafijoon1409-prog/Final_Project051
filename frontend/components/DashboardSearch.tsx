"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";

const searchablePages = [
  { href: "/dashboard", title: "داشبورد", detail: "نمای کلی و خلاصه روزانه", keywords: "خانه نمای کلی تغذیه امروز کالری" },
  { href: "/dashboard/meals/new", title: "ثبت وعده غذایی", detail: "افزودن غذا و ثبت وعده", keywords: "غذا وعده صبحانه ناهار شام افزودن ثبت" },
  { href: "/dashboard/meals/history", title: "تاریخچه وعده‌ها", detail: "مشاهده وعده‌های ثبت‌شده", keywords: "تاریخچه غذا سابقه وعده ها" },
  { href: "/dashboard/goals", title: "اهداف تغذیه", detail: "هدف کالری و درشت‌مغذی‌ها", keywords: "هدف اهداف پروتئین کربوهیدرات چربی کالری" },
  { href: "/dashboard/weight", title: "وزن و اندازه‌گیری", detail: "روند وزن و شاخص BMI", keywords: "وزن بدن bmi شاخص اندازه گیری چربی" },
  { href: "/dashboard/reports", title: "گزارش‌ها", detail: "گزارش و تحلیل تغذیه", keywords: "گزارش تحلیل نمودار پیشرفت" },
  { href: "/dashboard/profile", title: "پروفایل", detail: "اطلاعات حساب و مشخصات فردی", keywords: "حساب کاربری تنظیمات مشخصات قد سن" },
];

function normalizeSearchText(value: string) {
  return value
    .toLocaleLowerCase("fa")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[\u200c\u200f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export default function DashboardSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const normalizedQuery = normalizeSearchText(query);
  const results = useMemo(() => {
    if (!normalizedQuery) return searchablePages.slice(0, 4);
    const queryWords = normalizedQuery.split(" ");
    return searchablePages.filter((page) => {
      const pageText = normalizeSearchText(`${page.title} ${page.detail} ${page.keywords}`);
      return queryWords.every((word) => pageText.includes(word));
    });
  }, [normalizedQuery]);

  useEffect(() => {
    function closeOnOutsideClick(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    function openSearchShortcut(event: globalThis.KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen(true);
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", openSearchShortcut);
    return () => window.removeEventListener("keydown", openSearchShortcut);
  }, []);

  function onSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    }
    if (event.key === "Enter" && results[0]) {
      router.push(results[0].href);
      setIsOpen(false);
    }
  }

  return (
    <div className="dashboard-search-shell" dir="rtl">
      <div className="dashboard-search-inner" ref={rootRef}>
        <label className={`dashboard-search-control${isOpen ? " is-active" : ""}`}>
          <svg className="dashboard-search-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.2 4.2" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => setIsOpen(true)}
            onKeyDown={onSearchKeyDown}
            placeholder="در بخش‌های داشبورد جستجو کن..."
            aria-label="جستجو در بخش‌های داشبورد"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={isOpen ? "dashboard-search-results" : undefined}
            autoComplete="off"
          />
          {query ? (
            <button className="dashboard-search-clear" type="button" aria-label="پاک کردن جستجو" onClick={() => { setQuery(""); setIsOpen(true); inputRef.current?.focus(); }}>
              <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m5 5 10 10M15 5 5 15" /></svg>
            </button>
          ) : (
            <kbd className="dashboard-search-shortcut" aria-hidden="true">Ctrl K</kbd>
          )}
        </label>

        {isOpen && (
          <div className="dashboard-search-results" id="dashboard-search-results" role="listbox" aria-label="نتایج جستجوی داشبورد">
            <div className="dashboard-search-results-heading">{normalizedQuery ? "نتایج جستجو" : "دسترسی سریع"}</div>
            {results.length ? results.map((page) => (
              <Link
                key={page.href}
                href={page.href}
                className={`dashboard-search-result${pathname === page.href ? " is-current" : ""}`}
                role="option"
                aria-selected={pathname === page.href}
                onClick={() => { setIsOpen(false); setQuery(""); }}
              >
                <span className="dashboard-search-result-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12.5 10 18l10-12" />
                  </svg>
                </span>
                <span className="dashboard-search-result-copy"><strong>{page.title}</strong><small>{page.detail}</small></span>
                <svg className="dashboard-search-result-arrow" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m0 0 6 6m-6-6 6-6" /></svg>
              </Link>
            )) : (
              <p className="dashboard-search-empty">نتیجه‌ای برای «{query}» پیدا نشد.</p>
            )}
            <div className="dashboard-search-footer"><span>برای رفتن، یک بخش را انتخاب کن</span><span>ESC بستن</span></div>
          </div>
        )}
      </div>
    </div>
  );
}
