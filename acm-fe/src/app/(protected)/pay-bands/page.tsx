import type { Metadata } from "next";
import { Suspense } from "react";
import { PayBandsWorkspace } from "@/components/pay-bands/pay-bands-workspace";
import { type PayBandsInitialData } from "@/components/pay-bands/use-pay-bands-data";
import { serverApiGet } from "@/lib/server-api-client";
import { type Currency } from "@/services/currencies.service";
import { type JobGroup } from "@/services/job-groups.service";
import { type Location } from "@/services/locations.service";
import { type OrgLevel } from "@/services/org-levels.service";
import { type PayBand } from "@/services/pay-bands.service";

export const metadata: Metadata = {
  title: "Pay bands — ACME Pay",
  description: "Compensation framework and pay band masters.",
};

interface PayBandsPageProps {
  searchParams: Promise<{
    tab?: string;
    search?: string;
    orgLevelId?: string;
    jobGroupId?: string;
  }>;
}

async function PayBandsInitialLoader() {
  const [payBandsRes, orgLevelsRes, jobGroupsRes, locationsRes, currenciesRes] =
    await Promise.all([
      serverApiGet<{ payBands: PayBand[] }>("/pay-bands"),
      serverApiGet<{ orgLevels: OrgLevel[] }>("/org-levels"),
      serverApiGet<{ jobGroups: JobGroup[] }>("/job-groups"),
      serverApiGet<{ locations: Location[] }>("/locations"),
      serverApiGet<{ currencies: Currency[] }>("/currencies"),
    ]);

  const initialData: PayBandsInitialData | undefined =
    payBandsRes || orgLevelsRes || jobGroupsRes || locationsRes || currenciesRes
      ? {
          payBands: payBandsRes?.payBands ?? [],
          orgLevels: orgLevelsRes?.orgLevels ?? [],
          jobGroups: jobGroupsRes?.jobGroups ?? [],
          locations: locationsRes?.locations ?? [],
          currencies: currenciesRes?.currencies ?? [],
        }
      : undefined;

  return <PayBandsWorkspace initialData={initialData} />;
}

export default async function PayBandsPage({ searchParams }: PayBandsPageProps) {
  await searchParams;

  return (
    <Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading compensation workspace...
        </div>
      }
    >
      <PayBandsInitialLoader />
    </Suspense>
  );
}
