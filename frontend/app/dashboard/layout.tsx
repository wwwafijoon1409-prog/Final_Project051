import type { ReactNode } from "react";
import DashboardSearch from "../../components/DashboardSearch";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="dashboard-route-layout" dir="rtl">
      <DashboardSearch />
      {children}
    </div>
  );
}
