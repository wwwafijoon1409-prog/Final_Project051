
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ThemeProvider } from "../components/ThemeProvider";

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
      className="h-full antialiased"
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
        </ThemeProvider>
      </body>
    </html>
  );
}
