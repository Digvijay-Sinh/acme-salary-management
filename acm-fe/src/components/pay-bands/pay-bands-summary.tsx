"use client";

import { Briefcase, Layers, MapPin, SlidersHorizontal } from "lucide-react";
import { AccentTile, BentoCard } from "@/components/shared/bento-card";
import { Typography } from "@/components/shared/typography";

export interface PayBandsSummaryProps {
  payBandsCount: number | null;
  orgLevelsCount: number | null;
  jobGroupsCount: number | null;
  locationsCount: number | null;
}

export function PayBandsSummary({
  payBandsCount,
  orgLevelsCount,
  jobGroupsCount,
  locationsCount,
}: PayBandsSummaryProps) {
  return (
    <section
      aria-label="Compensation masters summary"
      className="grid grid-cols-1 gap-unit-4 md:grid-cols-12"
    >
      <BentoCard
        className="md:col-span-3"
        title="Pay bands"
        description="Configured level × group scales"
        action={
          <AccentTile tone="purple">
            <SlidersHorizontal aria-hidden="true" />
          </AccentTile>
        }
      >
        <Typography
          as="p"
          variant="stat"
          tabular
          data-testid="pay-bands-count"
        >
          {payBandsCount ?? 0}
        </Typography>
      </BentoCard>

      <BentoCard
        className="md:col-span-3"
        title="Org levels"
        description="Active career ranks"
        action={
          <AccentTile tone="purple">
            <Layers aria-hidden="true" />
          </AccentTile>
        }
      >
        <Typography
          as="p"
          variant="stat"
          tabular
          data-testid="org-levels-count"
        >
          {orgLevelsCount ?? 0}
        </Typography>
      </BentoCard>

      <BentoCard
        className="md:col-span-3"
        title="Job groups"
        description="Function & role families"
        action={
          <AccentTile tone="green">
            <Briefcase aria-hidden="true" />
          </AccentTile>
        }
      >
        <Typography
          as="p"
          variant="stat"
          tabular
          data-testid="job-groups-count"
        >
          {jobGroupsCount ?? 0}
        </Typography>
      </BentoCard>

      <BentoCard
        className="md:col-span-3"
        title="Locations"
        description="Countries & pay multipliers"
        action={
          <AccentTile tone="orange">
            <MapPin aria-hidden="true" />
          </AccentTile>
        }
      >
        <Typography
          as="p"
          variant="stat"
          tabular
          data-testid="locations-count"
        >
          {locationsCount ?? 0}
        </Typography>
      </BentoCard>
    </section>
  );
}
