"use client";

import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "فعال کردن حالت روشن" : "فعال کردن حالت تاریک"}
      title={theme === "dark" ? "حالت روشن" : "حالت تاریک"}
      className="theme-switch"
    >
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
      <span className="theme-switch-label">{theme === "dark" ? "روشن" : "تیره"}</span>
    </button>
  );
}
