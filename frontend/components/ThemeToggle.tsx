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
        <span className="theme-switch-birds" aria-hidden="true">
          <svg viewBox="0 0 54 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8c3-4 6-4 9 0 3-4 6-4 9 0" />
            <path d="M19 13c2.4-3.2 4.8-3.2 7.2 0 2.4-3.2 4.8-3.2 7.2 0" />
            <path d="M37 6c2-2.8 4-2.8 6 0 2-2.8 4-2.8 6 0" />
          </svg>
        </span>
        <span className="theme-switch-meteor" aria-hidden="true" />
        <span className="theme-switch-cloud theme-switch-cloud-one" aria-hidden="true" />
        <span className="theme-switch-cloud theme-switch-cloud-two" aria-hidden="true" />
        <span className="theme-switch-orb" aria-hidden="true">
          {isNight ? (
            <svg className="theme-switch-moon" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19.1 15.2A8.1 8.1 0 0 1 8.8 4.9 8.4 8.4 0 1 0 19.1 15.2Z" />
            </svg>
          ) : (
            <svg className="theme-switch-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
            </svg>
          )}
        </span>
        <span className="theme-switch-hint" aria-hidden="true">
          {isNight ? "شب" : "روز"}
        </span>
      </button>
    </div>
  );
}
