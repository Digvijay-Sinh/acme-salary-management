import { PayMixCard } from "@/components/dashboard/pay-mix-card";
import { SalarySpreadCard } from "@/components/dashboard/salary-spread-card";
import type {
  DashboardKpis,
  DashboardPayMix,
  SalarySpreadBucket,
} from "@/services/dashboard.service";

export interface DashboardPayMixRowProps {
  kpis: DashboardKpis;
  payMix: DashboardPayMix;
  salarySpread: SalarySpreadBucket[];
  isLoading?: boolean;
}

export function DashboardPayMixRow({
  kpis,
  payMix,
  salarySpread,
  isLoading = false,
}: DashboardPayMixRowProps) {
  const isEmpty = kpis.totalHeadcount === 0 || kpis.salariedHeadcount === 0;

  return (
    <section
      aria-label="Pay mix and salary spread"
      aria-busy={isLoading}
      className="grid grid-cols-1 items-stretch gap-unit-4 lg:grid-cols-12"
    >
      <PayMixCard payMix={payMix} isEmpty={isEmpty} />
      <SalarySpreadCard salarySpread={salarySpread} isEmpty={isEmpty} />
    </section>
  );
}
