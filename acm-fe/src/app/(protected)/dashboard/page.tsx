import type { Metadata } from "next";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export const metadata: Metadata = {
  title: "Compensation Dashboard — ACME Pay",
  description: "HR compensation management workspace.",
};

export default function DashboardPage() {
  return <DashboardContent />;
}
