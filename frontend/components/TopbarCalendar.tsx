"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const monthKeyFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { year: "numeric", month: "numeric" });
const monthTitleFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "long", year: "numeric" });
const dayNumberFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric" });
const selectedDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const weekdayLabels = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const selectedDateStorageKey = "smart_diet_selected_calendar_day";

function getDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getJalaliMonthKey(date: Date) {
  const parts = monthKeyFormatter.formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  return `${year}-${month}`;
}

function getJalaliMonthStart(date: Date) {
  const start = new Date(date);
  start.setHours(12, 0, 0, 0);
  const monthKey = getJalaliMonthKey(start);
  for (let count = 0; count < 31; count += 1) {
    const previous = new Date(start);
    previous.setDate(start.getDate() - 1);
    if (getJalaliMonthKey(previous) !== monthKey) break;
    start.setTime(previous.getTime());
  }
  return start;
}

function shiftJalaliMonth(monthKey: string, amount: number) {
  const monthStart = getJalaliMonthStart(new Date(`${monthKey}T12:00:00`));
  monthStart.setDate(monthStart.getDate() + (amount < 0 ? -1 : 35));
  return getDateKey(getJalaliMonthStart(monthStart));
}

function getMonthData(monthKey: string) {
  const start = getJalaliMonthStart(new Date(`${monthKey}T12:00:00`));
  const key = getJalaliMonthKey(start);
  const days: { key: string; label: string }[] = [];
  const cursor = new Date(start);
  while (getJalaliMonthKey(cursor) === key) {
    days.push({ key: getDateKey(cursor), label: dayNumberFormatter.format(cursor) });
    cursor.setDate(cursor.getDate() + 1);
  }
  return {
    title: monthTitleFormatter.format(start),
    offset: (start.getDay() + 1) % 7,
    days,
  };
}

export default function TopbarCalendar() {
  const [todayKey, setTodayKey] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [monthDate, setMonthDate] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const calendarRef = useRef<HTMLDivElement>(null);
  const month = useMemo(() => monthDate ? getMonthData(monthDate) : { title: "", offset: 0, days: [] }, [monthDate]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const today = getDateKey(new Date());
      const savedDate = localStorage.getItem(selectedDateStorageKey);
      const validSavedDate = savedDate && !Number.isNaN(new Date(`${savedDate}T12:00:00`).getTime()) ? savedDate : today;
      setTodayKey(today);
      setSelectedDate(validSavedDate);
      setMonthDate(validSavedDate);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const closeOnPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !calendarRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", closeOnPointerDown);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnPointerDown);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  function selectDate(dateKey: string) {
    setSelectedDate(dateKey);
    localStorage.setItem(selectedDateStorageKey, dateKey);
  }

  const selectedDateLabel = selectedDate
    ? selectedDateFormatter.format(new Date(`${selectedDate}T12:00:00`))
    : "در حال بارگذاری تقویم…";

  return (
    <div className="topbarCalendarControl" ref={calendarRef}>
      <button
        type="button"
        className="exerciseTopbarIcon"
        aria-label="باز کردن تقویم"
        title="تقویم"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="dashboard-topbar-calendar"
        onClick={() => {
          if (!isOpen) {
            const initialDate = selectedDate || todayKey || getDateKey(new Date());
            setSelectedDate(initialDate);
            setMonthDate(initialDate);
          }
          setIsOpen((open) => !open);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="2.4"/><path d="M7.5 3v4m9-4v4M3.5 9.5h17"/><path d="M8 13h.01m4-.01h.01m4-.01h.01M8 16.5h.01m4-.01h.01" strokeWidth="2.4"/></svg>
      </button>
      {isOpen && (
        <div id="dashboard-topbar-calendar" className="topbarCalendarPanel" role="dialog" aria-label="تقویم شمسی">
          <div className="topbarCalendarHeading">
            <button type="button" aria-label="ماه قبل" onClick={() => setMonthDate((current) => shiftJalaliMonth(current, -1))}>‹</button>
            <strong>{month.title}</strong>
            <button type="button" aria-label="ماه بعد" onClick={() => setMonthDate((current) => shiftJalaliMonth(current, 1))}>›</button>
          </div>
          <div className="topbarCalendarGrid" role="grid" aria-label={month.title}>
            {weekdayLabels.map((day, index) => <span className="topbarCalendarWeekday" role="columnheader" key={`${day}-${index}`}>{day}</span>)}
            {Array.from({ length: month.offset }, (_, index) => <span key={`empty-${index}`} aria-hidden="true" />)}
            {month.days.map((day) => (
              <button
                type="button"
                role="gridcell"
                key={day.key}
                aria-selected={selectedDate === day.key}
                className={`${selectedDate === day.key ? "is-selected" : ""}${todayKey === day.key ? " is-today" : ""}`}
                onClick={() => selectDate(day.key)}
              >
                {day.label}
              </button>
            ))}
          </div>
          <div className="topbarCalendarSelected" aria-live="polite">
            <span>روز انتخاب‌شده</span>
            <strong>{selectedDateLabel}</strong>
          </div>
        </div>
      )}
    </div>
  );
}
