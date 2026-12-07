
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";
import ThemeToggle from "../components/ThemeToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Smart Diet | مدیریت هوشمند تغذیه",
  description:
    "سامانه هوشمند مدیریت رژیم غذایی، محاسبه کالری و تحلیل تصاویر غذا",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="fa"
      dir="rtl"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  var savedTheme = localStorage.getItem("smart_diet_theme");
                  document.documentElement.dataset.theme =
                    savedTheme === "dark" ? "dark" : "light";
                } catch (error) {}
              })();
            `,
          }}
        />
      </head>

      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <div className="site-background" aria-hidden="true">
            <div className="background-orb orb-one" />
            <div className="background-orb orb-two" />
          </div>

          <div className="site-content">
            {children}
          </div>

          <ThemeToggle />
        </ThemeProvider>
      </body>
    </html>
  );
}
