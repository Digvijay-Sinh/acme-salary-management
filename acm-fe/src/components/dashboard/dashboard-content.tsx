"use client";

import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { BentoCard, InnerPanel } from "@/components/shared/bento-card";
import { Badge } from "@/components/ui/badge";

export function DashboardContent() {
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-unit-5">
      <div className="flex flex-wrap items-center justify-between gap-unit-4">
        <div className="flex flex-col gap-unit-1">
          <h1 className="text-lg font-medium text-text">
            Compensation Dashboard
          </h1>
          <p className="text-xs text-text-2">
            Signed in as {user?.fullName} ({user?.email})
          </p>
        </div>
        <Badge variant="success">
          <ShieldCheck aria-hidden="true" />
          <span>HR Session Active</span>
        </Badge>
      </div>

      <BentoCard
        title="Welcome to ACME Pay"
        description="Your HR Manager session is active. Compensation analytics and employee modules will appear here."
      >
        <InnerPanel className="text-sm text-text-2">
          Authenticated HR account:{" "}
          <strong className="text-text">{user?.email}</strong>
        </InnerPanel>
      </BentoCard>
    </div>
  );
}
