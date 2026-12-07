"use client";

import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === "dark"
          ? "فعال کردن حالت روشن"
          : "فعال کردن حالت تاریک"
      }
      title={
        theme === "dark"
          ? "حالت روشن"
          : "حالت تاریک"
      }
      className="fixed top-5 left-5 z-[100] flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-2xl shadow-lg transition-all duration-300 hover:scale-110"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
