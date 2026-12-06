import type { Metadata } from "next";
import { Suspense } from "react";
import { PayBandsWorkspace } from "@/components/pay-bands/pay-bands-workspace";

export const metadata: Metadata = {
  title: "Pay bands — ACME Pay",
  description: "Compensation framework and pay band masters.",
};

export default function PayBandsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-unit-8 text-center text-xs text-text-2">
          Loading compensation workspace...
        </div>
      }
    >
      <PayBandsWorkspace />
    </Suspense>
  );
}
