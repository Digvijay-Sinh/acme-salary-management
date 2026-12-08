import { serverApiGet } from "@/lib/server-api-client";
import type { Currency } from "@/services/currencies.service";
import type { Department } from "@/services/departments.service";
import type { EmployeeMastersData } from "@/services/employee.types";
import type { JobGroup } from "@/services/job-groups.service";
import type { Location } from "@/services/locations.service";
import type { OrgLevel } from "@/services/org-levels.service";
import type { PayBand } from "@/services/pay-bands.service";

export async function fetchEmployeeMasters(): Promise<EmployeeMastersData> {
  const [
    departmentsRes,
    orgLevelsRes,
    jobGroupsRes,
    locationsRes,
    currenciesRes,
    payBandsRes,
  ] = await Promise.all([
    serverApiGet<{ departments: Department[] }>("/departments"),
    serverApiGet<{ orgLevels: OrgLevel[] }>("/org-levels"),
    serverApiGet<{ jobGroups: JobGroup[] }>("/job-groups"),
    serverApiGet<{ locations: Location[] }>("/locations"),
    serverApiGet<{ currencies: Currency[] }>("/currencies"),
    serverApiGet<{ payBands: PayBand[] }>("/pay-bands"),
  ]);

  return {
    departments: departmentsRes?.departments ?? [],
    orgLevels: orgLevelsRes?.orgLevels ?? [],
    jobGroups: jobGroupsRes?.jobGroups ?? [],
    locations: locationsRes?.locations ?? [],
    currencies: currenciesRes?.currencies ?? [],
    payBands: payBandsRes?.payBands ?? [],
  };
}
