import type { Metadata } from "next";
import { RoutePlaceholder } from "@/components/shared/route-placeholder";

export const metadata: Metadata = {
  title: "Audit trail — ACME Pay",
  description: "Compensation change history and HR audit log.",
};

export default function AuditTrailPage() {
  return (
    <RoutePlaceholder
      heading="Audit trail"
      subtitle="Chronological record of compensation and pay band updates."
      cardTitle="Compensation audit log"
      cardDescription="Every salary change, band update, and actor timestamp will appear here."
      body="This protected route is active and ready for audit trail integration."
    />
  );
}
