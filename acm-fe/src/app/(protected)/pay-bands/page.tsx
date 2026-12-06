import type { Metadata } from "next";
import { RoutePlaceholder } from "@/components/shared/route-placeholder";

export const metadata: Metadata = {
  title: "Pay bands — ACME Pay",
  description: "Compensation framework and pay band masters.",
};

export default function PayBandsPage() {
  return (
    <RoutePlaceholder
      heading="Pay bands"
      subtitle="Compensation framework, job levels, and salary ranges."
      cardTitle="Pay band masters"
      cardDescription="Minimum, midpoint, and maximum salary ranges per role and level will appear here."
      body="This protected route is active and ready for pay band management features."
    />
  );
}
