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
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.7 4.2A9 9 0 1 0 20.8 19.8 7.2 7.2 0 0 1 20.7 4.2Z" /></svg>
        </span>
        <span className="theme-switch-birds" aria-hidden="true">
          <svg viewBox="0 0 54 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 8c3-4 6-4 9 0 3-4 6-4 9 0" />
            <path d="M19 13c2.4-3.2 4.8-3.2 7.2 0 2.4-3.2 4.8-3.2 7.2 0" />
            <path d="M37 6c2-2.8 4-2.8 6 0 2-2.8 4-2.8 6 0" />
          </svg>
        </span>
        <span className="theme-switch-meteor" aria-hidden="true">
          <svg viewBox="0 0 44 34" preserveAspectRatio="none">
            <defs>
              <linearGradient id="theme-meteor-trail" x1="41" y1="2" x2="5" y2="32" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#e6edff" stopOpacity="0" />
                <stop offset=".62" stopColor="#dce8ff" stopOpacity=".58" />
                <stop offset="1" stopColor="#fffbe7" />
              </linearGradient>
            </defs>
            <path d="M41 2 5 32" stroke="url(#theme-meteor-trail)" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="5" cy="32" r="4" fill="#fff6c9" opacity=".4" />
            <circle cx="5" cy="32" r="2" fill="#fffef1" />
          </svg>
        </span>
        <span className="theme-switch-cloud theme-switch-cloud-one" aria-hidden="true">
          <svg className="theme-switch-cloud-shape theme-switch-cloud-day" viewBox="0 0 130 38" preserveAspectRatio="none">
            <path d="M0 33c11-6 17-5 25-3-1-9 5-16 14-17 8-1 14 4 16 11 8-9 21-8 25 1 8-5 19-3 22 5 10-3 19-2 28 3Z" />
            <path d="M3 32c12-4 18-3 26-1M26 29c4-13 18-16 26-5m-4 7c8-8 20-9 27-1m-2 3c10-6 20-5 29 0m-1 0c10-4 18-3 27 1" />
          </svg>
          <svg className="theme-switch-cloud-shape theme-switch-cloud-night" viewBox="0 0 130 38" preserveAspectRatio="none">
            <path d="M0 35c8-8 17-9 27-5 1-10 8-17 17-16 8 1 12 6 14 13 6-9 17-11 25-5 4 3 6 7 6 11 7-8 19-8 24 1 6-5 12-5 17-2v6Z" />
            <path d="M1 34c9-5 17-5 25-2m1-2c2-13 14-18 24-11 4 3 6 7 6 11m-3 4c8-10 18-12 27-5m-1 5c7-9 20-10 27-2m0 3c9-5 17-4 25 0" />
          </svg>
        </span>
        <span className="theme-switch-cloud theme-switch-cloud-two" aria-hidden="true">
          <svg className="theme-switch-cloud-shape theme-switch-cloud-day" viewBox="0 0 130 38" preserveAspectRatio="none">
            <path d="M0 33c10-6 18-5 27-3 0-9 6-15 15-15 7 0 12 4 14 10 8-8 20-7 24 1 9-5 19-2 22 6 10-3 18-2 28 2Z" />
            <path d="M2 32c10-4 18-3 27 0m-1 0c3-12 17-16 25-5m-2 5c8-8 18-8 26 0m-1 0c11-5 21-4 30 0m-1 0c8-3 16-2 24 1" />
          </svg>
          <svg className="theme-switch-cloud-shape theme-switch-cloud-night" viewBox="0 0 130 38" preserveAspectRatio="none">
            <path d="M0 35c9-7 18-8 28-4 1-9 7-15 16-15 7 0 12 4 14 11 7-9 19-9 25-2 3 3 5 6 5 10 8-7 18-6 24 1 6-4 12-4 18-1v5Z" />
            <path d="M1 34c10-4 17-4 26-1m0-2c2-12 14-17 23-10 4 3 6 7 6 11m-3 3c8-9 18-10 27-4m-1 4c9-8 18-8 26 0m0 0c8-4 15-3 24 0" />
          </svg>
        </span>
        <span className="theme-switch-orb" aria-hidden="true"><span className="theme-switch-orb-glint" /></span>
      </button>
    </div>
  );
}
