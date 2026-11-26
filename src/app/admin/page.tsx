export const dynamic = "force-dynamic";

import QuoterDashboard from "@/components/template/Dashboard/QuoterDashboard";
import SkeletonDashboard from "@/components/template/Dashboard/SkeletonDashboard";
import { QuoterRepository } from "@/data/quoter.repository";
import { Quoter } from "@/entities/Quoter";
import { safeErrorLog } from "@/lib/security";
import { cookies } from "next/headers";
import { Suspense } from "react";

type DashboardColumns = {
  quotersPending: Quoter[];
  quotersPayment: Quoter[];
  quotersProcess: Quoter[];
  quotersCompleted: Quoter[];
};

// Data loading stays inside try/catch; JSX is built outside it, because a
// try/catch around JSX does not catch errors thrown while rendering.
async function loadDashboardColumns(): Promise<DashboardColumns | null> {
  try {
    const cookiesStore = await cookies();
    const token = cookiesStore.get("session")?.value;
    const repository = QuoterRepository.instance(token);
    const {
      success,
      quotersPending,
      quotersPayment,
      quotersProcess,
      quotersCompleted,
    }: DashboardColumns & { success: boolean } = await repository.getQuoters();

    if (!success) {
      throw new Error("Error getting quoters");
    }

    return { quotersPending, quotersPayment, quotersProcess, quotersCompleted };
  } catch (error) {
    safeErrorLog("Error in QuoterDashboardWrapper", error);
    return null;
  }
}

async function QuoterDashboardWrapper() {
  const columns = await loadDashboardColumns();

  if (!columns) {
    return (
      <div className="text-red-500">
        No se pudieron cargar las cotizaciones. Recarga la página para
        intentarlo de nuevo.
      </div>
    );
  }

  return <QuoterDashboard {...columns} />;
}

export default async function DashboardPage() {
  return (
    <div className="px-4 pt-6">
      <Suspense fallback={<SkeletonDashboard />}>
        <QuoterDashboardWrapper />
      </Suspense>
    </div>
  );
}
