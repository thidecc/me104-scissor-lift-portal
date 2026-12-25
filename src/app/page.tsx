import { Suspense } from "react";
import DashboardClient from "@/components/DashboardClient";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-slate-400 text-sm">
          Portal yükleniyor...
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
