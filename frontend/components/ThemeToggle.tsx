"use client";

import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isNight = theme === "dark";

  return (
    <div className={`theme-switch-widget${isNight ? " is-night" : " is-day"}`} dir="ltr">
      <span className="theme-switch-caption" aria-hidden="true">
        {isNight ? "NIGHT MODE" : "DAY MODE"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={isNight}
        onClick={toggleTheme}
        aria-label={isNight ? "فعال کردن حالت روز" : "فعال کردن حالت شب"}
        title={isNight ? "حالت روز" : "حالت شب"}
        className="theme-switch-control"
      >
        <span className="theme-switch-stars" aria-hidden="true" />
        <span className="theme-switch-day-sun" aria-hidden="true" />
        <span className="theme-switch-night-moon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.1 15.2A8.1 8.1 0 0 1 8.8 4.9 8.4 8.4 0 1 0 19.1 15.2Z" /></svg>
        </span>
        <span className="theme-switch-birds" aria-hidden="true">
          <svg viewBox="0 0 54 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8c3-4 6-4 9 0 3-4 6-4 9 0" />
            <path d="M19 13c2.4-3.2 4.8-3.2 7.2 0 2.4-3.2 4.8-3.2 7.2 0" />
            <path d="M37 6c2-2.8 4-2.8 6 0 2-2.8 4-2.8 6 0" />
          </svg>
        </span>
        <span className="theme-switch-meteor" aria-hidden="true" />
        <span className="theme-switch-cloud theme-switch-cloud-one" aria-hidden="true">
          <svg viewBox="0 0 130 38" preserveAspectRatio="none">
            <path d="M0 33c11-6 17-5 25-3-1-9 5-16 14-17 8-1 14 4 16 11 8-9 21-8 25 1 8-5 19-3 22 5 10-3 19-2 28 3Z" />
            <path d="M3 32c12-4 18-3 26-1M26 29c4-13 18-16 26-5m-4 7c8-8 20-9 27-1m-2 3c10-6 20-5 29 0m-1 0c10-4 18-3 27 1" />
          </svg>
        </span>
        <span className="theme-switch-cloud theme-switch-cloud-two" aria-hidden="true">
          <svg viewBox="0 0 130 38" preserveAspectRatio="none">
            <path d="M0 33c10-6 18-5 27-3 0-9 6-15 15-15 7 0 12 4 14 10 8-8 20-7 24 1 9-5 19-2 22 6 10-3 18-2 28 2Z" />
            <path d="M2 32c10-4 18-3 27 0m-1 0c3-12 17-16 25-5m-2 5c8-8 18-8 26 0m-1 0c11-5 21-4 30 0m-1 0c8-3 16-2 24 1" />
          </svg>
        </span>
        <span className="theme-switch-orb" aria-hidden="true"><span className="theme-switch-orb-glint" /></span>
      </button>
    </div>
  );
}
